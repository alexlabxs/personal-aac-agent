import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_PATH = path.join(PROJECT_ROOT, 'src', 'board-template.html');

const DEFAULT_VOCAB = 'data/families/family-a/vocab.yaml';
const DEFAULT_ASSETS = 'data/families/family-a';
const DEFAULT_OUT = 'data/families/family-a/board.html';

const MAX_IMAGE_EDGE = 800;
const JPEG_QUALITY = 70;
const MAX_BOARD_BYTES = 5 * 1024 * 1024;
const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;

const ICON_EXTS = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp'];
const AUDIO_EXTS = ['m4a', 'mp3', 'wav'];
const AUDIO_MIME = { m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav' };

const PLACEHOLDER_CARDS = '<!-- BOARD_CARDS -->';
const PLACEHOLDER_AUDIO = '<!-- BOARD_AUDIO -->';
const PLACEHOLDER_DATA = '/*__BOARD_DATA__*/';
const FORBIDDEN_URL_PATTERN = /https?:\/\//i;

const USAGE = `用法:
  node src/build.mjs [选项]

选项:
  --vocab <yaml>   词表 YAML（默认 ${DEFAULT_VOCAB}）
  --assets <目录>  素材目录，含 icons/ 与 audio/（默认 ${DEFAULT_ASSETS}）
  --out <html>     输出文件（默认 ${DEFAULT_OUT}）
  --review         只生成审核表 review.html（写到 --out 同目录，不需要音频）
  --briefs <yaml>  图卡画面 brief（仅 --review 用），在审核卡片上显示每词的 review_question
  --help           显示本帮助
`;

function parseArgs(argv) {
  const args = { vocab: null, assets: null, out: null, briefs: null, review: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--review') {
      args.review = true;
    } else if (arg === '--vocab' || arg === '--assets' || arg === '--out' || arg === '--briefs') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) throw new Error(`参数 ${arg} 缺少值`);
      args[arg.slice(2)] = value;
      i += 1;
    } else {
      throw new Error(`未知参数：${arg}`);
    }
  }
  return args;
}

function loadVocab(vocabPath) {
  let source;
  try {
    source = fs.readFileSync(vocabPath, 'utf8');
  } catch {
    throw new Error(`读不到词表：${vocabPath}`);
  }
  let parsed;
  try {
    parsed = parseYaml(source);
  } catch (err) {
    throw new Error(`词表 YAML 解析失败：${err.message}`);
  }
  if (!Array.isArray(parsed)) throw new Error('词表顶层必须是 YAML 数组');
  if (parsed.length === 0) throw new Error('词表为空');

  const seenIds = new Set();
  return parsed.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`词表第 ${index + 1} 条不是对象`);
    }
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const word = typeof item.word === 'string' ? item.word.trim() : '';
    if (!id || !word) throw new Error(`词表第 ${index + 1} 条缺少 id 或 word`);
    if (!/^[A-Za-z0-9_-]+$/.test(id)) {
      throw new Error(`词表第 ${index + 1} 条 id 含非法字符：${id}`);
    }
    if (seenIds.has(id)) throw new Error(`词表 id 重复：${id}`);
    seenIds.add(id);
    return {
      id,
      word,
      category: item.category == null ? '' : String(item.category),
      when_used: item.when_used == null ? '' : String(item.when_used),
      audio_text: item.audio_text == null ? '' : String(item.audio_text),
    };
  });
}

function loadBriefs(briefsPath) {
  let source;
  try {
    source = fs.readFileSync(briefsPath, 'utf8');
  } catch {
    throw new Error(`读不到图卡 brief：${briefsPath}`);
  }
  let parsed;
  try {
    parsed = parseYaml(source);
  } catch (err) {
    throw new Error(`图卡 brief YAML 解析失败：${err.message}`);
  }
  if (!Array.isArray(parsed)) throw new Error('图卡 brief 顶层必须是 YAML 数组');
  if (parsed.length === 0) throw new Error('图卡 brief 为空');

  const briefs = new Map();
  parsed.forEach((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`图卡 brief 第 ${index + 1} 条不是对象`);
    }
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!id) throw new Error(`图卡 brief 第 ${index + 1} 条缺少 id`);
    if (briefs.has(id)) throw new Error(`图卡 brief id 重复：${id}`);
    briefs.set(id, item);
  });
  return briefs;
}

function matchBriefs(words, briefs) {
  const missingIds = words.filter((word) => !briefs.has(word.id)).map((word) => word.id);
  if (missingIds.length > 0) {
    throw new Error(`图卡 brief 缺少这些词的 id：${missingIds.join('、')}`);
  }
  const missingQuestions = [];
  const questions = new Map();
  for (const word of words) {
    const brief = briefs.get(word.id);
    const question = typeof brief.review_question === 'string' ? brief.review_question.trim() : '';
    if (!question) {
      missingQuestions.push(word.id);
    } else {
      questions.set(word.id, question);
    }
  }
  if (missingQuestions.length > 0) {
    throw new Error(`图卡 brief 缺少 review_question 的 id：${missingQuestions.join('、')}`);
  }
  return questions;
}

function scanAssets(dir, exts) {
  const found = new Map();
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return found;
  }
  for (const name of names) {
    const dot = name.lastIndexOf('.');
    if (dot <= 0) continue;
    const id = name.slice(0, dot);
    const ext = name.slice(dot + 1).toLowerCase();
    const rank = exts.indexOf(ext);
    if (rank === -1) continue;
    const filePath = path.join(dir, name);
    let stat;
    try {
      stat = fs.statSync(filePath);
    } catch {
      continue;
    }
    if (!stat.isFile()) continue;
    const current = found.get(id);
    if (!current || rank < current.rank) found.set(id, { filePath, ext, rank });
  }
  return found;
}

function locateAssets(words, assetsDir, kind) {
  const subdir = kind === 'icon' ? 'icons' : 'audio';
  const exts = kind === 'icon' ? ICON_EXTS : AUDIO_EXTS;
  const local = scanAssets(path.join(assetsDir, subdir), exts);
  const project = scanAssets(path.join(PROJECT_ROOT, 'assets', subdir), exts);
  const found = new Map();
  const missing = [];
  for (const word of words) {
    const hit = local.get(word.id) || project.get(word.id);
    if (hit) found.set(word.id, hit);
    else missing.push(word.id);
  }
  return { found, missing };
}

function runSips(args) {
  const result = spawnSync('sips', args, { encoding: 'utf8' });
  if (result.error) throw new Error(`无法运行 sips：${result.error.message}`);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(`sips 处理失败：${detail || args.join(' ')}`);
  }
  return result.stdout || '';
}

function readImageSize(filePath) {
  const info = runSips(['-g', 'pixelWidth', '-g', 'pixelHeight', filePath]);
  const widthMatch = info.match(/pixelWidth:\s*(\d+)/);
  const heightMatch = info.match(/pixelHeight:\s*(\d+)/);
  if (!widthMatch || !heightMatch) throw new Error(`读不到图片尺寸：${filePath}`);
  return { width: Number(widthMatch[1]), height: Number(heightMatch[1]) };
}

function convertImageToJpeg(inputPath, outputPath) {
  const { width, height } = readImageSize(inputPath);
  const args = ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(JPEG_QUALITY)];
  if (Math.max(width, height) > MAX_IMAGE_EDGE) {
    args.push('-Z', String(MAX_IMAGE_EDGE));
  }
  args.push(inputPath, '--out', outputPath);
  runSips(args);
  return fs.readFileSync(outputPath);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ensureNoForbiddenUrls(html, label) {
  const match = html.match(FORBIDDEN_URL_PATTERN);
  if (match) throw new Error(`${label}含不允许的外链字符串「${match[0]}」`);
}

function readTemplate() {
  try {
    return fs.readFileSync(TEMPLATE_PATH, 'utf8');
  } catch {
    throw new Error(`读不到模板：${TEMPLATE_PATH}`);
  }
}

function renderBoard({ template, words, images, audios }) {
  for (const placeholder of [PLACEHOLDER_CARDS, PLACEHOLDER_AUDIO, PLACEHOLDER_DATA]) {
    if (!template.includes(placeholder)) throw new Error(`模板缺少占位符：${placeholder}`);
  }

  const cardsHtml = words
    .map((word) => {
      const imageBase64 = images.get(word.id).toString('base64');
      const safeId = escapeHtml(word.id);
      const safeWord = escapeHtml(word.word);
      return `<button class="card" type="button" data-word-id="${safeId}" aria-label="${safeWord}"><img src="data:image/jpeg;base64,${imageBase64}" alt="${safeWord}"><span class="label">${safeWord}</span></button>`;
    })
    .join('\n    ');

  const audioHtml = words
    .map((word) => {
      const audio = audios.get(word.id);
      const mime = AUDIO_MIME[audio.ext] || 'audio/mp4';
      const audioBase64 = audio.buffer.toString('base64');
      return `<audio preload="auto" src="data:${mime};base64,${audioBase64}" data-word-id="${escapeHtml(word.id)}"></audio>`;
    })
    .join('\n  ');

  const boardData = {
    title: '沟通板',
    wordCount: words.length,
    words: words.map((word) => ({
      id: word.id,
      word: word.word,
      category: word.category,
      when_used: word.when_used,
      audio_text: word.audio_text,
    })),
  };
  const dataJson = JSON.stringify(boardData).replace(/</g, '\\u003c');

  let html = template;
  html = html.replace(PLACEHOLDER_CARDS, () => cardsHtml);
  html = html.replace(PLACEHOLDER_AUDIO, () => audioHtml);
  html = html.replace(PLACEHOLDER_DATA, () => `window.BOARD = ${dataJson};`);

  for (const placeholder of [PLACEHOLDER_CARDS, PLACEHOLDER_AUDIO, PLACEHOLDER_DATA]) {
    if (html.includes(placeholder)) throw new Error(`产物 HTML 仍残留占位符：${placeholder}`);
  }
  ensureNoForbiddenUrls(html, '产物 HTML');
  return html;
}

function renderReviewHtml(words, images, questions) {
  const items = words
    .map((word, index) => {
      const imageBase64 = images.get(word.id).toString('base64');
      const safeWord = escapeHtml(word.word);
      const questionHtml = questions ? `<p class="question">${escapeHtml(questions.get(word.id))}</p>` : '';
      return `<div class="item"><img src="data:image/jpeg;base64,${imageBase64}" alt="${safeWord}"><div class="meta"><span class="num">${index + 1}</span><span class="word">${safeWord}</span></div>${questionHtml}</div>`;
    })
    .join('\n    ');
  const questionCss = questions
    ? '\n    .question { margin: 0; padding: 0 10px 10px; font-size: 13px; line-height: 1.5; color: #555; overflow-wrap: break-word; }'
    : '';

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>图卡审核表</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 16px; background: #f4f4f4; color: #111; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Heiti SC", "Microsoft YaHei", sans-serif; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
    .item { overflow: hidden; border-radius: 12px; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.14); break-inside: avoid; }
    .item img { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }
    .meta { display: flex; align-items: baseline; gap: 8px; padding: 8px 10px; }
    .num { font-weight: 700; color: #555; font-variant-numeric: tabular-nums; }
    .word { font-size: 18px; font-weight: 700; }${questionCss}
    @media print { body { padding: 0; background: #fff; } .item { box-shadow: none; border: 1px solid #ccc; } }
  </style>
</head>
<body>
  <h1>图卡审核表（共 ${words.length} 词）</h1>
  <div class="grid">
    ${items}
  </div>
</body>
</html>
`;
  ensureNoForbiddenUrls(html, '审核表 HTML');
  return html;
}

function writeOutput(outPath, html) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
}

function printBoardReport({ words, images, audios, htmlBytes, outPath }) {
  const lines = ['自检报告（沟通板）', `词数：${words.length}`];
  words.forEach((word, index) => {
    const imageBytes = images.get(word.id).length;
    const audioBytes = audios.get(word.id).bytes;
    lines.push(`  ${index + 1}. ${word.id}：图 ${imageBytes} B / 音 ${audioBytes} B / 合计 ${imageBytes + audioBytes} B`);
  });
  lines.push('缺图：0');
  lines.push('缺音：0');
  const kb = htmlBytes / BYTES_PER_KB;
  const mb = htmlBytes / BYTES_PER_MB;
  lines.push(`总大小：${htmlBytes} B（${kb.toFixed(2)} KB / ${mb.toFixed(2)} MB）`);
  if (htmlBytes <= MAX_BOARD_BYTES) {
    lines.push(`≤5 MB：是（上限 ${MAX_BOARD_BYTES} B）`);
  } else {
    lines.push(`≤5 MB：否（上限 ${MAX_BOARD_BYTES} B）`);
    lines.push(`警告：产物 ${mb.toFixed(2)} MB 超过 5 MB 上限（${MAX_BOARD_BYTES} B），仍已生成`);
  }
  lines.push(`输出文件：${outPath}`);
  console.log(lines.join('\n'));
}

function printReviewReport({ words, htmlBytes, outPath, briefCount }) {
  const lines = ['审核表已生成', `词数：${words.length}`];
  if (briefCount != null) lines.push(`图卡 brief：已载入 ${briefCount} 条`);
  lines.push(
    '缺图：0',
    `总大小：${htmlBytes} B（${(htmlBytes / BYTES_PER_KB).toFixed(2)} KB / ${(htmlBytes / BYTES_PER_MB).toFixed(2)} MB）`,
    `输出文件：${outPath}`,
  );
  console.log(lines.join('\n'));
}

function run(args) {
  const vocabPath = args.vocab ? path.resolve(process.cwd(), args.vocab) : path.join(PROJECT_ROOT, DEFAULT_VOCAB);
  const assetsDir = args.assets ? path.resolve(process.cwd(), args.assets) : path.join(PROJECT_ROOT, DEFAULT_ASSETS);
  const outPath = args.out ? path.resolve(process.cwd(), args.out) : path.join(PROJECT_ROOT, DEFAULT_OUT);

  const words = loadVocab(vocabPath);
  let questions = null;
  let briefCount = null;
  if (args.review && args.briefs) {
    const briefsPath = path.resolve(process.cwd(), args.briefs);
    const briefs = loadBriefs(briefsPath);
    questions = matchBriefs(words, briefs);
    briefCount = briefs.size;
  }
  const icons = locateAssets(words, assetsDir, 'icon');
  const audios = args.review ? { found: new Map(), missing: [] } : locateAssets(words, assetsDir, 'audio');

  if (icons.missing.length > 0 || audios.missing.length > 0) {
    console.error('缺少素材，未生成输出文件：');
    for (const id of icons.missing) console.error(`  缺图：${id}`);
    for (const id of audios.missing) console.error(`  缺音：${id}`);
    return 1;
  }

  const template = args.review ? null : readTemplate();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aac-board-'));
  try {
    const images = new Map();
    for (const word of words) {
      const icon = icons.found.get(word.id);
      const tmpImage = path.join(tmpDir, `${word.id}.jpg`);
      images.set(word.id, convertImageToJpeg(icon.filePath, tmpImage));
    }

    if (args.review) {
      const reviewPath = outPath.endsWith('review.html') ? outPath : path.join(path.dirname(outPath), 'review.html');
      const html = renderReviewHtml(words, images, questions);
      writeOutput(reviewPath, html);
      printReviewReport({ words, htmlBytes: Buffer.byteLength(html, 'utf8'), outPath: reviewPath, briefCount });
      return 0;
    }

    const audioMap = new Map();
    for (const word of words) {
      const audio = audios.found.get(word.id);
      const buffer = fs.readFileSync(audio.filePath);
      audioMap.set(word.id, { buffer, ext: audio.ext, bytes: buffer.length });
    }

    const html = renderBoard({ template, words, images, audios: audioMap });
    writeOutput(outPath, html);
    printBoardReport({ words, images, audios: audioMap, htmlBytes: Buffer.byteLength(html, 'utf8'), outPath });
    return 0;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function main(argv) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (err) {
    console.error(`错误：${err.message}`);
    console.error(USAGE);
    return 1;
  }
  if (args.help) {
    console.log(USAGE);
    return 0;
  }
  try {
    return run(args);
  } catch (err) {
    console.error(`错误：${err.message}`);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
