# 自跑手册：把自己当测试使用者，把整条流程走一遍

> 2026-12-23 · v0.1 · 适用：在 macOS 上从零走一遍「6 张照片 + 6 句录音 → 一块能在手机上点响的沟通板」
> 配套：`docs/development-plan.md`（§2.6–2.10、§3 M0/M1、§4）· `docs/m1-pipeline-guide.md`（M1 12 词手册）· `templates/family-a/`（起步模板）· `docs/m0-log.md` / `docs/m1-log.md`（彩排日志）

**这份手册怎么用**：Alex 当第一个测试使用者，从空目录开始，按顺序照做；命令都在仓库根目录执行，可以整行复制。先走**路线 A（M0 六词手工版）**，走通并做完真机验收，再走**路线 B（M1 12 词）**。

读之前先记住两条：

- 真实素材只放 `data/families/family-a/`；整个 `data/families/` 被 `.gitignore` 忽略，不进 git。
- `templates/family-a/` 是入库的起步模板，只复制、不直接改；要改的是复制到 `data/families/family-a/` 的副本。

---

## 0 · 准备

| 要准备 | 怎么确认 / 怎么做 |
| --- | --- |
| macOS 电脑 | 构建用系统自带的 `sips` 压图、转 HEIC，`afinfo` 查音频时长。 |
| Node | 终端输入 `node -v` 有版本号即可（彩排环境 v26.12.1）。 |
| 依赖 `yaml` | 项目已装（`package.json` 的唯一依赖）；没装就在仓库根目录跑 `npm i yaml`（要网，放家里做，别占班车）。 |
| 手机 + Documents by Readdle | iPhone 在 App Store 装「Documents by Readdle」（免费，本地打开 HTML，不上传）；安卓用系统浏览器或 Chrome 即可。 |
| 手机静音与音量 | 测之前把侧边静音开关拨到非静音，按音量键把音量调大。 |

打开终端，先进仓库根目录，再跑这几条确认环境：

```bash
cd ~/Documents/project/40-ai/agents-project/personal-aac-agent
node -v
node -e "import('yaml').then(m => console.log('yaml 已装', typeof m.parse))"
node src/build.mjs --help
git status --short
```

- `node -v` → 有版本号（如 `v26.12.1`）。
- `yaml` 那行 → 打印 `yaml 已装 function`；报错就是没装，跑 `npm i yaml`。
- `--help` → 打印用法。确认三个默认值：`--vocab data/families/family-a/vocab.yaml`、`--assets data/families/family-a`（其下找 `icons/` 与 `audio/`）、`--out data/families/family-a/board.html`。后面 `node src/build.mjs` 不带参数，用的就是这套默认值。
- `git status --short` → 先看一眼工作区：刚拉下代码时应为空；有 `??` 开头的是还没提交的新文档，不影响自跑，但提交时别把真实素材带进去。

---

## 建目录与复制模板

在仓库根目录执行：

```bash
mkdir -p data/families/family-a/{raw,consent,icons,audio}
cp templates/family-a/* data/families/family-a/
ls data/families/family-a/
```

`ls` 应看到 4 个目录 `raw` `consent` `icons` `audio`，和 5 个文件 `vocab.yaml` `family_profile.yaml` `validation-log.md` `review.yaml` `feedback.md`。

`data/families/family-a/` 里各放什么：

| 路径 | 放什么 |
| --- | --- |
| `raw/` | 家长发来或你自己拍的原件（原图、原音），不改不删；按同意书，试用结束后 7 天内再删 |
| `consent/` | 同意书照片，或家长微信回「同意」的截屏 |
| `icons/<id>.jpg`（或 .jpeg / .png / .heic / .heif / .webp） | 每词一张图卡；文件名 = `vocab.yaml` 里的 `id` |
| `audio/<id>.m4a`（或 .mp3 / .wav） | 每词一段语音；文件名 = `id` |
| `vocab.yaml` | 词表（从模板复制来，路线 A 第 1 步改它） |
| `family_profile.yaml` | 家庭画像（M0 可以先空着，路线 B 的 M1-1 再填） |
| `validation-log.md` | 试用记录：真机验收、观察表、结论都填这里 |
| `review.yaml` | M1 审核记录（路线 A 用不到） |
| `feedback.md` | M4 试用一周后的反馈表（现在用不到） |
| `board.html` | 构建产出（路线 A 第 3 步生成） |

两条规矩：

- **不要直接改 `templates/family-a/`**：那是入库模板，只复制；要改就改 `data/families/family-a/` 里的副本。
- **`data/families/` 不进 git**：它在 `.gitignore` 里。可以这样确认：

```bash
git check-ignore -v data/families/family-a/vocab.yaml
```

应打印 `.gitignore:19:data/families/`，后面跟着命中的路径 `data/families/family-a/vocab.yaml`（命中了忽略规则，所以 `git status --short` 看不到它）。

---

## 家长配置页（6 词版，可选，推荐）

不想手改 YAML、也不想自己搬文件时，用本机网页把路线 A 的第 1–3 步（填词、放图放音、构建）一次做完。在仓库根目录跑：

```bash
npm run parent
```

- 浏览器会自动打开 `http://127.0.0.1:4321/`（只绑本机，不上传网络）；用完在跑命令的终端里按 `Ctrl+C` 停掉。端口被占时：`PORT=4322 npm run parent`。
- 页面上 6 张卡：每张填「卡上的字」和「点这张卡时读的话」→ 点「选择照片」传一张图（HEIC 也收）→ 点「开始录音」直接录，或点「上传录音文件」传手机录好的 `m4a / mp3 / wav`。**每个词一段，录的就是点卡时读的那句话**（≤3 秒最好）；想让谁的声音就用谁录，比如「爷爷」那张请爷爷念一句。
- 字、图、录音都会自动保存到 `data/families/family-a/`（原件另存一份在 `raw/`）；关掉页面下次打开还在。
- 点「生成沟通板」= 在仓库根跑一次 `node src/build.mjs`；成功后可点「打开沟通板（预览）」。板子文件仍是 `data/families/family-a/board.html`，接着照路线 A 第 4 步发手机、做「手机真机验收」。
- 它只做 6 词手工版（M0）；12 词 M1（01–03、AI 生图、TTS、审核表）仍按路线 B 与 `docs/m1-pipeline-guide.md` 手工走。

---

## 路线 A：M0 六词手工版（先走这条）

M0 是最小版：**6 个词、6 张实物照片、6 句家长录音**，全手工，不跑 01–03 提示词、不生图、不做 TTS。目标是先把一块真能在手机上点响的板交出来，并给孩子用一次。

> 还没拿到真实素材、只想先把命令走通：可以用彩排的虚构占位素材试跑（不是真实素材）——`node src/build.mjs --vocab assets/demo/vocab.demo6.yaml --assets assets/demo --out work/try-board.html`，产出在 `work/`（已 ignore，不进 git）。正式自跑仍走下面 1–7 步。

### 第 1 步 · 选 6 个词，改 `vocab.yaml`

选 6 个孩子最熟悉、最常用的词：**2 个家人 + 2 个食物 + 2 个玩具**。打开 `data/families/family-a/vocab.yaml`，把模板里那 6 条示例（爷爷、爸爸、橙子、椒盐卷饼、小卡车、积木）整条换成你家的 6 个词。

每条 6 个字段：

| 字段 | 填什么 |
| --- | --- |
| `id` | 小写英文，只用字母、数字、`_`、`-`（如 `grandpa`、`orange`）；不能重复，不能有中文或空格；**必须和 `icons/<id>.*`、`audio/<id>.*` 的文件名完全同名** |
| `word` | 卡片上显示的字，用孩子认识的说法（如「橙子」「小卡车」） |
| `category` | `people`（家人）/ `food`（食物）/ `toys`（玩具）；M0 各 2 个 |
| `when_used` | 一句话：什么时候会用到这张卡（如「想吃橙子的时候」） |
| `icon_brief` | 这张卡画的是什么：M0 照照片写一句，M1 生图时用 |
| `audio_text` | 点这张卡时要读出来的话；M0 就是你录的那一句（≤3 秒），如「我想吃橙子」 |

改完核对条数、id、类别：

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; import {parse} from 'yaml'; const v = parse(readFileSync('data/families/family-a/vocab.yaml','utf8')); console.log('词数', v.length); for (const w of v) console.log(w.id.padEnd(10), w.word, '|', w.category, '|', w.audio_text);"
```

应打印 `词数 6` 和 6 行：`category` 为 `people` `people` `food` `food` `toys` `toys`（顺序随意），2 家人 + 2 食物 + 2 玩具。

### 第 2 步 · 拍 6 张照片、录 6 句录音，按 id 放好

**6 张照片**：每词 1 张，拍家里真实的那一个（他常玩的那辆小卡车、常吃的那种饼干、他认识的人），不要用网上的图。拍法照 `docs/parent-material-guide.md`（一页纸：怎么拍、怎么录、怎么发）。原件放 `raw/` 不改，再按 id 复制一份到 `icons/`：

```bash
# 例子：原件是 raw/IMG_0001.HEIC，对应 id 是 grandpa
cp data/families/family-a/raw/IMG_0001.HEIC data/families/family-a/icons/grandpa.heic
```

- 手机拍的 **HEIC 可以直接放**：`icons/<id>.heic` 就行，build 用 `sips` 转成 JPEG 再内联，不用先转格式。
- 图标收 `jpg` `jpeg` `png` `heic` `heif` `webp`，放在 `icons/<id>.<扩展名>`，扩展名小写。

**6 句录音**：每词 1 句，第一人称、就是孩子平时会说的那句（「我想吃橙子」「我要小卡车」「爷爷」），**每句 ≤3 秒**；6 句在同一个安静的房间一次录完，一个词一个文件。原件放 `raw/`，再按 id 复制到 `audio/`：

```bash
# 例子：原件是 raw/录音1.m4a，对应 id 是 grandpa
cp data/families/family-a/raw/录音1.m4a data/families/family-a/audio/grandpa.m4a
```

- 音频收 `m4a` `mp3` `wav`，放在 `audio/<id>.<扩展名>`。iPhone 语音备忘录导出的就是 m4a。
- 微信语音条导不出来，要收「文件」；安卓手机如果录成 `3gp` / `amr`，要转一次：`ffmpeg -i in.3gp -ac 1 -b:a 64k out.m4a`（没装 ffmpeg 就 `brew install ffmpeg`）。

放完查文件与时长：

```bash
ls data/families/family-a/icons data/families/family-a/audio
for f in data/families/family-a/audio/*; do printf '%-20s %s\n' "$(basename "$f")" "$(afinfo "$f" | awk -F': ' '/estimated duration/{print $2}')"; done
```

- `icons/` 与 `audio/` 应各有 6 个文件，文件名（不含扩展名）= `vocab.yaml` 里的 6 个 `id`。
- 每行时长应 ≤3 秒（如 `grandpa.m4a  0.654059 sec`）；超了重录这一句，或按 `docs/development-plan.md` §2.9 直接用。

### 第 3 步 · 构建，看自检

```bash
node src/build.mjs
```

默认路径就是 `data/families/family-a/` 这一套，所以不带任何参数。输出应像这样（数字是示例）：

```text
自检报告（沟通板）
词数：6
  1. grandpa：图 14264 B / 音 6922 B / 合计 21186 B
  2. dad：图 14729 B / 音 6844 B / 合计 21573 B
  …
缺图：0
缺音：0
总大小：198599 B（193.94 KB / 0.19 MB）
≤5 MB：是（上限 5242880 B）
输出文件：…/data/families/family-a/board.html
```

**过关看三样**：`缺图：0`、`缺音：0`、`≤5 MB：是`。三样都对了，产物是 `data/families/family-a/board.html`（单文件，图片音频全内联）。

先在 Mac 上点一遍：

```bash
open data/families/family-a/board.html
```

浏览器里应看到 6 张卡（2 列×3 行），点一张出声、放大高亮。不响或缺图缺音，先看「常见卡点」。

### 第 4 步 · 发到手机，用 Documents by Readdle 打开

把 `data/families/family-a/board.html` 发到手机（AirDrop 隔空投送，或微信「文件传输助手」按**文件**发），在手机上的 **Documents by Readdle** 里点开 `board.html`，再点卡片。传法、打开步骤和逐项检查见后面「手机真机验收」一节。

### 第 5 步 · 真机验收，把结果抄进 `validation-log.md`

按「手机真机验收」一节的 10 条逐项测、逐项勾；测完把结果抄进 `data/families/family-a/validation-log.md`（从 `templates/family-a/validation-log.md` 复制来的那份）的「真机验收」表。表里 11 个字段照模板顺序填：**设备型号、系统版本、打开方式、一屏不滚动、每按必响、连点不叠音、飞行模式可用、按下反馈、起播延迟、结论、备注**。顺手把「基本信息」里的日期、孩子年龄、设备型号、系统版本、板文件与生成日期也填上。

### 第 6 步 · 给孩子用一次，填观察表与结论

找一次真实使用机会（周末 60–90 分钟；家长操作、Alex 在旁边看，不提示、不代按）：

1. 把装好 `board.html` 的手机给孩子，看孩子愿不愿意自己按、最先按哪个、点了多久几次——照实记，不替孩子下结论。
2. 填 `validation-log.md` 的「M0 六词观察表」：词 / 愿不愿点（愿意 / 犹豫 / 不点）/ 最先点了哪个（最先点的那个写「是」）/ 点了多久几次 / 备注。
3. 写「一句结论」：**M0 通过**，或**换素材重试**；「判断依据」写：孩子是否主动按了 ≥1 个词（是 / 否）+ 其它观察。
4. 「下次改进」写 1–3 行。

### 第 7 步 · 提交前确认 `data/families` 没被跟踪

```bash
git status --short
```

- 应**看不到** `data/families/` 下的任何路径（它被 `.gitignore` 忽略）。如果看到了，先别 `git add`、别提交，回头检查 `.gitignore` 里的 `data/families/` 还在不在。
- 只把你改过的文档 / 代码按文件名 `git add <文件>`，不要 `git add -A` / `git add .`，免得把不在忽略名单里的东西带进去。
- `raw/` 里的原件留到试用结束，按同意书删除，别提前删。

---

## 手机真机验收

真机验收 = 拿真 iPhone（或家长手机）把 `board.html` 真正打开、点一遍。电脑上、无头 Chrome 的验证不算真机。

### 准备

- **传文件到手机**（二选一）：
  - **AirDrop（隔空投送）**：Mac 右键 `data/families/family-a/board.html` → 共享 → 隔空投送 → 选你的 iPhone。
  - **微信文件传输助手**：Mac 上微信打开「文件传输助手」→ 点发送文件（文件夹图标）→ 选 `data/families/family-a/board.html` 发出去；手机上在文件传输助手里点开它。**按文件发**，不要截图，不要发链接。
- **装 Documents by Readdle**：App Store 搜「Documents by Readdle」装好（免费）。iPhone 的「文件」App 点 HTML 只是预览、不跑脚本；要用 Documents 打开才会响。
- **手机设置**：侧边静音开关拨到**非静音**；按音量键把音量调大；连不连网都行（飞行模式也要测）。

### 打开步骤

1. 把文件放进 Documents：AirDrop 后弹出「打开方式」时选 Documents（没弹就先「存储到文件」，再在 Documents 里从「文件」位置找）；微信里点开文件 → 右上角「…」→「用其他应用打开」→ Documents。
2. 打开 **Documents by Readdle** → 找到 `board.html` → 点它。
3. 页面应是整屏卡片（6 词：2 列×3 行；12 词：3 列×4 行），页脚一行小字「不是医疗器械」。
4. 点一张卡：卡片放大、亮起黄色描边，同时出声。
5. 重开：退出再点开同一个文件一次，确认还正常。

### 逐项检查（10 条）

在真机上逐条测、逐条勾，全部打勾才算通过：

- [ ] **能打开**：在 Documents by Readdle 里点 `board.html`，全部卡片和页脚「不是医疗器械」小字完整出来，没有空白页、没有报错。
- [ ] **飞行模式可用**：打开飞行模式（断网），关掉页面重新打开一次，仍能打开、点卡出声。
- [ ] **一屏不滚**：竖屏看，全部卡片一屏放下、不用上下滑（6 词应为 2 列×3 行；12 词应为 3 列×4 行）。
- [ ] **每词都响且对应该词**：每张卡点一遍都出声，读的正是这张卡的词（听完一张再点下一张，6/6 或 12/12）。
- [ ] **连点不叠音**：快速连点几张不同的卡（如 A→B→C），同一时刻只有最后点的那段在播，不叠音。
- [ ] **同卡重点从头播**：同一张卡播到一半再点它，从头开始播，不是接着播。
- [ ] **按下放大高亮**：手指按住卡片时卡片放大、出现黄色高亮描边；松手后起播。
- [ ] **起播即时**：点下到出声几乎感觉不到等待（验收线 ≤200 ms）；按体感记「即时 / 有可察觉延迟」。
- [ ] **刷新重开正常**：退出页面再打开（或重新加载）一次，卡片都在、点卡仍响。
- [ ] **无空白报错**：全程没有白屏、没有报错提示，页脚「不是医疗器械」小字在。

### 把结果抄进 validation-log.md

测完把结果抄进 `data/families/family-a/validation-log.md` 的「真机验收」表（模板见 `templates/family-a/validation-log.md`），11 个字段一个不少：设备型号、系统版本、打开方式、一屏不滚动、每按必响、连点不叠音、飞行模式可用、按下反馈、起播延迟、结论、备注。「结果」写「通过 / 不通过 / 不适用」；「备注」写实际看到的（数字、原话、异常——静音键、音量也记在备注里）；「结论」写通过，或写不通过 + 卡在哪项。

### 常见问题

- **点了没声**：① 看手机侧边静音开关，拨到非静音；② 按音量键把音量调大；③ 确认是在 Documents by Readdle 里点的 `board.html`——微信直接预览、或在「文件」App 里点开只是静态预览，不跑脚本，不会响。
- **页面显示不全 / 卡片出屏**：确认手机是竖屏；退出再重新打开一次；还不对就把手机型号、系统版本和截图记进「备注」，「结论」记「不通过（一屏不滚动）」。
- **微信发过去打不开**：别用普通消息发，在「文件传输助手」里用「＋ → 文件」按文件发送；或改用 AirDrop 隔空投送 `board.html` 文件本身。
- **改了词或素材后手机还是旧板**：重新 `node src/build.mjs`，把新的 `board.html` 再发一次，覆盖手机上旧的那份。
- **安卓手机**：不用 Documents，用系统浏览器或 Chrome 直接打开 `board.html`。

---

## 路线 B：M1 12 词（生图 / TTS / 审核表）

路线 A 走通（M0 验收通过、孩子主动按了 ≥1 个词）后再走 M1：用 01–03 三段提示词整理画像、出 12 词词表、逐词写图卡 brief → Enconvo 生图挑图存 `icons/<id>.png` → Enconvo TTS 出 `audio/<id>.mp3` → `--review` 生成审核表交家长逐词 pass/redo → 装配 12 词 `board.html`，再按「手机真机验收」测一遍（12 词竖屏 3 列×4 行）。

每一步读什么、写什么、提示词怎么填、生图与 TTS 用哪组参数、审核表与 `review.yaml` 怎么写，都在 **`docs/m1-pipeline-guide.md`**（M1 操作手册），这里不重写。只记两条命令：

```bash
# 审核表：写到 --out 同目录；默认路径下产出 data/families/family-a/review.html，不需要音频
node src/build.mjs --review --briefs data/families/family-a/icon_briefs.yaml
# 装配 12 词板：仍是默认路径
node src/build.mjs
```

---

## 验收标准

对照 `docs/development-plan.md` §2.10（M0 验收单 5+1、M1 验收）和 `src/prompts/04-board-spec.md` 末尾「v0.1 实现约定」：

- [ ] **单文件 ≤5 MB、无外链**：build 自检打印 `≤5 MB：是`；产物只有一个 `board.html`，图片音频全内联，没有任何 http(s) 外链。
- [ ] **一屏不滚**：手机竖屏一屏放下全部卡片（M0 六词 2 列×3 行；M1 十二词 3 列×4 行）。
- [ ] **每按必响**：每张卡点下去都出声；6 词图文音对应无错位（M0 验收单 ③）。
- [ ] **连点不叠音**：快速连点只有最后一段在播（M0 验收单 ④）。
- [ ] **飞行模式可用**：断网、刷新后仍能打开、点响（M0 验收单 ⑤）。
- [ ] **起播 ≤200 ms**：点下到出声 ≤200 ms（M1 验收；无头 Chrome 彩排实测 4–53.6 ms，真机再按体感确认一次）。
- [ ] **按下有反馈**：按住时卡片放大 + 黄色高亮描边（04 v0.1 实现约定）。
- [ ] **孩子主动按 ≥1 个词**：周末试用，孩子自己按了至少一个词（M0 验收单 ⑥）。
- M0 验收单 ②：班车 2 当晚家长真机点响（家长回 10 秒视频）。
- M1 另加：12 词以上、每词家长审核 pass、断网可用、同一位家长一句回复（「这是他会用的」之类）。

---

## 常见卡点

1. **`读不到词表：…/data/families/family-a/vocab.yaml`** → 先确认命令是在仓库根目录跑的（`cd ~/Documents/project/40-ai/agents-project/personal-aac-agent`），再 `ls data/families/family-a/vocab.yaml` 看文件在不在、文件名是不是 `vocab.yaml`；还不行就 `node src/build.mjs --help` 对一下默认路径。
2. **`缺少素材，未生成输出文件：缺图：<id> … 缺音：<id>`** → build 是按 `id` 找 `icons/<id>.<扩展名>` 和 `audio/<id>.<扩展名>`：文件名必须和 `vocab.yaml` 的 `id` 完全一致（大小写敏感、不带空格、不带 `-1` 之类的后缀）；图收 `jpg/jpeg/png/heic/heif/webp`，音收 `m4a/mp3/wav`；放错目录（放进了 `raw/` 不算）也报缺。
3. **HEIC 不用转**：`icons/<id>.heic`（或 `.heif`）直接放，build 用系统 `sips` 转 JPEG，并把超过 800px 的大图压到 ≤800px，不用手动转格式。
4. **词表报错**（`词表 YAML 解析失败` / `第 N 条缺少 id 或 word` / `id 含非法字符` / `id 重复`）→ 对照 `templates/family-a/vocab.yaml` 的写法和缩进；`id` 只留英文字母、数字、`_`、`-`，不重复，不写中文。
5. **`≤5 MB：否`** → 会警告但仍生成文件。多半是音频太大（wav、或录音太长）：把 `audio/` 里的 wav 换成 m4a / mp3，或把那一句重录短一点，再 build 一次。
6. **手机点了没声 / 打不开** → 看「手机真机验收」的常见问题：静音开关、音量、是否用 Documents by Readdle 打开、微信是否按文件发送。
7. **改了词或素材，手机还是旧板** → 每次改完都要重新 `node src/build.mjs`，再把新生成的 `board.html` 重新发到手机覆盖旧的。
8. **真实素材进了 git** → 只放 `data/families/family-a/`，`templates/` 只复制不直接改；每次提交前 `git status --short`，看到 `data/families/` 下的路径就停（真进了 git 历史很难清干净）。

---

## 相关文档

- `docs/development-plan.md`：开发计划（§2.6–2.10 技术约定与验收、§3 M0/M1 任务表、§4 顺序与依赖）
- `docs/m1-pipeline-guide.md`：M1 12 词操作手册（01 → 02 → 03 → 生图 → TTS → 审核 → 装配）
- `docs/parent-material-guide.md`：给家长的一页纸（6 张照片 + 6 句录音怎么拍、怎么录、怎么发）
- `docs/consent-form.md`：家长知情同意书
- `templates/family-a/`：家庭起步模板（vocab.yaml、family_profile.yaml、validation-log.md、review.yaml、feedback.md）；说明见 `templates/README.md`
- `docs/m0-log.md`、`docs/m1-log.md`：M0 / M1 示例彩排日志
- `outputs/demo/board.html`：12 词示例板（1.33 MB，虚构素材）
