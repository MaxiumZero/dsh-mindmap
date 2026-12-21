# dsh-mindmap

> **全程 vibe coding。**

给 DeepSeekRuntime（DSH）会话加一张可编辑、可保存的思维导图。

主线节点来自真实会话日志的快照，虚拟分支直接调用 DSH 的模型接口；导图可以由模型读取，也可以带素材、导入历史和节点内提问。

> 这是一个第三方插件，不是 DeepSeek 官方项目。界面视觉语言和部分交互参考了 [dsh-thoughtdag / ThoughtDAG](https://github.com/chenxiachan/thoughtdag)，完整出处见 [参考与出处 / Credits](#credits) 和 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

![dsh-mindmap 总览](docs/screenshots/overview.png)

<p align="center">
  <img src="docs/screenshots/node-inspector.png" alt="节点详情" width="49%">
  <img src="docs/screenshots/inline-ask.png" alt="节点内提问" width="49%">
</p>

## 功能

- **导图库与画布**：左侧栏「思维导图」面板里有可嵌套的文件夹、导图列表和无限画布；会话页顶部还有「对话 / 轨迹 / 思维导图」页签，右侧栏也保留了思维导图页签（支持全屏）。
- **主线**：把一张真实 DSH 会话绑定为主线，已有消息回填为只读节点，之后的新消息自动追加；DSH 压缩不会丢掉原文，被压缩的原文快照会标「已压缩」。
- **虚拟分支**：在节点后面直接调用 `ctx.llm.stream()` 继续提问，不新建 DSH 会话、不带工具；链边只能追加，补边只挂在提问上。
- **导入历史和素材**：可以引入其他会话的历史节点，也可以加笔记、文本文件和图片素材（图片作为 data URL 存在插件记录里，仅用于显示）。
- **节点内提问**：点节点后在节点内部提问；换行时输入框不设高度上限地向下长；草稿按节点保存，离开后带「未发送」标记，回来后恢复。
- **节点与关系**：从上到下布局；可拖节点、拖右下角手柄改大小；节点四周都有连接点（落在面向对方的一侧；同一侧有多条线时沿那条边排开、一条线一个点，并按对方节点的位置排序尽量不交叉；上方 n 个节点都连到它时，这 n 个点全在它上边横向排开）；节点顶部有一个空心目标点、底部有一个源点用来新建连线，已有线在端点各有可拖圆点。拖目标连接点到别的节点=「拼接在谁后面」，拖源连接点到别的节点=把本节点加为对方上下文，拖源连接点到空白画布=开虚拟分支；素材（文档/图片等）之间也能这样互连。连线用贝塞尔曲线：控制点主要沿两个连接点的连线方向、只留很小的法向分量；近似对齐的上下或左右连接点是平滑的近似直线，有错位时也是平滑斜线、不会在端点附近拐折，只有相邻边拐角才用较大的弯。选中连线后点中点的「断开」按钮可拆线（上下文直接移除，虚拟分支实线会拆成新分支）；被节点挡住的线会透过节点显示一条很淡的提示线；单击或拖动节点都会从源头到该节点强调这条线并亮出箭头。
- **画布交互**：焦点高亮（祖先链、下游、上下文）、主线定位条、缩略图（悬停放大、拖动定位、滚轮缩放）、缩放控件、节点详情框（自动找空位、可拖动、可折叠详细信息、可图钉钉在画布上）、模型下拉（按 provider 分组，当前项带勾）。
- **模型读取**：`mindmap_outline` / `mindmap_node` 两个只读工具，让模型查询当前会话（或指定 `mapId`）的线程、节点原文、上下文、token 等。
- **性能**：地图轮询按版本跳过未变数据；大图做视口裁剪、低缩放 LOD、焦点和缩略图缓存；Host 的 session→map 查询走索引。具体数据见 [docs/DETAIL.md 的性能一节](docs/DETAIL.md#performance)。

更详细的用法、数据结构、API 和限制见 [docs/DETAIL.md](docs/DETAIL.md)。

## 安装

需要 DSH Web，或一个支持插件管理的 DSH profile。该项目在 `@deepseek-ai/dsh` `0.2.2-rc.5` 上开发和验证；其他版本请先在小 profile 里试装，DSH 的插件接口和界面插槽可能会随版本变化。

不用手工 clone，直接把本仓库地址交给 DSH 就行：

1. **插件页（推荐）**：打开 DSH Web 的「插件」页 →「添加插件」→ 填本仓库地址 `github:MaxiumZero/dsh-mindmap`（或 `https://github.com/MaxiumZero/dsh-mindmap.git`）；安装后启用该插件。
2. **命令行**（需要可用的 pnpm 和 DSH CLI）：

   ```bash
   dsh plugin --profile <profile> add github:MaxiumZero/dsh-mindmap
   ```

   也可以用本地目录（先 `git clone` 或下载 ZIP）：`dsh plugin --profile <profile> add /absolute/path/to/dsh-mindmap`。

3. **开发时手动链接**（插件页/CLI 不可用时的调试办法）：把本目录设为某个 profile 的 `node_modules/dsh-mindmap` 链接，并在该 profile 的 `package.json` 的 `dsh.profile.bundles` 里加入 `dsh-mindmap`。profile 清单要存成 UTF-8 无 BOM。

安装后重启该 profile 的 Web 实例或刷新页面。左侧栏会出现「思维导图」面板入口，「新会话」旁会出现「新导图」按钮，右侧栏引导页会出现「思维导图」卡片。

## 快速使用

1. 打开左侧「思维导图」面板，新建导图；点工具栏的 **选择主线会话**，选一张当前会话绑定为主线，或者直接新建一张空白图。
2. 选中节点，在节点内提问框里输入问题，`Ctrl/⌘ + Enter` 发送；也可以从工具栏新建虚拟分支，或把节点源连接点拖到空白画布上开分支。
3. 点 **引入会话历史** 可以把其他会话的消息带进图里；点 **添加素材** 可以放笔记、文本和图片。
4. 选中节点后的详情框可以拖到顺手的位置；标题栏的图钉会把它钉在画布上。选中节点时，左侧主线定位条可以快速定位主线节点。
5. 模型可以通过 `mindmap_outline` / `mindmap_node` 读取导图。

## 数据与隐私

- 导图库、节点原文快照、线程、上下文连线、素材和图片 data URL 存在 DSH 插件自己的 storage 域 `mindmap` 里，不写入会话事件。
- 节点草稿存在浏览器 `localStorage` 中，按 `mapId` 和节点 id 区分。
- 虚拟分支和主线提问会把相关节点文本作为上下文发给 **你在 DSH 中选择的模型**；走的是 DSH 的 `ctx.llm.stream()` / 主会话队列，本插件没有自己的远端服务器。
- 截图或分享前，先检查要暴露的导图、会话标题和模型配置；不要把真实的 profile、会话日志、模型凭据或 DSH 的 `.credentials.yaml` 提交到公开仓库。

## 性能

大图使用视口裁剪、低缩放 LOD、连线/焦点/缩略图缓存；小图（少于 120 个节点）不做裁剪和 LOD，窄侧栏里仍保留文字和连接点。地图轮询带 `rev` 参数，服务器在未变化时只返回一个很小的 `{unchanged:true}`，客户端不重渲染。Host 的 session→map 查询走索引，避免很多会话时每次事件都遍历地图。

本地无头 Edge 压测（600 节点 + 153 张导图）：首屏实际挂载节点 600 → 160、DOM 14,748 → 4,868、打开到首屏约 2.6s → 1.9s；待机 7 秒的 TaskDuration 6.8s → 0.86s；600 节点图平移平均帧 92ms → 17ms，缩放 P95 600ms → 16.7ms。测试方法、阈值和完整数据在 [docs/DETAIL.md](docs/DETAIL.md#performance)。

## 兼容性与已知限制

- 已验证：DSH Web（`@deepseek-ai/dsh` `0.2.2-rc.5`）。插件用了 DSH 的 client module loader、slot、`storageDomain`、`sessionQuery` 等服务；DSH 升级后请先用小 profile 试装。
- 主线是只读快照；修改主线绑定前要先删掉导入的历史和虚拟分支（API 会拒绝，界面也有提示）。
- 图片素材只用于显示，虚拟分支上下文只携带文本占位；文本文件上限约 200,000 字符，图片约 1.6 MiB。
- 节点尺寸限制 320×120 到 2400×2000；大图缩得很小时会进入 LOD，只画卡片，放大恢复文字、顶栏和连接点。
- 当前版本号是 `0.1.0`，这是早期实现；接口和交互还会继续调整。

## 项目结构

```text
dsh-mindmap/
├─ lib/
│  ├─ index.js            # Host 半：storage、主线同步、虚拟分支、导入、素材、模型工具、HTTP 桥
│  └─ client.js           # Client 半：面板、画布、节点、详情框、提问、缩略图、样式
├─ docs/
│  ├─ DETAIL.md           # 用法、数据结构、接口、性能、限制
│  └─ screenshots/        # README 截图
├─ locale/                # DSH 面板/页签文案（en / zh）
├─ cordis.patch.yml       # DSH 插件挂载声明
├─ icon.svg
├─ package.json
├─ README.md
└─ THIRD-PARTY-NOTICES.md
```

## 开发与验证

本插件不需要构建步骤：改完 `lib/index.js` 或 `lib/client.js` 后重启 DSH Web（或用 DSH 的 HMR/reload），再刷新前端即可。提交前至少跑：

```bash
npm run check
```

`npm run check` 只做两个 JS 文件的语法检查。交互和真实模型提问是用本地 DSH profile + 无头 Edge/CDP 脚本验证的；这些脚本依赖本地的测试 profile 和模型凭据，不在本仓库里。

<a id="credits"></a>

## 参考与出处 / Credits

这个项目的功能、视觉和交互主要参考了下面这些项目。更详细的来源说明在 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

- **[dsh-thoughtdag / ThoughtDAG](https://github.com/chenxiachan/thoughtdag)**（[npm](https://www.npmjs.com/package/dsh-thoughtdag)，v0.5.30）— **MIT License，Copyright (c) 2026 Xia Chen**。
  本插件的主题 token、节点/面板/缩略图/控件的 CSS、选色、缩略图颜色映射、节点焦点强调、模型下拉、节点类型图标和主线定位条样式，参考并移植自它的实现；`lib/client.js` 中的相关样式和注释也标了出处。
- **[DeepSeekRuntime（DSH）](https://github.com/deepseek-ai/deepseek-harness)** — **MIT License，Copyright (c) 2026 DeepSeek**。
  本插件使用 DSH 的插件、客户端插槽、storage、会话和模型服务；不包含 DSH 自身源码，也不代表 DeepSeek 官方立场。
- **[React Flow（xyflow）](https://github.com/xyflow/xyflow)**（[reactflow.dev](https://reactflow.dev)）— **MIT License，Copyright (c) 2019-2025 webkid GmbH**。
  MiniMap 和 Controls 的布局/交互参考了 React Flow 的思路（经由 ThoughtDAG 的实现间接参考）；本插件没有引入 React Flow 的包、运行时或源码。
- **字体** — 样式里引用了 `Inter Variable`、`JetBrains Mono Variable`、`PingFang SC` 等字体族名，但没有打包字体文件；Inter 和 JetBrains Mono 由各自的作者按 SIL Open Font License 1.1 发布。

README 中的界面截图来自本地演示数据，没有使用第三方的截图或图片素材。如果发现遗漏的出处，欢迎开 issue 补充。

## English summary

**dsh-mindmap** is an unofficial plugin for DeepSeekRuntime (DSH) that turns a conversation into an editable, persistent mind map. It snapshots the real mainline session, adds virtual branches through `ctx.llm.stream()` without tools, imports other sessions, supports notes/files/images, per-node drafting and in-node ask boxes, and exposes `mindmap_outline` / `mindmap_node` read tools. The visual language, theme tokens, node/minimap/control CSS and several interaction patterns are adapted from **ThoughtDAG** (MIT, Copyright (c) 2026 Xia Chen). Full credits and attributions are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); implementation details are in [docs/DETAIL.md](docs/DETAIL.md).
