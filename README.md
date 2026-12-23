# 个性化沟通板 Agent（AAC）

- 项目名称：个性化沟通板 Agent（AAC）
- 目录：`~/Documents/project/40-ai/agents-project/personal-aac-agent`
- 创建日期：2026-12-18
- 状态：M0 与 M1 示例彩排已完成；家长配置页（6 词版）已可用，等你用自家的 6 个词自跑
- 灵感来源：[AI 让 4 岁自闭症孩子首次开口，一名工程师爸爸用两小时代码打开儿子声音](https://mp.weixin.qq.com/s/FxnQkQ1n6ms-zPw67714JA)（DeepTech深科技）

## 一句话

给有沟通障碍的孩子做一块「完全属于自己的」AAC 沟通板：用 AI 把孩子认识的人、食物、玩具画成自己的图卡，用家长的声音读出来，家长 10 分钟就能配好。

## 核心洞察

不是孩子不会用 AAC，而是通用 AAC 的抽象符号对孩子没有意义。把符号换成孩子生活里「具体的、认识的」东西（自己的家人、常吃的面包圈、常玩的玩具），配上熟悉的声音和喜欢的动画风格，孩子立刻愿意按。

> 它的核心在于把抽象的东西变成了具体的东西。

## 范围（MVP）

- 输入：家长访谈 / 表单 → 家庭画像（孩子喜欢的人、食物、玩具、活动、风格）；M0 用 6 张实物照片 + 6 句家长录音；M1 起才有家长照片等。
- 生成：M0 用 6 张实物照片 + 6 句家长原声；M1 起做个性化词表（人物 / 食物 / 玩具 / 活动 / 需求与感受）+ 每词一张 AI 图卡 + TTS（或家长录音），不克隆声音。
- 交付：纯静态、可离线打开的触屏沟通板网页（点一下就读出来）。
- 之后再加：教学模式、使用次数统计、如厕提醒、家长手机端远程切换。

## 非目标

- 不是医疗器械，不做诊断或治疗，不替代语言治疗师。
- 不自动采集孩子或家庭的正脸、声音；签同意书前不收集照片、声音；只存本机、不上传。
- 不把孩子的照片、声音或使用数据用于训练，不做云端公开。
- 不卖硬件、先不做订阅计费；先验证有没有孩子真的愿意用。

## 预期交付物

- `docs/`：文章分析、Agent 设计、项目规划、MVP 计划
- `src/prompts/`：三段核心提示词 + 一份沟通板规格
- 虚构家庭样例 demo（`outputs/demo/board.html`）和真实家庭的板 `data/families/<代号>/board.html`（不进 git）
- 一组样例配置与通过家长审核的图卡样例
- 一次 M0 手工最小版验证记录（两次班车制作 + 周末试用）

## 当前状态

- 2026-12-18：建立目录骨架并初始化本地 git 仓库；写好文章分析、Agent 设计、项目规划、MVP 计划和提示词 v0，尚未写代码。
- 2026-12-23：M0 彩排与 M1 示例 12 词彩排完成（只用虚构样例与占位素材）；`outputs/demo/board.html` 为 12 词示例板（1.33 MB）；本地提交 c1072b9（未 push）；真实素材未开始。
- 2026-12-23：新增家长配置页（6 词版）：`npm run parent` 打开本机网页，填 6 个词、传 6 张照片、上传或直接录 6 段原声（每词一段，谁念都行），点「生成沟通板」直接写入 `data/families/family-a/` 并出 `board.html`；本地提交（未 push）。

## 目录说明

| 目录 | 放什么 |
| --- | --- |
| `docs/` | 文章分析、Agent 设计、MVP 计划、技术决策 |
| `src/` | 源代码与提示词（`src/prompts/`） |
| `assets/` | 样例素材、模板 |
| `data/` | 家庭画像、词表样例（真实家庭数据不进 git） |
| `logs/` | 运行日志 |
| `outputs/` | 生成的 demo（`outputs/demo/`） |
| `work/` | 中间文件和临时产物 |

## 运行或使用方法

- 构建：`node src/build.mjs --vocab <vocab.yaml> --assets <素材目录> --out <输出.html>`
- 家长配置页（6 词版）：`npm run parent` → 浏览器自动打开 `http://127.0.0.1:4321/`（只在本机，文件存 `data/families/family-a/`）；在终端按 `Ctrl+C` 停止。
- 素材：真实家庭素材只放 `data/families/<代号>/`，整个目录不进 git；虚构样例在 `data/examples/`。
- 手机上打开：把生成的单文件 HTML 发到手机，iPhone 用 Documents by Readdle 打开，安卓用系统浏览器打开。

## 相关记录

- 原文出处：https://extelligence.substack.com/p/i-accidentally-started-a-small-business
- 文章分析：`docs/00-article-analysis.md`
- 项目规划：`docs/project-plan.md`
- MVP 计划：`docs/mvp-plan.md`
- 开发计划与任务清单：`docs/development-plan.md`
- 自跑手册：`docs/runbook.md`
- M1 操作手册：`docs/m1-pipeline-guide.md`
- 家庭起步模板：`templates/family-a/`
