#!/usr/bin/env node
// 家长配置页（M0 六词版）本地服务：零依赖，只绑 127.0.0.1。
// 用法：node src/intake-server.mjs [--no-open] [--help]
// 环境变量：PORT（默认 4321）、AAC_FAMILY_DIR（默认 data/families/family-a）
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE_PATH = path.join(PROJECT_ROOT, 'src', 'intake.html');
const BUILD_SCRIPT = path.join(PROJECT_ROOT, 'src', 'build.mjs');
const FAMILY_DIR = process.env.AAC_FAMILY_DIR
  ? path.resolve(process.env.AAC_FAMILY_DIR)
  : path.join(PROJECT_ROOT, 'data', 'families', 'family-a');
const PORT = Number(process.env.PORT || 4321);
const HOST = '127.0.0.1';
const ICON_EXTS = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp'];
const AUDIO_EXTS = ['m4a', 'mp3', 'wav'];
const MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp',
  m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav', html: 'text/html; charset=utf-8',
};
const CATEGORIES = ['people', 'food', 'toys'];
const ID_PATTERN = /^[a-z0-9_-]{1,24}$/;
const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;
const MAX_JSON_BYTES = 1024 * 1024;
const VOCAB_PATH = path.join(FAMILY_DIR, 'vocab.yaml');
const ICONS_DIR = path.join(FAMILY_DIR, 'icons');
const AUDIO_DIR = path.join(FAMILY_DIR, 'audio');
const RAW_DIR = path.join(FAMILY_DIR, 'raw');
const BOARD_PATH = path.join(FAMILY_DIR, 'board.html');
const NL = String.fromCharCode(10);
const VOCAB_HEADER = ['# 家长配置页保存的词表（M0 六词：2 家人 + 2 食物 + 2 玩具）', '# 字段：id（小写英文，与 icons/<id>.<ext>、audio/<id>.<ext> 同名）/ word / category（people|food|toys）/ when_used / icon_brief / audio_text', '', ''].join(NL);

const USAGE = [
  '用法：node src/intake-server.mjs [--no-open] [--help]',
  '  --no-open   启动后不自动打开浏览器',
  '  --help      显示本帮助',
  '环境变量：PORT=4321   AAC_FAMILY_DIR=<目录>（默认 data/families/family-a）',
  '启动后浏览器打开 http://127.0.0.1:4321/ ，填词、传照片、录音，点「生成沟通板」。',
].join(NL);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    req.on('data', (chunk) => {
      if (done) return;
      size += chunk.length;
      if (size > limit) {
        done = true;
        reject(new HttpError(413, '文件太大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => { if (!done) resolve(Buffer.concat(chunks)); });
    req.on('error', (err) => { if (!done) reject(err); });
  });
}

function str(value) {
  return value == null ? '' : String(value).trim();
}

function readVocab() {
  if (!fs.existsSync(VOCAB_PATH)) return [];
  let parsed;
  try { parsed = parseYaml(fs.readFileSync(VOCAB_PATH, 'utf8')); } catch { return []; }
  if (!Array.isArray(parsed)) return [];
  return parsed.map((raw) => ({
    id: str(raw && raw.id),
    word: str(raw && raw.word),
    category: raw && raw.category != null ? String(raw.category) : '',
    when_used: str(raw && raw.when_used),
    icon_brief: str(raw && raw.icon_brief),
    audio_text: str(raw && raw.audio_text),
  }));
}

function findAsset(dir, id, exts) {
  let names;
  try { names = fs.readdirSync(dir); } catch { return null; }
  let best = null;
  for (const name of names) {
    const dot = name.lastIndexOf('.');
    if (dot <= 0) continue;
    if (name.slice(0, dot) !== id) continue;
    const ext = name.slice(dot + 1).toLowerCase();
    const rank = exts.indexOf(ext);
    if (rank === -1) continue;
    if (!best || rank < best.rank) best = { name, ext, rank };
  }
  return best;
}

function buildState() {
  const words = readVocab();
  const icons = {};
  const audios = {};
  for (const word of words) {
    const icon = findAsset(ICONS_DIR, word.id, ICON_EXTS);
    if (icon) icons[word.id] = icon.name;
    const audio = findAsset(AUDIO_DIR, word.id, AUDIO_EXTS);
    if (audio) audios[word.id] = audio.name;
  }
  let board = null;
  if (fs.existsSync(BOARD_PATH)) {
    const stat = fs.statSync(BOARD_PATH);
    board = { bytes: stat.size, updatedAt: stat.mtimeMs };
  }
  const rel = path.relative(PROJECT_ROOT, FAMILY_DIR);
  return { familyDir: rel && !rel.startsWith('..') ? rel : FAMILY_DIR, words, icons, audios, board };
}

function handleSaveVocab(body) {
  let parsed;
  try { parsed = JSON.parse(body.toString('utf8')); } catch { throw new HttpError(400, '保存词表的内容不是合法 JSON'); }
  const incoming = parsed && Array.isArray(parsed.words) ? parsed.words : [];
  if (incoming.length === 0 || incoming.length > 24) throw new HttpError(400, '词条数量不对');
  const seen = new Set();
  const items = incoming.map((raw, index) => {
    const item = {
      id: str(raw && raw.id), word: str(raw && raw.word), category: str(raw && raw.category),
      when_used: str(raw && raw.when_used), icon_brief: str(raw && raw.icon_brief), audio_text: str(raw && raw.audio_text),
    };
    if (!ID_PATTERN.test(item.id)) throw new HttpError(400, '第 ' + (index + 1) + ' 张的 id 不合法：' + item.id);
    if (!item.word) throw new HttpError(400, '第 ' + (index + 1) + ' 张还没写「卡上的字」');
    if (seen.has(item.id)) throw new HttpError(400, 'id 重复：' + item.id);
    if (item.category && !CATEGORIES.includes(item.category)) throw new HttpError(400, '第 ' + (index + 1) + ' 张的类别不认识：' + item.category);
    seen.add(item.id);
    return item;
  });
  fs.mkdirSync(FAMILY_DIR, { recursive: true });
  fs.writeFileSync(VOCAB_PATH, VOCAB_HEADER + stringifyYaml(items), 'utf8');
  return { ok: true, words: items.length };
}

async function handleUpload(req, url, kind) {
  const id = url.searchParams.get('id') || '';
  const ext = (url.searchParams.get('ext') || '').toLowerCase();
  const exts = kind === 'icon' ? ICON_EXTS : AUDIO_EXTS;
  if (!ID_PATTERN.test(id)) throw new HttpError(400, 'id 不合法：' + id);
  if (!exts.includes(ext)) throw new HttpError(400, '不支持的格式：' + (ext || '（空）'));
  const buf = await readBody(req, MAX_UPLOAD_BYTES);
  if (buf.length === 0) throw new HttpError(400, '收到的文件是空的');
  const dir = kind === 'icon' ? ICONS_DIR : AUDIO_DIR;
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(RAW_DIR, { recursive: true });
  for (const target of [dir, RAW_DIR]) {
    const prev = findAsset(target, id, exts);
    if (prev) fs.rmSync(path.join(target, prev.name), { force: true });
  }
  // raw/ 放原件，icons/ 或 audio/ 放 build 读的那一份（同一字节）。
  fs.writeFileSync(path.join(dir, id + '.' + ext), buf);
  fs.writeFileSync(path.join(RAW_DIR, id + '.' + ext), buf);
  return { ok: true, id, file: path.basename(dir) + '/' + id + '.' + ext, bytes: buf.length };
}

function handleBuild() {
  const result = spawnSync(process.execPath, [BUILD_SCRIPT, '--vocab', VOCAB_PATH, '--assets', FAMILY_DIR, '--out', BOARD_PATH], {
    cwd: PROJECT_ROOT, encoding: 'utf8', timeout: 120000,
  });
  if (result.error) throw new HttpError(500, '运行 build.mjs 失败：' + result.error.message);
  const output = ((result.stdout || '') + (result.stderr || '')).trim();
  let board = null;
  if (fs.existsSync(BOARD_PATH)) {
    const stat = fs.statSync(BOARD_PATH);
    board = { bytes: stat.size, updatedAt: stat.mtimeMs };
  }
  return { ok: result.status === 0, code: result.status, output, board };
}

// 解析单段 Range 请求头：返回 { start, end }、'unsatisfiable'（应回 416），或 null（忽略 Range，回完整内容）。
function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start;
  let end;
  if (m[1] === '') {
    const suffix = Number(m[2]);
    if (suffix === 0) return 'unsatisfiable';
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (size === 0 || start >= size || start > end) return 'unsatisfiable';
  return { start, end };
}

// 发文件时必须带 Content-Length 和 Accept-Ranges 并支持 Range（206），
// 否则 Safari 的媒体内核（AVFoundation）加载音频会失败：The operation is not supported.（-11850 / -12939）。
function serveFile(req, res, filePath, ext) {
  let stat;
  try { stat = fs.statSync(filePath); } catch { throw new HttpError(404, '文件不存在'); }
  if (!stat.isFile()) throw new HttpError(404, '文件不存在');
  const size = stat.size;
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'Accept-Ranges': 'bytes',
  };
  const range = parseRange(req.headers.range, size);
  if (range === 'unsatisfiable') {
    res.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + size, 'Content-Length': '0' });
    res.end();
    return;
  }
  const start = range ? range.start : 0;
  const end = range ? range.end : size - 1;
  const length = size === 0 ? 0 : end - start + 1;
  if (range) {
    res.writeHead(206, { ...headers, 'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(length) });
  } else {
    res.writeHead(200, { ...headers, 'Content-Length': String(size) });
  }
  if (length === 0) { res.end(); return; }
  const stream = fs.createReadStream(filePath, { start, end });
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + HOST + ':' + PORT);
    const p = url.pathname;
    if (req.method === 'GET' && p === '/') { serveFile(req, res, PAGE_PATH, 'html'); return; }
    if (req.method === 'GET' && (p === '/board' || p === '/board.html')) { serveFile(req, res, BOARD_PATH, 'html'); return; }
    if (req.method === 'GET' && p === '/api/state') { json(res, 200, buildState()); return; }
    if (req.method === 'GET' && p === '/api/file') {
      const kind = url.searchParams.get('kind');
      const id = url.searchParams.get('id') || '';
      if (!ID_PATTERN.test(id)) throw new HttpError(400, 'id 不合法');
      if (kind !== 'icon' && kind !== 'audio') throw new HttpError(400, 'kind 只能是 icon 或 audio');
      const dir = kind === 'icon' ? ICONS_DIR : AUDIO_DIR;
      const hit = findAsset(dir, id, kind === 'icon' ? ICON_EXTS : AUDIO_EXTS);
      if (!hit) throw new HttpError(404, '还没有这个文件');
      serveFile(req, res, path.join(dir, hit.name), hit.ext);
      return;
    }
    if (req.method === 'POST' && p === '/api/vocab') {
      json(res, 200, handleSaveVocab(await readBody(req, MAX_JSON_BYTES)));
      return;
    }
    if (req.method === 'POST' && p === '/api/upload/icon') {
      const result = await handleUpload(req, url, 'icon');
      console.log('已保存图片：' + result.file + '（' + result.bytes + ' B）');
      json(res, 200, result);
      return;
    }
    if (req.method === 'POST' && p === '/api/upload/audio') {
      const result = await handleUpload(req, url, 'audio');
      console.log('已保存音频：' + result.file + '（' + result.bytes + ' B）');
      json(res, 200, result);
      return;
    }
    if (req.method === 'POST' && p === '/api/build') { json(res, 200, handleBuild()); return; }
    if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    throw new HttpError(404, '没有这个地址');
  } catch (err) {
    json(res, err instanceof HttpError ? err.status : 500, { ok: false, error: err.message || String(err) });
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error('端口 ' + PORT + ' 已被占用：可换端口，例如 PORT=' + (PORT + 1) + ' node src/intake-server.mjs');
  else console.error('启动失败：' + err.message);
  process.exit(1);
});

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) { console.log(USAGE); process.exit(0); }
if (!fs.existsSync(PAGE_PATH)) { console.error('读不到页面文件：' + PAGE_PATH); process.exit(1); }
if (!fs.existsSync(FAMILY_DIR)) {
  console.error('还没有家庭目录：' + FAMILY_DIR);
  console.error('先照 docs/runbook.md 的「建目录与复制模板」建目录并复制 templates/family-a/ 模板。');
  process.exit(1);
}
server.listen(PORT, HOST, () => {
  const url = 'http://' + HOST + ':' + PORT + '/';
  console.log('家长配置页已启动：' + url);
  console.log('家庭目录：' + FAMILY_DIR);
  console.log('在浏览器里填词、传照片、录音/上传录音，点「生成沟通板」。按 Ctrl+C 停止。');
  if (process.platform === 'darwin' && !argv.includes('--no-open')) {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
  }
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
