# 04 沟通板网页规格（v0）

> 这是给沟通板构建 Agent（和之后写前端的人）的规格，不是提示词。

## 目标

一个纯静态、可离线的触屏网页：孩子点一张图卡 → 立即用家长的声音（或 TTS）读出来。

## 页面

- 首页：大按钮的图卡网格，每行 3–4 张，按类别排列（人物 / 食物 / 玩具与活动 / 需求与感受）。
- 每张卡片：图片 + 短标签（可选，家长可关）；目标点击区域至少 120×120 px。
- 点击：播放对应音频，同时给一个明确反馈（卡片放大 / 振动 / 高亮）。
- 顶部可选一行句子条：最近点的 2–3 张卡片按顺序显示（为之后的「组句」留位置，v0 可只显示不做读句）。
- 家长模式入口（隐藏手势）：切换词表、重新上传、导出使用统计。

## 非功能

- 单页 HTML + 本地图片 + 本地音频；无网络也能用。
- 禁止任何第三方追踪、广告、自动上传。
- 适配 9–13 寸平板横屏；支持全屏。
- 所有真实孩子素材只放在本地，`outputs/`、`assets/` 的真实素材不进 git（见 .gitignore）。

## 输入

- `data/vocab.yaml`
- `assets/icons/<id>.png|jpg`
- `assets/audio/<id>.mp3|wav`

## v0 验收

- 一个 12 词以上的词表可以生成一个可打开的页面。
- 点击每个按钮都能在 200ms 内开始发音（本地文件）。
- 断网、刷新、重启后依然可用。

## v0.1 实现约定（2026-12-22）

> 本约定覆盖上文与定稿不一致的地方（真实路径、单文件打包、屏幕与布局、v0 范围、验收），其余不变。

1. 真实家庭的素材与结果只进 `data/families/<代号>/`（已在 .gitignore；代号默认 `family-a`，文件名不出现孩子昵称）：`raw/` 原件、`consent/`、`icons/<id>.jpg|png`、`audio/<id>.m4a|mp3`、`vocab.yaml`、`family_profile.yaml`、`icon_briefs.yaml`、`review.yaml`、`validation-log.md`（验证记录）、`board.html`。`data/family_profile.yaml`、`data/vocab.yaml`、`assets/icons/`、`assets/audio/`、`outputs/board/` 不再放真实素材；虚构 demo 输出 `outputs/demo/board.html`。
2. 单文件自包含：CSS / JS / 图片 / 音频全内联（data URI），数据内联成 `window.BOARD`；不 fetch、不用 ES module、不引 CDN 字体 / 图标。
3. 屏幕与布局：M0 的屏幕是家长手机，手机竖屏优先——M0 六词竖屏 2 列×3 行、横屏 3 列×2 行，M1 十二词竖屏 3 列×4 行、横屏 4 列；点击区单卡短边 ≥150px（12 词 ≥110px），替代上文「9–13 寸平板横屏」与「≥120×120 px」；`100dvh` 满屏网格、`touch-action: manipulation`、禁长按选图。
4. 声音：只用原生 `<audio preload="auto">` 每词一个（data URI，页面加载时就位，不在点击时换 src），不用 Web Audio；点击回调里同步 `play()`（先暂停其他、`currentTime = 0`）并 catch Promise。
5. v0 不做：句子条、家长模式（切换词表、重新上传、导出使用统计）、统计、设置。上文「家长模式入口」一条标为 M3 之后。
6. 不写 manifest：按 `<id>` 约定找 `icons/<id>.*` 与 `audio/<id>.*`。
7. 构建：模板 `src/board-template.html` + `src/build.mjs`（Node，唯一依赖 `yaml`，`sips` 把图压成 800px JPEG）；命令 `node src/build.mjs --vocab <yaml> --assets <目录> --out <html>`，`--review` 生成审核表 `review.html`。
8. 打开方式：iPhone 用免费本地查看器 App（Documents by Readdle）打开；安卓用系统浏览器。
9. 验收分层：上文 12 词验收对应 M1；M0 是 6 词——单文件 ≤5 MB、家长真机点响、6 词图文音对应无错位、连点不叠音、飞行模式可用。
