# M0 彩排日志（m0-log）

> 2026-12-23 · 分支 `main`（只在本地 commit，不 push）· 只用虚构样例与占位素材：未创建 `data/families/`，不含任何真实孩子数据。

**环境**：macOS（Darwin 27.2.0）· Node v26.12.1 · npm 11.20.0 · Claude Code 2.1.332（`~/.local/bin/claude`）· Google Chrome 159.0.8154.59（headless + CDP）· 系统自带 `sips` / `say` / `afconvert` · 唯一 npm 依赖 `yaml` 2.9.1（`node_modules/` 已 ignore，未生成 `package-lock.json`）。

## 节点表

| 节点 | 时间（2026-12-23，CST） | 做了什么 | 产出 | 结果 / 自检数字 |
| --- | --- | --- | --- | --- |
| N1 | ~00:04 | 基线核对：`.gitignore` 是否忽略 `data/families/`、`work/`；`assets/demo/`、`outputs/demo/` 能否进 git | —（只读） | `git check-ignore`：`data/families/x` 命中 `.gitignore:18 data/families/`；`work/claude-log.txt` 命中 `.gitignore:24 work/`；`assets/demo/icons/grandpa.jpg` 与 `outputs/demo/board.html` 均为 TRACKABLE ✓。附加发现：`node_modules/` 已 ignore（`.gitignore:15`）；`.enconvo/` 与 `package-lock.json` 不在 ignore 里（提交时不能 add，lockfile 本就没生成） |
| N2 | 00:04–00:08；00:11 补一处 | 用本机 Claude Code 写代码：`claude -p --permission-mode acceptEdits --output-format text`（任务书 `work/claude-brief.md`，日志 `work/claude-log.txt`） | `src/board-template.html`（169 行 / 4,982 B）、`src/build.mjs`（392 行 / 14,207 B）、`package.json`（282 B，依赖仅 `yaml ^2.9.1`） | Claude Code 自报自测 30/30；本机复核：`node --check src/build.mjs` 通过；`--help` 退出 0；`--review` 6 项（编号 1–6 + 图 + 词，6 图，0 个 http）；HEIC 输入→JPEG 600×600（18,684 B）；1600×1600→800×800（21,407 B）；缺素材列出名字且退出 1、不写输出；未知参数退出 1。00:11 让 Claude Code 补一行空 `touchstart` 监听（见 A2），日志 `work/claude-log-fix1.txt`（17 s） |
| N3 | 00:05–00:06 | 造占位素材（虚构） | `assets/demo/icons/<id>.jpg` ×6（600×600 JPEG）；`assets/demo/audio/<id>.m4a` ×6（`say -v Tingting` → `afconvert` AAC 32 kbps 单声道 22050 Hz） | 图标：grandpa 15,007 B / dad 15,567 B / orange 15,446 B / pretzel 20,367 B / truck 16,245 B / blocks 14,634 B。音频：grandpa 6,922 B / 0.654 s、dad 6,844 B / 0.627 s、orange 10,502 B / 1.351 s、pretzel 9,803 B / 1.224 s、truck 10,913 B / 1.502 s、blocks 6,686 B / 0.620 s。id 取示例前 6 个：grandpa、dad、orange、pretzel、truck、blocks |
| N4 | 00:09–00:11 | 生成示例板（见 A1：6 词子集词表） | `outputs/demo/board.html`（198,599 B）+ `assets/demo/vocab.demo6.yaml`（1,167 B） | 退出 0；词数 6，缺图 0，缺音 0（6/6）；总大小 198,599 B = 193.94 KB = 0.19 MB ≤ 5 MB（上限 5,242,880 B）；http(s) 字符串 0；`<button class="card">` 6、data:image/jpeg 6、`<audio preload="auto" src="data:audio/mp4;base64,…">` 6、`window.BOARD` 1、占位符残留 0、fetch/ES module 0。逐词字节：grandpa 图 14,264 + 音 6,922 = 21,186；dad 14,729 + 6,844 = 21,573；orange 14,518 + 10,502 = 25,020；pretzel 19,319 + 9,803 = 29,122；truck 15,389 + 10,913 = 26,302；blocks 13,621 + 6,686 = 20,307 |
| N5 | 00:14（补测 00:16） | 无头 Chrome（headless=new + CDP，移动模拟 390×844，DPR 1）以 `file://` 打开 `outputs/demo/board.html`，脚本 `work/verify-cdp.mjs` | `work/demo-390x844.png`（390×844 PNG，89,587 B）、`work/verify-result.json` | 6 张卡全在，标签：爷爷、爸爸、橙子、椒盐卷饼、小卡车、积木；`documentElement/body.scrollHeight` 844 = `innerHeight` 844（一屏不滚动，scrollWidth 390）；网格 2 列（181px×2）×3 行（264.27px），单卡 181×264.3，短边 181 ≥150；页脚「不是医疗器械」11px（y=824.8，h=19.2，bottom=844）；6 个 `<audio preload="auto" data:audio/mp4;base64>` readyState 4。逐词点击 6/6：`paused=false` 且 currentTime 前进（0.095→0.249、0.084→0.258、0.092→0.246、0.079→0.254、0.092→0.247、0.08→0.255），任一时刻仅 1 个在播。换卡：点 grandpa 再点 orange → grandpa `paused=true` @0.108，orange `paused=false` @0.089。连点 3 张（dad→blocks→truck，间隔 50 ms）：仅 truck 在播 @0.06，另 5 个 paused；再连点 grandpa→pretzel→orange：仅 orange 在播 @0.116。全部播完后 6/6 paused。同一张连点：orange 0.39 → 重头 0.021。按下反馈：`transform: matrix(1.04693…)`（≈scale 1.05）、`outline: 4px solid rgb(255, 210, 63)`、z-index 5；按住时尚未播放，松手后 grandpa 起播。console error 0 |
| N6 | 00:17 | 写日志：节点表 + 决策记录 | `docs/m0-log.md` | 本文件 |
| N7 | 00:18 | 本地提交（不 push）：提交一 = 已有文档改动（8 个文件）；提交二 = 本次彩排产物（18 个文件） | 两个本地 commit（见下「提交记录（N7，本地不 push）」） | 提交一 `61fcc7b`（8 files，+449 −71）；提交二 `feat(m0): 模板、构建脚本与虚构样例示例板`（18 files，+836，即本文件所在的提交）；提交前 `git status --short` 确认只 stage 应提交文件；HEAD 树里 `.enconvo/` 0、`data/families` 0、`work/` 0、`node_modules` 0；提交后工作区只剩未跟踪的 `.enconvo/` |

## N5 补测（布局规则，非 N5 必需）

| 场景 | 视口 | 网格 | 单卡 / 短边 | 一屏不滚 | 播放 |
| --- | --- | --- | --- | --- | --- |
| 6 词示例板 · 竖屏 | 390×844 | 2 列×3 行 | 181×264.3 / 181 ≥150 | scrollHeight 844 = innerHeight 844 ✓ | 6/6 ✓ |
| 6 词示例板 · 横屏 | 844×390 | 3 列×2 行 | 269.3×173.4 / 173.4 ≥150 | 390 = 390 ✓ | 6/6 ✓（截图 `work/demo-844x390.png`） |
| 12 词 · 竖屏（临时板 `work/t12/board12.html`） | 390×844 | 3 列×4 行 | 118×196.2 / 118 ≥110 | 844 = 844 ✓ | 12/12 ✓ |
| 12 词 · 横屏（同上） | 844×390 | 4 列×3 行 | 200×112.9 / 112.9 ≥110 | 390 = 390 ✓ | 12/12 ✓ |

12 词临时板用示例完整 12 词词表 + 12 份复制占位素材（`work/t12/assets/`，仅验证用，不进 git）构建：12/12 无缺，363,321 B（354.81 KB / 0.35 MB），≤5 MB。

## 决策记录

- **D1（用户批准）**：先越 G0 门，只做 M0 彩排——只用虚构样例与占位素材，绝不碰任何真实孩子数据，不创建 `data/families/`。本日志所有产物均为虚构/合成素材。
- **D2（用户批准）**：每完成一个节点在本地 git commit，不 push。
- **D3（用户批准）**：本次提交不包含 `.enconvo/`，也不包含真实数据（无 `data/families/`）。`.enconvo/` 不在 `.gitignore` 里，提交时按显式路径 `git add` 避开，并在提交前用 `git status --short` 确认。
- **D4（Lead 决定）**：把 `.enconvo/` 加入 `.gitignore`，防误提交（提交三已加在环境段第 8 行；其后行号顺移：`data/families/` → `:19`，`work/` → `:25`，上文 N1 与复核记录里的 `:18`、`:24` 是加行前的行号）。
- **D5（Lead 决定）**：小屏（360–375px 以下）单卡尺寸不足只在 M1 覆盖小屏安卓时再调 padding/gap；M0 目标视口 375–390px 已达标，不返工。
- **D6（Lead 决定）**：本机仓库无 remote，不推送；今晚交付到这里，下一步等 Alex 明天发 3 条转介消息、过 G0。

## 执行中的假设与偏差

- **A1（N4 词表口径）**：任务给的 N4 字面命令是 `--vocab data/examples/vocab.example.yaml --assets assets/demo`，但示例词表是 12 词、`assets/demo` 只有前 6 词的占位素材；按 04 规格（v0.1 第 7 条）与任务书「每词有图有音，缺了列名字、退出码 1」，字面命令**按设计失败**：退出 1，列 `缺图：want、more、no、help、love、head_press` 与对应的 `缺音` 6 行，不写输出文件。为满足 N4「自检 6/6 无缺」，从 `vocab.example.yaml` 逐字摘出前 6 条写成 `assets/demo/vocab.demo6.yaml`（已用 YAML 解析对比：与示例前 6 条深度相等），用 `node src/build.mjs --vocab assets/demo/vocab.demo6.yaml --assets assets/demo --out outputs/demo/board.html` 构建。完整 12 词留到 M1/M4 补齐 12 份素材后再用 `vocab.example.yaml` 直接构建（`work/t12` 已用 12 份复制素材试通：12/12）。
- **A2（iOS 按下反馈）**：iOS Safari / WKWebView 上只有页面存在 `touchstart` 监听时 CSS `:active` 才生效，否则点卡没有放大+高亮。让 Claude Code 在模板脚本的 IIFE 里（绑定 click 之前）加一行 `document.addEventListener("touchstart", function () {}, { passive: true });`，未改样式和点击回调（回调仍只做「暂停其他 → currentTime = 0 → 同步 play() → .catch()」四件事）。无头 Chrome 验证按下时样式生效；真机 iPhone 未测。
- **A3（真机未测）**：N5 只做无头 Chrome；真机 iPhone（Documents by Readdle 打开、飞行模式、静音键）不在本节点范围，留给 M0-0 / M0-1 验收。`-webkit-touch-callout: none` 是 Safari 专有属性，Chrome 的 getComputedStyle 读不到，只在模板中确认已声明。

## 复核结论（T-16，Reviewer，2026-12-23）

- **结论：通过（Accept），无阻塞问题**。Reviewer 只读复核，未改任何项目文件。
- 复核独立复跑要点：`build.mjs` 重新生成的示例板与 `outputs/demo/board.html` 字节一致（sha256 `f41e8738…`，198,599 B）；字面 12 词命令退出 1；`--review` 124,657 B；1600×1600 PNG → 800×800 JPEG、600×600 HEIC → 600×600 JPEG；超 5 MB 只警告仍生成（6×4.1 MB 音频 → 32,929,703 B，打印 31.40 MB 警告，退出 0）；内联图与 `sips` 重编码字节一致、内联音频与 `assets/demo` 字节一致；无头 Chrome 390×844、844×390 与 12 词临时板均通过；`data/families` 不存在；两次提交内容边界无误；`.gitignore:18 data/families/`、`:24 work/` 命中。
- 跟进 4 条（均非阻塞）：
  1. 日志 N7 行「+835」与 `git show --shortstat 8b22cf9` 的 18 files, +836 差 1 行 → 已在提交三更正为 +836。
  2. `.enconvo/` 不在 `.gitignore` → 已在提交三把 `.enconvo/` 加入 `.gitignore`（D4）。
  3. ≤360px 小屏单卡略低于规格值（360 宽竖屏 12 词 108px、667×375 横屏 107.9px、740×360 横屏 102.9px；320 宽 6 词 146px <150px；375–390px 目标视口合格）→ 记给 M1 覆盖小屏安卓时再调 padding/gap，不阻塞 M0（D5）。
  4. 示例板用 `assets/demo/vocab.demo6.yaml` 6 词子集构建（与示例前 6 条深度相等，已在 `assets/demo/` 边界内）→ 接受，报告按 A1 口径说明。
- 未查 / 已知风险：真机 iPhone（Documents by Readdle、静音键、飞行模式、iOS `:active` 依赖 touchstart 监听）未测，留给 M0-0 / M0-1；`-webkit-touch-callout` 无法在 Chrome 计算样式里读出，仅确认模板有声明。

## 提交记录（N7，本地不 push）

- **提交一**：`61fcc7bc3bdfb88c204cd240e4b60d73ae098ca3`（短 `61fcc7b`）`docs: 更新规划与开发计划，补同意书和家长素材指南`—— 8 个文件：README.md、docs/agent-design.md、docs/consent-form.md、docs/development-plan.md、docs/mvp-plan.md、docs/parent-material-guide.md、docs/project-plan.md、src/prompts/04-board-spec.md（+449 −71）。
- **提交二**：`feat(m0): 模板、构建脚本与虚构样例示例板`（即本文件所在的提交）—— src/board-template.html、src/build.mjs、package.json、assets/demo/（icons/ 6 张、audio/ 6 段、vocab.demo6.yaml）、outputs/demo/board.html、docs/m0-log.md。不含 `.enconvo/`、`data/families/`、`node_modules/`、`work/`。
- **提交三**：`chore: 补录复核结论与决策，忽略 .enconvo`（即本文件所在的提交）—— `.gitignore`（新增 `.enconvo/`）、`docs/m0-log.md`（N7 行 +835→+836、复核结论、D4–D6、本行）。提交后 `git status --short` 为空。
