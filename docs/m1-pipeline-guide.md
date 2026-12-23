# M1 操作手册：12 词流水线（画像 → 词表 → 图卡 → 语音 → 审核 → 沟通板）

> 2026-12-23 · v0.1 · 依据 `docs/development-plan.md`（§2.6–2.10、§3 M1 表）、`src/prompts/01–04`、`docs/m1-log.md`（示例 12 词彩排）
> 自跑总路线（准备、建目录、M0 手工 6 词、手机真机验收）见 `docs/runbook.md`。本文只写 M1 这一段：每一步读什么、做什么、命令是什么、做到哪算完。

## 适用范围与输入输出

**适用**：走完 M0（6 词手工版）的家庭，把同一块板升级到 M1——12 词以上、AI 图卡 + TTS 语音、家长逐词审核。每一步都在 Enconvo 对话里手工跑（01–03），产出贴回文件；生图和 TTS 用 Enconvo 现成路由。示例彩排的成品可看 `outputs/demo/board.html`（12 词，1.33 MB）和 `data/examples/`。

- 真实工作目录只有一个：`data/families/family-a/`（整个 `data/families/` 在 `.gitignore` 里，真实内容不进 git）。
- `templates/family-a/` 是入库的起步模板：只复制，不直接改。
- 以下命令都在仓库根目录执行：`cd ~/Documents/project/40-ai/agents-project/personal-aac-agent`。
- 还没建工作目录的话，先按 `docs/runbook.md` 的「建目录与复制模板」做一遍：`mkdir -p data/families/family-a/{raw,consent,icons,audio}` 与 `cp templates/family-a/* data/families/family-a/`。

```text
data/families/family-a/
├── family_profile.yaml   步骤 1（模板复制来的空字段，自己填）
├── vocab.yaml            步骤 2（替换模板里的 6 条 M0 示例词）
├── icon_briefs.yaml      步骤 3
├── icons/<id>.png        步骤 4（12 张，≤800px）
├── audio/<id>.mp3        步骤 5（12 段，≤5 秒）
├── review.html           步骤 6（build --review 生成）
├── review.yaml           步骤 6（把模板里的 word_01…word_12 换成真实 id 与结果）
├── board.html            步骤 7（build 生成）
├── validation-log.md     步骤 7–8（试用记录）
├── raw/  consent/        原件与同意书（M0 / G0 阶段已有，见 runbook）
└── feedback.md           M4 反馈表（M1 不用）
```

| 步骤（M1 节点） | 读（输入） | 写（产出） |
| --- | --- | --- |
| 1 · 01 画像（M1-1） | 家长访谈答案（或 M0 对话记录）；字段照 `templates/family-a/family_profile.yaml` | `data/families/family-a/family_profile.yaml` |
| 2 · 02 词表（M1-2） | `family_profile.yaml`；字段照 `data/examples/vocab.example.yaml` | `data/families/family-a/vocab.yaml`（12–24 词） |
| 3 · 03 图卡 brief（M1-3） | `vocab.yaml` 逐条 + `family_profile.yaml` 的 `preferred_style`、`preferred_colors` | `data/families/family-a/icon_briefs.yaml` |
| 4 · 生图挑图（M1-4） | `icon_briefs.yaml` 的 `positive`、`negative` | `work/candidates/<id>-N.png` 候选 → `data/families/family-a/icons/<id>.png` ×12 |
| 5 · TTS（M1-5） | `vocab.yaml` 的 `audio_text` | `data/families/family-a/audio/<id>.mp3` ×12 |
| 6 · 审核表与审核记录（M1-6） | `vocab.yaml` + `icons/` + `icon_briefs.yaml`；家长回复 | `data/families/family-a/review.html`；`data/families/family-a/review.yaml` |
| 7 · 装配与自检（M1-7） | `vocab.yaml` + `icons/` + `audio/`（build 自己读 `src/board-template.html`） | `data/families/family-a/board.html` |
| 8 · 真机验收与记录（M1-7 / M1-8） | `board.html` + `docs/runbook.md` 的真机验收步骤 + 家长回复 | `validation-log.md` 的「真机验收」「M1 审核记录」「下次改进」 |

---

## 1 · 01 画像 → `family_profile.yaml`（M1-1）

**目标**：一份 13 字段的画像，家长回「对」。

**做法（二选一）**

- **A. 用 01 当访谈助手**：在 Enconvo 新开一个对话，把 `src/prompts/01-profile-interview.md` 里那段提示词整段贴进去，它会一次只问一个问题（照它列的提纲问：昵称和年龄、最爱吃什么、最爱玩什么看什么、家里谁最重要、常去哪些地方、喜欢的画风或颜色、难受/想要/不想时怎么表达、一听就懂的词、喜欢的感觉、还有什么）；一条条答完，让它把访谈内容整理成 YAML 输出。已有 M0 的 15 分钟对话记录时，直接把记录贴给它整理成 YAML 也行。
- **B. 自己直接写**：照 `templates/family-a/family_profile.yaml` 的 13 个字段，把答案填进 `data/families/family-a/family_profile.yaml`（复制模板时已带过来，直接改）。

| 字段 | 填什么 | 示例（`data/examples/family_profile.example.yaml`，虚构） |
| --- | --- | --- |
| `child_nickname` | 孩子的昵称或代号（不写全名） | 小树 |
| `age` | 年龄（数字） | 4 |
| `preferred_style` | 喜欢的画风，一句话（步骤 3 要用） | 圆润的二维动画风格 |
| `preferred_colors` | 喜欢的颜色，列表（步骤 3 要用） | [橙色, 天蓝色] |
| `favorite_foods` | 最爱吃的，具体到食物 | [橙子, 花生酱饼干, 法式吐司条, 椒盐卷饼] |
| `favorite_toys` | 最爱玩的玩具 | [黄色小卡车, 积木] |
| `favorite_shows` | 爱看的动画 / 节目 | [形状很简单的宝宝动画] |
| `important_people` | 身边重要的人（用称呼，不写姓名） | [爸爸, 爷爷, 妈妈] |
| `places` | 常去的地方 | [家, 幼儿园, 楼下的公园, 常去的那家面包店] |
| `routines` | 固定作息或小习惯 | [午睡前喝奶, 晚饭后玩积木] |
| `sensory_preferences` | 喜欢的感觉 | [喜欢被紧紧抱、喜欢头被轻轻压着] |
| `familiar_phrases` | 一听就懂的词 | [谢谢, 爱你, 还要, 不要] |
| `notes` | 其它想记的（过敏、禁忌、怕什么等） | 样例，只用来演示字段 |

**填完核对**（顺带打印步骤 3 要填的画风与颜色；在示例画像上跑过）：

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; import {parse} from 'yaml'; const p = parse(readFileSync('data/families/family-a/family_profile.yaml','utf8')); const keys = ['child_nickname','age','preferred_style','preferred_colors','favorite_foods','favorite_toys','favorite_shows','important_people','places','routines','sensory_preferences','familiar_phrases','notes']; const empty = keys.filter(k => { const v = p[k]; return v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0); }); console.log('字段', keys.filter(k => k in p).length + '/13', '| 空着', empty.length ? empty.join(', ') : '无'); console.log('画风', p.preferred_style, '| 颜色', p.preferred_colors);"
```

画风与颜色两项要有值（步骤 3 要用），其余字段尽量空着 0 项；真的没有的可以留空。

**时间块 / 验收**：班车 3 · 20'；13 字段齐，发家长确认、家长回「对」。

---

## 2 · 02 词表 → `vocab.yaml`（M1-2）

**目标**：`family_profile.yaml` → 12–24 词的 `vocab.yaml`，家长删改定稿后回「这些他会用」。

**做法**

1. 在 Enconvo 新开一个对话，贴 `src/prompts/02-vocab-design.md` 的那段提示词，再把 `data/families/family-a/family_profile.yaml` 全文贴在后面，发出去。它只回一个 YAML 列表（12–24 词）。
2. 把回复的 YAML 列表存成 `data/families/family-a/vocab.yaml`——整份替换模板里的 6 条 M0 示例词。字段与写法以 `data/examples/vocab.example.yaml` 为准：

| 字段 | 说明 |
| --- | --- |
| `id` | 唯一 id：小写英文，只用字母、数字、`_`、`-`（如 `orange`、`head_press`）；必须和 `icons/<id>.*`、`audio/<id>.*` 文件名完全同名 |
| `word` | 卡片上显示的字，孩子自己的说法 |
| `category` | `people` / `food` / `toys` / `needs` 四类之一 |
| `when_used` | 一句话：什么情况下用这张卡 |
| `icon_brief` | 一句具体的画面提示（步骤 3 写 brief 的参考；build 不读它） |
| `audio_text` | 点这张卡要念出来的话（步骤 5 TTS 的台词，越短越好） |

3. 发家长删改：只问「这几个词有没有要删、要换的？」；家长回「这些他会用」就是定稿。

**核对命令**（条数、id 清单、四个功能词；在示例词表上跑过）：

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; import {parse} from 'yaml'; const v = parse(readFileSync('data/families/family-a/vocab.yaml','utf8')); console.log('词数', v.length); console.log('id', v.map(w => w.id).join(', ')); const need = ['我要','还要','不要','帮我']; const words = v.map(w => w.word); console.log('功能词', need.map(n => n + (words.includes(n) ? '✓' : '✗')).join(' '));"
```

期望输出：`词数 12`（或 13–24）、`功能词 我要✓ 还要✓ 不要✓ 帮我✓`。

**硬要求**：≥12 词（12 词正好 3 列×4 行）；四类都有人物 / 食物 / 玩具与活动 / 需求与感受；需求类至少含 我要、还要、不要、帮我 四个功能词；不含家人真实姓名；id 不重复、不含中文或空格（build 遇到缺 id/word、非法 id、重复 id 都会报错退出）。

**时间块 / 验收**：班车 3 · 40' + 家长删改 1–2 天；≥12 词、含我要/还要/不要/帮我，家长回「这些他会用」。

---

## 3 · 03 图卡 brief → `icon_briefs.yaml`（M1-3）

**目标**：逐词把 vocab 的一条和画像的画风/颜色填进 `src/prompts/03-icon-prompt.md` 的三个占位符，得到每词 `positive`、`negative`、`review_question`；加上 `id` 汇总成 `icon_briefs.yaml`。

**逐条打印 vocab 为 JSON**（填进 03 的 `{json of one vocab item}`）：

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; import {parse} from 'yaml'; const [file, want] = process.argv.slice(1); for (const w of parse(readFileSync(file,'utf8'))) if (want === undefined || w.id === want) console.log(JSON.stringify(w, null, 2) + '\n');" data/families/family-a/vocab.yaml
```

- 末尾不加参数：逐条打印全部词，每条一个 JSON 块（复制其中一段就行）。
- 末尾加 id（如 `… vocab.yaml orange`）：只打印那一条。
- 这条命令已在 `data/examples/vocab.example.yaml` 上跑过：不带参数输出 12 条合法 JSON，带 `orange` 只出那一条。

**每词的填法**：把 03 的提示词整段贴给 Enconvo，三个占位符换成：

```text
词条：
<上面命令打印的那一条 JSON>
画像偏好：<family_profile.yaml 的 preferred_style> / <family_profile.yaml 的 preferred_colors>
```

例：`画像偏好：圆润的二维动画风格 / 橙色、天蓝色`。

它会回三部分：`positive`（画面描述）、`negative`（不要出现的东西）、`review_question`（给家长审核的一句话，如「这张图孩子能一眼认出是爷爷吗？」）。给这条加上这个词的 `id`，凑成四字段：

```yaml
- id: orange
  positive: ……
  negative: ……
  review_question: ……
```

每个词逐条来（在同一个对话里接着贴下一条就行；词表有几个词就做几条，通常 12 条），按 `vocab.yaml` 的顺序拼成 `data/families/family-a/icon_briefs.yaml`（顶层 YAML 列表；完整 12 条的样子看 `data/examples/icon_briefs.example.yaml`）。

**核对命令**（条数 = 词数、id 同序、四字段非空；在示例文件上跑过）：

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; import {parse} from 'yaml'; const v = parse(readFileSync('data/families/family-a/vocab.yaml','utf8')); const b = parse(readFileSync('data/families/family-a/icon_briefs.yaml','utf8')); const same = v.length === b.length && v.every((w, i) => b[i] && b[i].id === w.id); const ok = b.every(x => ['id','positive','negative','review_question'].every(k => typeof x[k] === 'string' && x[k].trim().length > 0)); console.log('briefs 条数', b.length, '/ vocab', v.length, '| id 同序', same, '| 四字段非空', ok); if (same && ok) console.log('可以跑 --review');"
```

期望末尾是 `| id 同序 true | 四字段非空 true` 并打印 `可以跑 --review`。不齐的话 `--review` 会报「图卡 brief 缺少这些词的 id：…」或「图卡 brief 缺少 review_question 的 id：…」并退出 1。

**03 的规则要点**（写 brief 时对照）：方图、单一主体、背景干净、不要文字/字母/标志；主体是孩子生活里具体的东西，不要通用图标；画风跟画像走；画面里有家人时不用相似正脸（家长明确同意用照片的除外，用背影、模糊脸部或手）；`review_question` 是给家长的一句话。

**时间块 / 验收**：班车 4 · 30'；条数 = 词数、每条四字段非空、id 与 vocab 同序。

---

## 4 · 生图 → `icons/<id>.png`（M1-4）

**目标**：每条 brief 的 `positive` + `negative` 拼成生图 prompt；每词出 2 张候选到 `work/candidates/`，挑 1 张存成 `data/families/family-a/icons/<id>.png`（≤800px）。

**Prompt 拼法**：`positive` 原文，后面接固定后缀（`positive` 末尾没有句号就自己补一个「。」）：

```text
方形构图，单一主体，背景干净；不要文字，不要字母，不要标志；不要出现：<negative 原文>
```

以示例 orange 为例（`data/examples/icon_briefs.example.yaml` 的原文）：

> 一张正方形图卡，画面中央只有一个主体：一个切开成两半的橙子，果肉橙黄饱满、纹理清楚，旁边紧挨着一瓣剥好的橙子，一起放在一只素白的浅盘里，盘子里没有别的东西。圆润的二维动画风格，暖色柔和，橙色和天蓝色为主。背景干净简洁，暖奶油色底，盘子下面露出一小块天蓝色桌布。方形构图，单一主体，背景干净；不要文字，不要字母，不要标志；不要出现：文字、字母、数字、标志、水印、商标、写实照片、三维渲染、橙汁飞溅、其他水果、多个盘子、多个主体、杂乱背景、暗色冷色、抽象的水果图标

**生图调用（彩排已验证）**：

| 参数 | 值 |
| --- | --- |
| 路由 | `image_create/features/open_ai/create` |
| `credentials` | `enconvo_ai` |
| `model` | `openai/gpt-image-2.6-flare` |
| `prompt` | 上面拼好的那一段 |
| `size` | `1024x1024` |
| `output_format` | `png` |
| `n` | `2`（每词 2 张候选） |
| `output_dir` | `work/candidates` |

在 Enconvo 里让 Agent 按这张表调就行（可以直接说：「用 image_create 的 open_ai 路由，按这组参数给 orange 出 2 张候选」）。拿到图后整理成 `work/candidates/<id>-1.png`、`work/candidates/<id>-2.png`（路由给的文件名不同就改名成这个规范）。每个词都过一遍（默认 12 个）。

**备选路由（openai 路由报错时）**：若 `image_create/features/open_ai/create` 返回 `400 Unknown parameter: 'max_completion_tokens'`（彩排时 love、more 两个词碰到过），改走：

| 参数 | 值 |
| --- | --- |
| 路由 | `image_create/features/gemini/create` |
| `credentials` | `enconvo_ai` |
| `model` | `google/gemini-3.1-flash-lite-image` |
| `aspectRatio` | `1:1` |
| `prompt` | 同上 |
| `output_dir` | `work/candidates` |

提醒：gemini 路由没有 `n` 参数，出的图通常存成 `.jpg`（如 `love-gem-1.jpg`）；**画风可能和 openai 那批不一致**（彩排里这两张更细腻、带手绘渐变），尽量只用它兜底，并在 `review.yaml` 的 note 或 `validation-log.md` 里记一句哪张换过路由。

**挑图**（每词 2 张选 1）：单一主体、画面干净；像孩子生活里的那件东西，不像通用图标；没有文字、字母、标志、水印；方形不变形。攒到班车 4 · 20' 挑一半、班车 5 · 20' 挑完。两张都不满意可对同词补出一次，仍不行就挑较好的并在 note 里写原因。

**存成图标（≤800px）**：

```bash
sips -Z 800 work/candidates/orange-1.png --out data/families/family-a/icons/orange.png
```

- gemini 的 jpg 想统一成 png：`sips -s format png -Z 800 work/candidates/love-gem-1.jpg --out data/families/family-a/icons/love.png`；不转、直接存 `icons/<id>.jpg` 也行，build 都收 `jpg/jpeg/png/heic/heif/webp`。
- `build.mjs` 自己会把图压成不超过 800px 的 JPEG（质量 70）再内联，这一步只是让源图不超过 800px、目录干净。
- 核对：`sips -g pixelWidth -g pixelHeight data/families/family-a/icons/orange.png` → 800×800；每个 id 一张（默认 12 张），文件名 = id。

**时间块 / 验收**：家里出图（要网要等，不占班车）+ 班车 4 / 5 各 20' 挑图；`icons/` 12 张齐、方图、单主体、无文字。

---

## 5 · TTS → `audio/<id>.mp3`（M1-5）

**目标**：逐词把 `vocab.yaml` 的 `audio_text` 读成 mp3，存 `data/families/family-a/audio/<id>.mp3`。

**TTS 调用（彩排已验证）**：

| 参数 | 值 |
| --- | --- |
| 路由 | `tts/features/elevenlabs/create` |
| `credentials` | `enconvo_ai` |
| `model` | `eleven_v4_turbo` |
| `voice` | `56AoDkrOh6qfVPDXZ7Pt`（enconvo_elevenlabs 默认音色） |
| `speed` | `0.95` |
| `format` | `mp3` |
| `text` | 该词的 `audio_text`（原样，不加字） |
| `output_dir` | `data/families/family-a/audio` |
| `audio_file_name` | `<id>.mp3` |

只读 `audio_text` 一列（步骤 3 的 JSON 打印命令里就有）。每个词调一遍（默认 12 个），文件名与 id 同名。

**核对每段 ≤5 秒**（在示例的 12 段 mp3 上跑过）：

```bash
for f in data/families/family-a/audio/*.mp3; do printf '%-18s %s\n' "$(basename "$f")" "$(afinfo "$f" | awk -F': ' '/estimated duration/{print $2}')"; done
```

输出如 `orange.mp3 1.306122 sec`。应有 12 行（= 词数）、每行都 ≤5 秒（示例彩排是 0.76–1.88 s）；行数不够就是少了文件，build 会列「缺音：<id>」。

- 大小参考：mp3 128 kbps / 44.1 kHz 单声道，每段约 12–31 KB，12 段合计约 226 KB。
- 班车 5 · 10'：人耳抽听 3 条（音色、读音没问题）。
- 改过某个词的 `audio_text`（比如家长删改词表）时，那一条重跑 TTS 覆盖同名文件即可。

**时间块 / 验收**：家里出音（要网）+ 班车 5 · 10' 抽听 3 条；12 段齐、每段 ≤5 秒、电脑能放。

---

## 6 · 审核表与 `review.yaml`（M1-6）

**目标**：build 出带编号的审核表 `review.html`，发给家长 / 测试使用者看图；回复写进 `review.yaml`；redo 的词回步骤 4 重画。

**命令**（`review.html` 落在 `--out` 同目录；这里直接写 `review.html` 最直白）：

```bash
node src/build.mjs --review --vocab data/families/family-a/vocab.yaml --assets data/families/family-a --briefs data/families/family-a/icon_briefs.yaml --out data/families/family-a/review.html
```

输出形如（示例彩排同款）：

```text
审核表已生成
词数：12
图卡 brief：已载入 12 条
缺图：0
总大小：1091700 B（1066.11 KB / 1.04 MB）
输出文件：…/data/families/family-a/review.html
```

注意：

- `--review` 只用 `icons/`，不需要音频（TTS 没做完也能先出审核表）。
- `review.html` 总是落在 `--out` 的**同目录**：`--out` 写成 `…/board.html` 也只会得到 `…/review.html`；不写 `--vocab/--assets/--out` 时默认就是 `data/families/family-a/`，所以简写 `node src/build.mjs --review --briefs data/families/family-a/icon_briefs.yaml` 效果相同。
- 「图卡 brief：已载入 12 条」打印的是 `icon_briefs.yaml` 的条数；是否和词表逐条对齐，以步骤 3 的核对命令为准。
- `--briefs` 缺某个词的 id、或某条 `review_question` 为空：报「图卡 brief 缺少这些词的 id：…」/「图卡 brief 缺少 review_question 的 id：…」，退出 1，不出文件。缺图则报「缺少素材，未生成输出文件：缺图：<id>」，退出 1。

**核对审核表**：`open data/families/family-a/review.html`（Mac 浏览器直接看，图全内联）。逐条看：编号、图、词、`review_question` 都在，编号顺序 = `vocab.yaml` 的顺序。也可以数条目：

```bash
grep -o 'class="item"' data/families/family-a/review.html | wc -l
```

→ 等于词数（12）。

**发给家长 / 测试使用者**：把 review.html 打开后截成一张带编号的图（或打印成 PDF），微信发过去，只问一句：「看编号，第几号要重画？」

**记 `review.yaml`**：字段照 `data/examples/review.example.yaml`（模板 `templates/family-a/review.yaml`：把其中的 `word_01…word_12` 换成你 vocab 的 id、顺序一致，再按家长回复改 `status` 与 `note`）：

```yaml
- id: orange
  status: pass
  note: 家长回「像家里的橙子，一眼认得出」
- id: blocks
  status: redo
  note: 家长回「颜色太杂，不像他的积木」
```

- `id`：与 vocab 的 id 完全一致、同序（审核表按同一顺序编号 1..N）。
- `status`：只填 `pass` 或 `redo`。
- `note`：pass 写依据（家长原话）；redo 写清哪里要重画。

**redo 怎么处理**：回步骤 4，用同一 prompt（可微调 negative）再出 2 张 → 挑 1 张覆盖 `icons/<id>.png` → 重跑本步的 `--review` 命令 → 再给家长看那几号，直到 pass。`audio_text` 没变就不用重做 TTS。

**时间块 / 验收**：班车 6 · 20' + 家长 1–2 天；`review.yaml` 每词一行 pass/redo，全部 pass 才能进步骤 7。

---

## 7 · 装配与验收 → `board.html`（M1-7）

**目标**：`node src/build.mjs` 用默认路径出 `data/families/family-a/board.html`，看自检，然后真机验收。

默认值（`node src/build.mjs --help` 原话）：`--vocab data/families/family-a/vocab.yaml`、`--assets data/families/family-a`（其下找 `icons/` 与 `audio/`）、`--out data/families/family-a/board.html`。路径都对时只要一条命令：

```bash
node src/build.mjs
```

自检里要找的：

```text
自检报告（沟通板）
词数：12
  1. grandpa：图 … B / 音 … B / 合计 … B
  …
缺图：0
缺音：0
总大小：… B（… KB / … MB）
≤5 MB：是（上限 5242880 B）
输出文件：…/data/families/family-a/board.html
```

- 报「缺少素材，未生成输出文件：缺图：<id> … 缺音：<id> …」：按 id 补到 `icons/` 或 `audio/`，文件名必须 `icons/<id>.png|jpg…`、`audio/<id>.mp3|m4a…`。
- 报「读不到词表：…」：核对 `vocab.yaml` 的路径与文件名。
- `≤5 MB：否` 会打警告但仍出文件：看哪几段音频过大（常见是 wav 或长录音），换 mp3/m4a 或录短一点。
- build 把每张图压成 ≤800px JPEG 再内联，音频原样内联；产物里出现任何 `http(s)://` 字符串都会报错（无外链）。

**验收短清单**（真机逐项步骤见 `docs/runbook.md` 的「手机真机验收」小节，结果填 `data/families/family-a/validation-log.md` 的「真机验收」表）：

- [ ] 单文件 ≤5 MB、无外链（build 自检已打印）
- [ ] 竖屏一屏不滚（12 词 3 列×4 行；390×844 目标视口下每词单卡短边 ≥110px）
- [ ] 每按必响（12/12）
- [ ] 连点不叠音（快速连点只剩最后点的那个词在播）
- [ ] 飞行模式（断网）可用，刷新后仍可用
- [ ] 起播 ≤200 ms
- [ ] 按下有反馈（卡片放大 + 高亮描边）

Mac 上先自己点一遍：`open data/families/family-a/board.html`。然后发手机，用 Documents by Readdle 打开（打开方式与逐项步骤见 `docs/runbook.md` 的「手机真机验收」小节），把结果抄进 `validation-log.md` 的「真机验收」：设备型号、系统版本、打开方式、一屏不滚动、每按必响、连点不叠音、飞行模式可用、按下反馈、起播延迟、结论、备注。

**时间块 / 验收**：班车 7 · 60'；全 pass；断网、刷新后每词点得响；起播 ≤200 ms。

---

## 8 · 给家长看板、收一句回复（M1-8）

- 把 `data/families/family-a/board.html` 发给同一位家长，请她在手机上打开点一遍。
- 收一句回复（如「这是他会用的」），同时记下审核通过率与各任务实际用时：填 `validation-log.md` 的「M1 审核记录」（审核日期、一次通过词数 x/N、redo 词、各任务实际用时、测试使用者/家长一句回复）与「下次改进」。
- 按开发计划 M1-8，README「当前状态」加一行。

**时间块 / 验收**：班车 7 · 20' + 家长回复；家长回「这是他会用的」之类的一句。

---

## 9 · 时间块与验收一览（摘自 `docs/development-plan.md` §3 M1 表）

| 步骤 | M1 节点 | 时间块 | 算完成 |
| --- | --- | --- | --- |
| 1 01 画像 | M1-1 | 班车 3 · 20' | 13 字段齐、家长回「对」 |
| 2 02 词表 | M1-2 | 班车 3 · 40' + 家长 1–2 天 | ≥12 词、含我要/还要/不要/帮我、家长回「这些他会用」 |
| 3 03 图卡 brief | M1-3 | 班车 4 · 30' | 条数 = 词数、四字段非空 |
| 4 生图挑图 | M1-4 | 家里出图 + 班车 4 · 20' + 班车 5 · 20' | 12 张齐、单主体、无文字、方图 |
| 5 TTS | M1-5 | 家里出音 + 班车 5 · 10' | 12 段齐、每段 ≤5 秒、电脑能放 |
| 6 审核表与 review.yaml | M1-6 | 班车 6 · 20' + 家长 1–2 天 | 每词一行 pass/redo |
| 7 装配与验收 | M1-7 | 班车 7 · 60' | 全 pass；断网、刷新后每词点得响、≤200 ms 起播 |
| 8 给家长看 + 记录 | M1-8 | 班车 7 · 20' + 家长回复 | 家长回「这是他会用的」之类一句 |

生图、TTS 要网要等，放家里做，不占班车。

**数据边界（每次都要守）**

- 真实画像、词表、图、音、审核记录只放 `data/families/family-a/`；整个 `data/families/` 在 `.gitignore`，不进 git。
- `templates/family-a/` 是入库模板：只复制、不直接改。
- 提交前跑一次 `git status --short`：看到 `data/families/` 下的路径就是漏了，别提交；`work/`（候选图）也已 ignore。
- `raw/` 原件留到试用结束，按同意书删。
- 文档与提交信息里不写孩子真名；文件名不出现孩子昵称（用 `family-a` 和英文 id）。

**相关文档**：`docs/runbook.md`（自跑总路线 / M0、目录准备与手机真机验收）、`docs/m1-log.md`（示例 12 词彩排日志与验证数字）、`templates/family-a/`（起步模板）、`data/examples/`（虚构样例）、`src/prompts/01–04`。
