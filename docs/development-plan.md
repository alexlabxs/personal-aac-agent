# 开发计划与任务清单：个性化沟通板 Agent（AAC）

> v0.1 · 2026-12-22 · 配套：`docs/mvp-plan.md` v0.3

**一句话**：里程碑和已定决定不变；把「M0 手工 6 词 → M1 流水线 12 词 → M2 10 分钟 → M4 试用复盘」落成 Alex 每次班车照做的小任务卡，并把工程细节（单文件 HTML、目录、脚本、提示词怎么用、语音与离线、验收）一次定死。

**给 Alex 的用法**：班车前 2 分钟只看当次那张任务卡；每条都有「产出」和「算完成」，做完打勾。班车只做本地步骤；装依赖、让 Enconvo 出草稿、收家长回复都放班车外。

## 1. G0 门（2027-01-01 前，不写一行代码）

止损线照旧。G0 期间只做：

| 编号 | 做什么 | 产出 | 算完成 | 时间 |
| --- | --- | --- | --- | --- |
| G0-1 | 12-23 当天给 3 位同事/亲戚/幼儿园老师各发一条 ≤30 字转介消息 | 发出记录 | 3 条发出 | 10 分钟·家里 |
| G0-2 | 写一页纸同意书：收什么（6 张照片、6 句录音、试用观察记录）、只存本机、试用结束后 7 天内删除、只有 Alex 能看、怎么删、可以拒绝、不是医疗、声音单独勾选；签字或微信回「同意」截屏留档 | `docs/consent-form.md` | 打印或转发可用 | 30–45 分钟·家里 |
| G0-3 | 写一页给家长：按 6 个词顺序各拍 1 张照片（微信发原图）、各录第一人称短句（每词一句 ≤3 秒，超了让家长重录或直接用；手机自带录音机，一词一个文件，发文件不发语音条）、问清手机型号 | `docs/parent-material-guide.md` | 家长照做不出错 | 15 分钟·家里 |
| G0-4 | 12-28 前 15 分钟家长对话（用 01 的问题当提纲，第一句讲清不承诺疗效），选 6 个词（2 家人 + 2 食物 + 2 玩具），签同意书；说清 iPhone 要装一个免费本地查看器 App（Documents by Readdle），不上传不联网 | 对话记录、签好的同意书 | 6 个词写下、同意书签好（「同意」截屏存 `data/families/family-a/consent/`） | 15 分钟 |
| G0-5 | 12-31 前收齐 6 张照片 + 6 份录音文件，记下设备型号，约周末试用 | `data/families/family-a/raw/` 原件 | 照片 6 + 录音 6 齐、型号记下 | 微信 |

1/1 还没签 → 按止损转纯内容；G0 期间只备这两份一页纸。

## 2. 技术方案与选择（每条一个默认，已定）

### 2.1 单页 = 一个自包含文件

`data/families/family-a/board.html`：CSS/JS/图片/音频全内联（data URI）。原因：iPhone「文件」点 HTML 只是 Quick Look，不跑 JS、不加载外部文件；Safari 不能直接开本地文件；安卓从下载目录打开有 content:// 路径失效。多文件在手机上等于打不开。

### 2.2 打开方式

默认按 iPhone 最严路径准备——用免费查看器 Documents by Readdle 打开本地 HTML（备选 Sitecase）；安卓 Chrome/系统浏览器直接开。试用前让家长关静音键、音量调大。

### 2.3 页面

原生 HTML+CSS+JS，一个模板 `src/board-template.html`；不写 ES module、不 fetch、不引 CDN 字体/图标；数据内联成 `window.BOARD = {...}`。手机竖屏优先：`100dvh` 满屏网格；M0 六词竖屏 2 列×3 行（375–390px 宽时单卡约 170px），横屏 3 列×2 行；M1 十二词竖屏 3 列×4 行，横屏 4 列；每卡图片 `object-fit:cover` + 底部短标签，点击区 M0 六词铺满一屏、单卡短边 ≥150px，12 词 ≥110px；`touch-action: manipulation`、禁长按选图、`viewport-fit=cover`、系统字体；页脚小字「不是医疗器械」。v0 不做：句子条、家长模式、统计、设置。

### 2.4 声音

只用原生 `<audio>`，不用 Web Audio（iOS 静音键下会被静音）。不换 src：每词一个 `<audio preload="auto" src="data:audio/…;base64,…">` 页面加载时就位；点击回调只做「暂停其他 → `currentTime = 0` → 同步 `play()` → `.catch()`」；卡片按下放大 + 高亮描边；连点不叠音、换卡立刻切。

### 2.5 构建

`src/build.mjs`（Node 现有版本，唯一 npm 依赖 `yaml`），只干四件事：读 vocab → 校验每词有图有音（缺了列名字、退出 1）→ 用 macOS 自带 `sips` 把图压成 800px JPEG（HEIC 顺带转）→ 把模板 + 数据写成单文件 HTML，打印每词字节数、总大小，超 5 MB 警告。

命令：`node src/build.mjs --vocab <yaml> --assets <目录> --out <html>`，默认指向 `data/families/family-a/`；`--review` 模式生成审核表 `review.html`（编号 + 图 + 词）。不引 Vue/TS/Vite/React、不用 Python、不写后端、不写 agent 框架。

### 2.6 四段提示词怎么被用

都在 Enconvo 对话里手工跑、产出贴回文件；M0 完全不用 01–03。

- **01**：M0 的 15 分钟家长对话拿它的 11 个问题当提纲（只问不跑）；M1-1 把 M0 对话记录整理成 `family_profile.yaml`。
- **02**：M1-2 输入 family_profile → 12 词 `vocab.yaml`（默认 12 = 3 列×4 行）→ 家长删改定稿；`audio_text` 就是 TTS / 录音的台词。
- **03**：M1-3 每词 + 画像风格颜色 → `icon_briefs.yaml`（positive / negative / review_question）→ M1-4 拿 positive 去生图；review_question 进审核表。
- **04**：不是提示词，是模板与 `build.mjs` 的验收规格；过时处由「v0.1 实现约定」覆盖（见 §6）。

### 2.7 目录与文件

真实家庭只有一个目录；代号 `family-a`，文件名不出现孩子昵称。

- 源码：`src/board-template.html`、`src/build.mjs`、`package.json`
- `data/families/family-a/`（已在 .gitignore，真实数据只进这里）：
  - `raw/` 家长发来的原图原音，不改
  - `consent/` 同意书照片或「同意」截屏
  - `icons/<id>.jpg|png` 每词图卡（M0 实物照片，M1 AI 图）
  - `audio/<id>.m4a|mp3` 每词音频
  - `family_profile.yaml`、`vocab.yaml`、`icon_briefs.yaml`、`review.yaml`
  - `validation-log.md` 验证记录（真实观察，不进 git）
  - `board.html` 产出
- `data/examples/` 虚构样例（已有）
- `assets/demo/` 彩排占位素材（可进 git）
- `outputs/demo/board.html` 虚构 demo（可进 git）
- `work/` 临时与候选图（已 ignore）

### 2.8 结果文件怎么流转

- **M0**：家长发来 → `raw/` → 复制改名 `icons/<id>.jpg`、`audio/<id>.m4a` → `vocab.yaml` 6 条 → `node src/build.mjs` → `board.html` → 微信发家长 → 家长真机点响 → 周末试用 → `validation-log.md`。
- **M1**：01 → `family_profile.yaml` → 02 → `vocab.yaml` → 03 → `icon_briefs.yaml` → 生图候选 `work/candidates/<id>-N.png` → 挑图 `icons/<id>.png` → 审核 → `review.yaml` → 重画 → TTS → `audio/<id>.mp3` → build → `board.html` → 家长看。
- **M4**：`data/examples/` → `assets/examples/` → build → `outputs/demo/board.html`。

### 2.9 语音与素材

M0 家长用手机自带录音机，按 6 个词固定顺序，一词一条，第一人称短句（「我想吃橙子」「还要」），每词一句 ≤3 秒（超了让家长重录或直接用，不在电脑上剪音），同一安静房间一次录完，发文件（微信语音条导不出来，不能收）；照片发原图。收到后原件进 `raw/`，复制改名 `<id>.m4a`、`<id>.jpg`。

`m4a`/`mp3`/`wav` 直接用；安卓 `3gp`/`amr` 用 `ffmpeg -i in.3gp -ac 1 -b:a 64k out.m4a` 转一次（ffmpeg 缺就 `brew install ffmpeg`，家里装）。M1 的 TTS 用 Enconvo 现成的 TTS 渠道逐词读 `audio_text` 出 mp3，不买新 API、不克隆声音；无网兜底 `say -v Tingting`；家长原声可直接用。大小：6 词板约 1–1.5 MB，12 词板 ≤5 MB。

### 2.10 验收与测试

脚本自检（词数、缺图缺音、每词字节、总大小、无 http 外链）；电脑双击 `board.html` 直接开（全内联），Chrome 设备模拟 390×844 看一屏放下不滚动；自己 iPhone 实测 4 条（一屏放下不滚动 / 每按必响 / 连点不叠音 / 飞行模式仍可用）。

- **M0 验收单（5+1）**：① 单文件 ≤5 MB、无外链；② 班车 2 当晚家长真机点响（家长回 10 秒视频）；③ 6 词图文音对应无错位；④ 连点不叠音；⑤ 飞行模式、刷新后可用；⑥ 周末：孩子主动按 ≥1 个词。
- **M1 验收**：12 词以上、每词家长审核 pass、断网可用、200 ms 内起播、同一位家长一句回复。

两班车各 ≤60 分钟任务 + 20 分钟余量；家长真机点响在班车 2 当晚。

### 2.11 版本与备份

`main` 上每完成一个班车任务提交一次（一句话）；真实素材不在 git，`raw/` 原件试用结束前别删；README「运行或使用方法」脚本出来后补 3 行。

## 3. 开发任务清单

### M0 · 手工最小版（第 1 周：2 次班车 + 1 个周末）

| 编号 | 做什么 | 产出 | 算完成 | 时间块 |
| --- | --- | --- | --- | --- |
| M0-0 | 班车前家里（有网）：`npm i yaml`；自己手机先装 Documents by Readdle；Enconvo 按 §2.3–2.5 出 `src/board-template.html`、`src/build.mjs` 草稿；用 examples 前 6 词 + 自己录 6 句 + 6 张占位图拼出 `outputs/demo/board.html`，自己手机点响；核对 5 项：同意书已签、6 词已选、设备型号已知、6 张原图 + 6 个录音文件齐并逐个听过与词对应（约 10 秒） | 草稿 + `outputs/demo/board.html` | 示例板自己手机点响；5 项全过 | 家里 20' |
| M0-1 | 班车 1（只对示例板）：模板 + 脚本改到 `node src/build.mjs --help` 不报错、示例板过自检（6/6 无缺、打印大小）、Mac 双击 6 词点响、飞行模式仍响；截「打开步骤」图 | 过检的模板/脚本 + `work/open-steps.png` | 自检 + 飞行模式点响 | 班车 1 · ≤60'，余 20' |
| M0-2 | 班车 2：`raw/` 原件复制改名 `icons/<id>.jpg`、`audio/<id>.m4a`；写 `vocab.yaml` 6 条；跑 build 出 `board.html`；Mac 自检；微信发家长 + 打开步骤图；提交前 `git status --short` 看一眼再提交；约周末试用 | `board.html`、`vocab.yaml` | 6/6 无缺、Mac 点响、已发、已提交 | 班车 2 · ≤60'，余 20' |
| M0-3 | 班车 2 当晚（家里）：家长真机点响（家长回 10 秒视频）；不响就远程指导（iPhone 用 Documents 打开），第二天当面 | 家长回「响了」 | 家长真机点响（不等周末） | 家里 10' |
| M0-4 | 周末试用：家长操作、Alex 旁观；填 6 词观察表（愿不愿点、点了哪个、点了多久）+ 一句结论；写 `validation-log.md`（含两次班车记录）；README 当前状态加一行 | `data/families/family-a/validation-log.md` | 观察表填完；结论写「M0 通过」或「换素材重试」 | 周末 60–90' + 当晚 20' |

（与 mvp-plan M0 的差异只有班车内部分工：素材在签字后微信收齐（G0-5），第一次班车先彩排示例板不空等；里程碑与验收不变。）

### M1 · 词表 + 图卡流水线（第 2–3 周，班车 3–7，共 5 次班车，2–3 周约 10 次，余为缓冲）

| 编号 | 做什么 | 产出 | 算完成 | 时间块 |
| --- | --- | --- | --- | --- |
| M1-1 | 跑 01：把 M0 对话记录整理成 `family_profile.yaml`（13 字段），发家长确认 | `family_profile.yaml` | 字段齐、家长回「对」 | 班车 3 · 20' |
| M1-2 | 跑 02：family_profile → `vocab.yaml` 12 词（3×4）；发家长删改定稿 | `vocab.yaml` | ≥12 词、含我要/还要/不要/帮我、家长回「这些他会用」 | 班车 3 · 40' + 家长 1–2 天 |
| M1-3 | 逐词跑 03 → `icon_briefs.yaml`（每词 positive/negative/review_question） | `icon_briefs.yaml` | 条数 = 词数 | 班车 4 · 30' |
| M1-4 | 生图挑图：家里（有网）用 03 的 positive 每词出 2–3 张 → `work/candidates/<id>-N.png`；班车只挑图，挑 1 张存 `icons/<id>.png` | `icons/` 12 张 | 12 张齐、单主体、无文字、方图 | 班车 4 · 20' + 班车 5 · 20' |
| M1-5 | TTS：家里用 Enconvo TTS 逐词读 audio_text 出 `audio/<id>.mp3`；班车抽听 3 条 | `audio/` 12 段 | 12 段齐、每段 ≤5 秒、电脑能放 | 班车 5 · 10' |
| M1-6 | 审核表：`build --review` 出 `review.html`（编号 1–12 + 图 + 词 + review_question）后在 Mac 打开截成一张带编号的图（或打印 PDF）发微信，家长回「几号重画」；记 `review.yaml` | `review.html`、`review.yaml` | 每词一行 pass/redo | 班车 6 · 20' + 家长 1–2 天 |
| M1-7 | 重画 + 装配：redo 的词回 M1-4 重画复审；跑 build 出 `board.html`；按 M1 验收单过一遍 | `board.html`（12+ 词） | 全 pass；断网、刷新后每词点得响、≤200ms 起播 | 班车 7 · 60' |
| M1-8 | 给同一位家长看：发板 + 收一句回复；记一次审核通过率与各任务实际用时 → `validation-log.md`；README 加一行 | 家长回复 + 记录 | 家长回「这是他会用的」之类的一句 | 班车 7 · 20' + 家长回复 |

（生图、TTS 要网要等，挪到家里做；班车只留贴提示词、存结果、挑图、填表。）

### M2 · 10 分钟配置（第 4 周；粗）

| 编号 | 做什么 | 产出 | 算完成 | 时间块 |
| --- | --- | --- | --- | --- |
| M2-1 | 引导页 `src/intake.html`：01 的 11 个问题做成填空 + 选风格颜色 + 上传照片/录音 → 导出 `family_profile.yaml` | `src/intake.html` | 自己填一遍能导出 | 班车 8 |
| M2-2 | 上传即落盘：素材按 `<id>.jpg` / `<id>.mp3` 直接进 `data/families/<新代号>/`，一条命令出 `board.html`，不手工搬文件 | 自动落盘 + 命名规则 | 零手工复制 | 班车 9 |
| M2-3 | 一条命令：`npm run board -- <代号>` 串起 vocab → TTS → build | `package.json` 脚本 | 一条命令从词表到 `board.html` | 班车 9 |
| M2-4 | 新家长计时：一位没参与过的新家长 ≤10 分钟拿到板；卡住就砍字段/砍步骤 | 计时记录 | mvp-plan M2 验收 | 周末/班车 10 |

### M4 · 小范围试用与复盘（第 5–6 周；只列工程相关 3 条，其余照 mvp-plan）

| 编号 | 做什么 | 产出 | 算完成 | 时间块 |
| --- | --- | --- | --- | --- |
| M4-1 | 虚构 demo：`data/examples` 的 12 词出图 + TTS 存 `assets/examples/`，build → `outputs/demo/board.html`（可进 git） | `outputs/demo/board.html`、`assets/examples/` | 断网能开、12 词点得响、全是虚构素材 | 1 次班车 |
| M4-2 | 反馈表：每户 3 行（主动按次数、最先用哪个词、家长一句话） | `data/families/<代号>/feedback.md` | 每户有记录 | 试用前 10' |
| M4-3 | 复盘 + 收尾：`docs/m4-review.md` 去标识、结尾一句继续/停；按同意书删 `data/families/<代号>/` 整目录，`git status --short` 确认没进 git | `m4-review.md`、清理确认 | 复盘有结论、无真实素材残留 | 1 次班车/周末 |

## 4. 顺序与依赖

- G0（签同意书）→ M0 →（M0 验收通过）→ M1；M1 前另做完：拿 M0 和试用记录找特教老师或康复师聊 15 分钟，记一条边界建议（不卡 M0）。M1 → M2 → M4 逐段推进，上个里程碑没验收不开始下一个。
- M1 链：M1-1 → M1-2（等家长删改）→ M1-3 → M1-4 → M1-6（依赖候选齐）→ 家长回复 1–2 天 → M1-7 → M1-8；生图和 TTS 都在家里做（要网要等），不占班车；班车 5 抽听 TTS 与 M1-4 挑图无依赖。
- 班车分配：班车 3 = M1-1 20' + M1-2 40'（余 20'）；班车 4 = M1-3 30' + 挑图 20'（余 30'）；班车 5 = 挑图 20' + 抽听 10'（余 50'）；班车 6 = 审核表 20' + 发出；班车 7 = M1-7 60' + M1-8 20'。
- 关键路径都在「家长回复」上：词表删改、审核表当天发，只问「第几号重画」这种二选一；等回复的 1–2 天不占班车。
- 空出的班车（M1 的 5 次缓冲）不预排新事，留给班车被干扰时补。

## 5. 和现有文档对应

- **mvp-plan 勾选项**：M0 ①选 6 词→G0-4；②第一次班车收素材→G0-5 + M0-2（落盘）；③第二次班车拼 HTML→M0-0/M0-1/M0-2；④周末试用→M0-4。M1 ①01→M1-1 ②02→M1-2 ③03→M1-3、M1-4 ④语音→M1-5 ⑤审核表→M1-6 ⑥04 装配→M1-7 ⑦家长看→M1-8。M2 四条→M2-1..4。M4→M4-1..3。M3 不做。
- **agent-design 模块**：1 画像访谈→01 + M1-1；2 词表设计→02 + M1-2；3 图卡生成→03 + M1-3/M1-4/M1-6；4 声音→G0-3、M0-2、M1-5；5 沟通板构建→M0-0..M0-2、M1-7；6 教学与追踪→不做。数据契约：`family_profile.yaml`、`vocab.yaml` 照字段，落在 `data/families/family-a/`；board manifest 不写，按 `<id>` 约定找图与音。人工审核点：词表 M1-2、图卡 M1-6、语音 M1-5 抽听。
- **04 规格**：200ms 起播、断网、刷新、无追踪 → 模板与 `build.mjs` 的验收；点击区按 v0.1 约定（M0 单卡短边 ≥150px，12 词 ≥110px）；过时处由 v0.1 约定覆盖。

## 6. 文档缺口与处理

1. **真实素材路径漏洞**：agent-design/04 写 `data/family_profile.yaml`、`data/vocab.yaml`、`assets/icons`、`assets/audio` 分散，其中两个 `data/*.yaml` 不在 .gitignore，照做会把孩子昵称带进 git → 真实数据一律进 `data/families/<代号>/`（已 ignore），04 加 v0.1 约定。
2. 同意书没模板 → `docs/consent-form.md`（配套新建）。
3. 家长素材指南没有 → `docs/parent-material-guide.md`（配套新建）。
4. **04 规格过时/冲突**：写「9–13 寸平板横屏」「≥120×120 px」而 M0 是家长手机（v0.1 改为 M0 六词竖屏 2 列×3 行、单卡短边 ≥150px）；「家长模式入口：切换词表、重新上传、导出统计」是 M3 内容；没写 M0 照片命名、m4a、单文件打包 → 末尾加「v0.1 实现约定」十几行（配套修改）。
5. 验证记录没落盘位置 → `data/families/<代号>/validation-log.md`（不进 git）。
6. 提示词怎么被用没写 → §2.6。
7. 生图工具、TTS 渠道、依赖没写 → 默认 Enconvo 现成出图 / TTS，不买 API；Node 已有，npm 只装 `yaml`，ffmpeg 缺才装。
8. `outputs/board/` 与真实板路径 → v0.1：真实板 `data/families/<代号>/board.html`、demo `outputs/demo/board.html`；README 相应改（配套修改）。
9. README「运行或使用方法」待补充 → 配套修改写 3 行。

没改 mvp-plan、project-plan 的正文。

## 7. 风险（提前看到 → 怎么办）

| 风险 | 怎么办 |
| --- | --- |
| 9 天约不到家长 | G0-1 明天就发；12-28 没签 → 1/1 前只备两份一页纸，不写代码，准备转纯内容。 |
| 开发跑太远 | M0 代码封顶「一个模板 + 一个脚本 + 一个示例板」；不碰 TTS、生图、统计。 |
| 班车做不完/被干扰 | 每班车只认一个结果（班车 1 示例板在自己手机响，班车 2 家长真机响）；装依赖、出草稿放家里；M1 留 5 次班车缓冲。 |
| 真素材进 git | 只进 `data/families/family-a/`；每次提交前 `git status --short` 看一眼；`raw/` 原件试用结束前不删。 |
| 家长 iPhone 不愿装查看器 | G0-4 就问清并说清免费、不上传；不同意就如实说没有「不上传 + 离线」两全，这台设备 M0 做不了，记进 validation-log，换一位愿意装查看器的家长。 |
| 家长回复慢 | 当天发、只问二选一；等回复的天数不占班车。 |
| 图认不出 | M1-6 审核表，redo 重画；不用通用图标。 |

## 8. 待你拍板（只有 Alex 能定；默认已给，不卡执行）

- **第一位家长找谁**：默认走 G0-1 的 3 位转介（同事/亲戚/幼儿园老师）。
- **2027-01-01 止损线**：照旧。
- **是否让家长装查看器 App**：默认同意装（Documents by Readdle，免费、不上传、不联网）。
- **真实素材保留多久**：同意书里留空由 Alex 填，默认试用结束 7 天内删。
