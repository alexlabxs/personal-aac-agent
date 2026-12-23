# M1 彩排日志（示例 12 词）

> 2026-12-23 · 分支 `main`（只在本地 commit，不 push）· 只用虚构样例：`data/examples/` 的画像、12 词与 `assets/examples/` 的图标/语音均为示例素材，未创建或修改 `data/families/`，不含任何真实孩子数据。

**环境**：macOS（Darwin 27.2.0）· Node v26.12.1 · Google Chrome（headless=new + 原生 CDP，移动模拟）· 系统自带 `sips` / `afinfo` · 唯一 npm 依赖 `yaml`。

## 节点表

| 节点 | 做了什么 | 产物路径 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| M1-1 | 家庭画像 | `data/examples/family_profile.example.yaml`（626 B） | 沿用已有示例（未重跑 01） | 虚构样例（非真实家庭）：圆润的二维动画风格、橙色/天蓝色；真实 M1-1 需家长访谈。 |
| M1-2 | 词表 | `data/examples/vocab.example.yaml`（2,076 B） | 沿用已有示例（未重跑 02）：12 词，含我要/还要/不要/帮我 | id 顺序 grandpa、dad、orange、pretzel、truck、blocks、want、more、no、help、love、head_press；未改词。 |
| M1-3 | 逐词跑 03 → 图卡 brief | `data/examples/icon_briefs.example.yaml`（8,798 B） | 12 条；每条恰好 `id / positive / negative / review_question` 四字段且全部非空；id 与顺序和 vocab 完全一致 | 全部中文；positive 均写明方图、单一主体、背景干净、圆润二维动画、橙/天蓝；negative 排除文字/字母/标志等；家人不画相似正脸；review_question 是给家长的一句话（如「这张图孩子能一眼认出是爷爷吗？」）。 |
| M1-4 | 生图挑图 | `assets/examples/icons/<id>.png` ×12（800×800 PNG，合计 8,501,900 B） | 12/12 齐，全部 800×800 方图；每词 2 张候选（共 26 张留在 `work/candidates/`，work/ 已 gitignore） | 挑图标准：单一主体、无文字/字母/标志、画面干净。love、more 因 openai 生图路由当时 400 改走同一 Enconvo Cloud 的 gemini 路由，画风略异（见「已知偏差」）。 |
| M1-5 | TTS 逐词读 audio_text | `assets/examples/audio/<id>.mp3` ×12（合计 226,208 B） | 12/12 齐；afinfo 时长 0.76–1.88 s，全部 ≤5 秒；128 kbps / 44.1 kHz 单声道 mp3 | 文本 = vocab 的 audio_text；voice `56AoDkrOh6qfVPDXZ7Pt`（enconvo_elevenlabs 默认音色），speed 0.95；班车抽听留给真实 M1。 |
| M1-6 | 审核表 + 审核记录 | `outputs/demo/review.html`（1,091,700 B / 1066.11 KB / 1.04 MB）；`data/examples/review.example.yaml`（871 B） | review.html：编号 1–12、12 张内联图（data:image/jpeg）、12 个词、12 条 review_question 全在，逐条与 briefs 一致；build 报告「图卡 brief：已载入 12 条，缺图 0」。review.example.yaml：12 条，id 与 vocab 同序，status 全部 pass，每条带一行 note「示例彩排，无家长参与」 | 命令见下；无外链。真实家庭的审核才写 `data/families/<代号>/review.yaml`（D8）。 |
| M1-7 | 装配 12 词示例板（无 redo 词可重画） | `outputs/demo/board.html`（1,398,537 B / 1365.76 KB / 1.33 MB）；M0 旧板改存 `outputs/demo/board-6word-placeholder.html`（198,599 B） | 自检：词数 12、缺图 0、缺音 0（12/12）、≤5 MB：是（上限 5,242,880 B）、无外链；无头验证 390×844 与 844×390 全部通过（见「验证结果」） | 旧板 sha256 前 12 位 `f41e873877df`，与 M0 原 board.html 字节一致；逐词字节见下。 |
| M1-8 | 给真实家长看板并收一句回复 | — | 示例彩排不适用：无真实家长 | 不编造家长回复（D10）；真实 M1-8 留给第一位试用家长。 |

## 构建命令与自检输出

```
node src/build.mjs --review --vocab data/examples/vocab.example.yaml --assets assets/examples \
  --briefs data/examples/icon_briefs.example.yaml --out outputs/demo/review.html
→ 审核表已生成；词数：12；图卡 brief：已载入 12 条；缺图：0；总大小：1091700 B（1066.11 KB / 1.04 MB）；输出 outputs/demo/review.html

node src/build.mjs --vocab data/examples/vocab.example.yaml --assets assets/examples \
  --out outputs/demo/board.html
→ 词数：12；缺图：0；缺音：0；总大小：1398537 B（1365.76 KB / 1.33 MB）；≤5 MB：是（上限 5242880 B）；输出 outputs/demo/board.html
```

build 自检逐词字节（图 + 音 = 合计）：grandpa 59,177 + 16,343 = 75,520；dad 73,275 + 12,581 = 85,856；orange 117,733 + 21,358 = 139,091；pretzel 96,962 + 23,030 = 119,992；truck 66,536 + 24,284 = 90,820；blocks 46,122 + 17,597 = 63,719；want 51,099 + 13,835 = 64,934；more 40,424 + 17,597 = 58,021；no 51,174 + 16,343 = 67,517；help 73,430 + 13,835 = 87,265；love 69,904 + 30,554 = 100,458；head_press 69,723 + 18,851 = 88,574。

## 决策记录

| 编号 | 决定 | 谁定的 |
| --- | --- | --- |
| D7 | M0 的 6 词占位示例板改存为 `outputs/demo/board-6word-placeholder.html`，`outputs/demo/board.html` 更新为 12 词示例板 | Lead |
| D8 | 示例审核记录写 `data/examples/review.example.yaml`（全部 pass、注明无家长参与）；真实家庭的审核才写 `data/families/<代号>/review.yaml` | Lead |
| D9 | 示例彩排直接用现有 `data/examples/` 的画像与 12 词，不重跑 01/02、不改词 | Lead |
| D10 | M1-8 与「家长审核 pass / 家长一句回复」在示例彩排中记为不适用，不编造家长回复 | Lead |
| D11 | 此次示例彩排产物合并在一个本地 commit 提交，不 push | Lead |
| D12 | 审核表与示例板都以 `assets/examples` 作为 `--assets`：build.mjs 在这一层下找 `icons/` 与 `audio/`，与 `assets/demo` 结构一致，未新增或移动素材 | Executor 5（执行中） |
| D13 | 无头验证脚本 `work/verify-m1.mjs` 沿用 M0 `work/verify-cdp.mjs` 的方式（Chrome headless + CDP、移动模拟、`file://`），一次跑两个视口；脚本和结果只留在 `work/`（已 gitignore，不入库）。起播延迟用页内时间戳测量：document 捕获阶段 `click` 记 t0，对应 `<audio>` 的 `playing` 事件记 t1，t1−t0 即起播延迟 | Executor 5（执行中） |
| D14 | 横屏 844×390 也确认一屏不滚（scrollHeight 390 = innerHeight 390），但按任务书只把竖屏一屏列为硬性要求 | Executor 5（执行中） |
| D15 | 旧板用 `git mv` 改名（保留 git 历史），新 12 词板写到 `outputs/demo/board.html` | Executor 5（执行中） |
| D16 | 日志先写后提交，再把初提 hash 回填进本文件并 `git commit --amend --no-edit`（按 brief 的二选一）。回填改变了文件内容，所以 amend 后的最终 HEAD hash 必然与回填进日志的初提 hash 不同（两者只差本文件这一行，以 `git log -1` 为准） | Executor 5（执行中） |
| D17 | 2026-12-23 用户定：生图只用 `google/gemini-3.1-flash-lite-image`（路由 `image_create/features/gemini/create`，`credentials` `enconvo_ai`，`aspectRatio` `1:1`）；OpenAI 的 `openai/gpt-image-2.6-flare` 路由不再使用 | 用户（Alex） |

## 验证结果

无头 Chrome 验证 `outputs/demo/board.html`（脚本 `work/verify-m1.mjs` → `work/verify-m1.json`、`work/verify-m1-390x844.json`、`work/verify-m1-844x390.json`）：

| 项目 | 390×844（竖屏） | 844×390（横屏） | 判定 |
| --- | --- | --- | --- |
| 卡片数 | 12 张（标签：爷爷、爸爸、橙子、椒盐卷饼、小卡车、积木、我要、还要、不要、帮我、好爱你、头压） | 12 张，同 12 个标签 | ✓ |
| 网格列×行 | 3 列×4 行（gridTemplateColumns 118px×3；gridTemplateRows 196.203px×4；gap 8px，padding 8px 10px） | 4 列×3 行（200px×4；112.938px×3） | ✓ |
| 单卡尺寸 / 短边 | 118×196.2 px / 短边 118 px ≥ 110 px | 200×112.9 px / 短边 112.9 px ≥ 110 px | ✓ |
| 一屏不滚动 | scrollHeight 844 = innerHeight 844；scrollWidth 390 = 390 | scrollHeight 390 = innerHeight 390 | ✓（竖屏为硬性条件） |
| 逐词点击出声 | 12/12：点后 260 ms 该词唯一在播、currentTime 已前进（0.023–0.072 s）、播完自动 paused | 12/12（0.023–0.068 s） | ✓ |
| 同一时刻只有一段在播 | 每次采样在播数都 = 1 | 同 | ✓ |
| 快速连点不叠音 | 5 张不同卡 45 ms 连点 → 只剩 blocks（@0.028 s）；6 张 40 ms 连点 → 只剩 more；同一张 orange 40 ms 连点 5 次 → 只有 orange 一段（@0.006 s） | 同（blocks @0.016；more @0.010；orange @0.017） | ✓ |
| 同卡再点重头播 | orange 0.242 s → 0.012 s，仅 orange 在播 | orange 0.230 s → 0.019 s | ✓ |
| 起播延迟（click → playing） | 4–53.6 ms，均值 29 ms（12 样本） | 2.2–44.2 ms，均值 21.28 ms（12 样本） | ✓ 全部 ≤ 200 ms |
| 控制台报错 | 0 | 0 | ✓ |
| 音频就位 | 12 个 `<audio preload="auto">`，`data:audio/mpeg;base64`，readyState 4 | 同 | ✓ |
| 按下反馈 | 放大过渡中（读到 scale ≈1.035）、4px 实线描边 rgb(255,210,63)、z-index 5；按住时未播，松手后起播 grandpa | 同（1.043） | ✓ |
| 截图 | `work/demo12-390x844.png`（390×844 PNG，392,577 B） | `work/demo12-844x390.png`（844×390 PNG，359,607 B） | — |

起播延迟测量方式（D13）：每词单独点一次（等上一段播完再点下一张）；页内 document 捕获阶段的 `click` 监听记 t0（performance.now()），该词 `<audio>` 的 `playing` 事件记 t1，t1−t0 即起播延迟。它不含 CDP 传输和音频设备输出延迟，衡量的是页面多久让音频开始播。

静态核对：

- 体积：`outputs/demo/board.html` 1,398,537 B（1365.76 KB / 1.33 MB）≤ 5 MB（5,242,880 B）；`outputs/demo/review.html` 1,091,700 B（1066.11 KB / 1.04 MB）；`outputs/demo/board-6word-placeholder.html` 198,599 B。
- 外链：对三个 HTML `grep -E 'https?://'` 均 0 处；无 `url(` / `@import`；DOM 里 `[src]/[href]` 非 `data:` / `#` 的引用 0 个。
- 结构：board.html 有 `<button class="card">` 12、`<audio>` 12、data:image/jpeg 12、data:audio/mpeg 12、占位符残留 0、`fetch(` 0、`type="module"` 0、`window.BOARD` 词数 12 且 ids 与 vocab 同序；页脚「不是医疗器械」11px（bottom 844 = 视口底）。review.html 有 class="item" 12、class="question" 12、data:image/jpeg 12，编号 1–12 与 12 个词面齐全。
- sha256 前 12 位：board.html `21f00e151d54`；review.html `155707bf906d`；board-6word-placeholder.html `f41e873877df`（= M0 旧板）；icon_briefs.example.yaml `29dc56fde043`；review.example.yaml `a06ed3cc752a`。
- 输入核对：vocab 12 词、icon_briefs 12 条四字段非空且 id 同序、icons 12 个 png、audio 12 个 mp3；`--help` 含 `--briefs` 说明。

## 与真实 M1 的差距

- **01/02 未重跑**：画像与 12 词沿用现有示例（D9）；需要一次真实家长访谈（15 分钟、01 的 11 个问题当提纲）重跑 01/02，并拿到家长「对」「这些他会用」的确认。
- **家长审核**：`data/examples/review.example.yaml` 的 pass 是示例彩排占位（无家长参与、D8/D10）；真实 M1-6 要把审核表截成带编号的图（或打印 PDF）发微信，收「几号重画」→ 逐词记 pass/redo → redo 的词回 M1-4 重画复审。
- **家长一句回复（M1-8）**：「这是他会用的」之类的一句尚未发生；审核通过率与各任务实际用时（validation-log.md）也未记。
- **iPhone 真机未验证**：390×844 无头 Chrome 只覆盖布局与播放逻辑；Documents by Readdle 打开、飞行模式断网、静音键与音量、iOS `:active` 按下反馈都未在真机测过。
- **班车抽听 TTS**（M1-5 的 3 条）未做：本机只核了时长（afinfo）与转写文本；音色和听感要人耳确认。
- **图卡画风**：love、more 两张来自 gemini 生图路由（当时 openai 路由 400），画风比其他 10 张更细腻、带手绘渐变，love 画了清楚的卡通笑脸而非 brief 的「模糊脸部」；是否重出等家长审核意见再定。自 2026-12-23 起生图统一走 gemini，OpenAI 路由不再使用（D17）。

## 已知偏差 / 执行说明

- 构建统一用 `--assets assets/examples`（D12）：build 在这一层下找 `icons/` 与 `audio/`，素材目录结构未改。
- 起播延迟是页内 click→playing 的差值（D13），真机会叠加系统音频输出延迟；结论是「页面在 200 ms 内触发播放」。
- 旧板用 `git mv` 改名（D15），历史保留；新板写到 `outputs/demo/board.html`。
- 无 redo 词：示例审核全部 pass，未触发重画；M1-7 实际只做装配与验收。

## 提交记录（本地，不 push）

- 提交 `d55e21e501ec288aea478c60c55f92192fc3466f`（初提 hash，短 `d55e21e`）— `feat(m1): 示例 12 词走通 M1 流水线（icon_briefs、生图、TTS、审核表、12 词示例板）`：src/build.mjs、data/examples/icon_briefs.example.yaml、data/examples/review.example.yaml、assets/examples/icons/（12 张）、assets/examples/audio/（12 段）、outputs/demo/board.html、outputs/demo/review.html、outputs/demo/board-6word-placeholder.html（自 outputs/demo/board.html 改名的记录）、docs/m1-log.md。
- 回填说明：把上述初提 hash 写进本行后再 `git commit --amend --no-edit`，最终 HEAD 是这个初提的修订版，只差本文件这一行（amend 会生成新 hash，无法把最终 hash 写进它自己；以 `git log -1 --format=%H` 为准，`git diff <初提> HEAD` 只有本文件）。
- 提交后 `git status --short` 为空；`work/`、`node_modules/`、`.enconvo/`、`data/families/` 未入库；未 push。
