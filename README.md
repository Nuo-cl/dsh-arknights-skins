<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/wordmark-dark.svg">
    <img src="brand/wordmark-light.svg" alt="ARKNIGHTS · 明日方舟皮肤" width="420">
  </picture>
</p>

<h1 align="center">明日方舟主题皮肤 · DeepSeek Harness</h1>

<div align="center">

[![npm 最新版本](https://img.shields.io/npm/v/dsh-arknights-skins?style=flat-square&label=npm&labelColor=171716&color=A6DB24)](https://www.npmjs.com/package/dsh-arknights-skins?activeTab=versions) [![npm 累计下载量](https://img.shields.io/npm/dt/dsh-arknights-skins?style=flat-square&label=npm%20downloads&labelColor=171716&color=DFDDD8)](https://www.npmjs.com/package/dsh-arknights-skins) [![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/nuo-cl/dsh-arknights-skins) [![代码许可 MIT](https://img.shields.io/badge/license-MIT-DFDDD8?style=flat-square&labelColor=171716)](LICENSE)

</div>

<p align="center">
  当前主题　<b>莱茵生命 · RHINE OS</b><br>
  中文　·　<a href="README.en.md">English</a>　·　<a href="#预览">界面预览</a>　·　<a href="#安装">安装与更新</a>　·　<a href="https://www.npmjs.com/package/dsh-arknights-skins">npm</a>
</p>

这是一套为 **DeepSeek Harness（DSH）桌面端和 Web 端**设计的《明日方舟》阵营主题。RHINE OS 用暖灰纸面、制图网格、墨色块和青柠绿贯穿整个界面，并根据每个页面的用途单独设计布局、控件与动效。

从新建会话到审阅代码，界面会随任务变化。首页的立体 ∞ 在首次发送后落到对话背景里，侧栏用磨砂卡片区分工作区，长对话用档案编号定位消息。工具调用、审批卡片、右侧面板、自动化任务、插件管理和设置页也有各自的排版与状态提示。主题跟随 DSH 的明暗模式，保留原有操作方式，支持减弱动效。

> 非官方、非商业的《明日方舟》同人作品，与鹰角网络和 DeepSeek 无关联。原创代码采用 MIT 许可，字体采用 SIL OFL 1.1。游戏相关名称、标志与同人内容不在 MIT 授权范围内。详见 [NOTICE.md](NOTICE.md)。

## 0.4.1 更新亮点

- **浮窗搜索，按需开启。** 在「设置 → 主题皮肤」打开「浮窗搜索（实验）」，点击侧栏放大镜即可搜索会话、预览历史命中片段，也可以新建会话或添加工作区。宽屏并排显示结果和预览，窄屏可单独展开预览。默认仍用侧栏搜索。
- **Windows 标题栏。** DSH 0.4.0-rc.1 和 rc.2 收起侧栏后，保留图标栏时「应用」「编辑」紧邻侧栏按钮，完全隐藏时给新建会话按钮留位。可在主题设置中切换这两种布局。
- **深色模式与开机动画。** 调整玻璃面板和菜单的边缘，浅底开关的绿色滑块增加 1 像素黑色描边。修正开屏字标第二行的右对齐，感谢 [@ADkun](https://github.com/ADkun) 反馈 [#3](https://github.com/Nuo-cl/dsh-arknights-skins/issues/3)。
- **跟随宿主显示预设。** rc.1 和 rc.2 继续使用「Agent 预设」。在 DSH 0.4.1-alpha.1 中，主题为「会话模式」、高级设置和可展开的错误详情提供对应样式。主题不改变可用模式和默认选择。

感谢 [@ADkun](https://github.com/ADkun) 贡献选择器重构、自检与性能优化（[#1](https://github.com/Nuo-cl/dsh-arknights-skins/pull/1)），感谢 [@ScottishKnives](https://github.com/ScottishKnives) 修正 rc.1 兼容声明并在 macOS 桌面端验证加载（[#2](https://github.com/Nuo-cl/dsh-arknights-skins/pull/2)）。[查看完整更新记录](CHANGELOG.md)

## 后续计划

- **持续适配 DSH。** 跟进新版界面，复查明暗模式、分屏布局和常用交互。
- **细化官方页面。** 继续打磨内置插件页和配置页，重点改善表单层级、状态反馈和窄窗口排版。
- **提升第三方插件兼容性。** 尝试自动识别设置页和插件页中的表单、列表与开关，沿用插件原有功能，按主题风格渲染。自定义界面仍需逐项验证。
- **PRTS 主题。** 长期推进第二套皮肤的设计与开发，目前仍在进行界面研究和原型设计，尚未随本版提供。

## 预览

**[观看 RHINE OS 宣传片](docs/media/rhine-os-720p60.mp4?raw=1)** · 57.5 秒 · 720p60 · 含配乐

视频记录早期版本的界面，工具栏和设置页等细节后续有调整。

**首页** · 方片组成的立体 ∞，跟随鼠标的光源

<p>
  <img src="docs/screenshots/home-light.jpg" alt="首页（浅色）" width="49%">
  <img src="docs/screenshots/home-dark.jpg" alt="首页（深色）" width="49%">
</p>

**对话页** · 档案编号页头、编号消息、重绘的表格和代码块

<p>
  <img src="docs/screenshots/conversation-light.jpg" alt="对话页（浅色）" width="49%">
  <img src="docs/screenshots/conversation-dark.jpg" alt="对话页（深色）" width="49%">
</p>

**浮窗搜索（实验）** · 搜索结果与命中片段

<p>
  <img src="docs/screenshots/search-light.jpg" alt="浮窗搜索（浅色）" width="49%">
  <img src="docs/screenshots/search-dark.jpg" alt="浮窗搜索（深色）" width="49%">
</p>

**插件管理** · 插件目录、详情和组件开关

<p>
  <img src="docs/screenshots/plugins-light.jpg" alt="插件页（浅色）" width="49%">
  <img src="docs/screenshots/plugins-dark.jpg" alt="插件页（深色）" width="49%">
</p>

**设置 → 主题皮肤**

<p>
  <img src="docs/screenshots/settings-light.jpg" alt="设置 · 主题皮肤（浅色）" width="49%">
  <img src="docs/screenshots/settings-dark.jpg" alt="设置 · 主题皮肤（深色）" width="49%">
</p>

左侧为浅色，右侧为深色。首页、浮窗搜索、插件管理和设置展示皮肤 0.4.1 在 DSH 0.4.0-rc.2 Web 端的效果，对话截图沿用早期版本。会话与工作区均使用演示数据。

## 莱茵生命 · RHINE OS

| 使用场景 | 界面设计 |
|---|---|
| 启动与新会话 | 开机动画采用访问授权画面，按 Esc 可跳过。首页的立体 ∞ 由方片组成，光源跟随鼠标移动。 |
| 工作区与会话列表 | 磨砂卡片区分项目，悬停时轻微抬起，墨色选中带和青柠色游标标示当前会话。 |
| 对话与代码 | 档案编号、消息序号、表格与代码块各有排版。背景 ∞ 的缺口在生成回复时加速。 |
| 工具与审批 | 工具调用、审批卡片和右侧面板分层呈现，突出待处理操作。 |
| 插件与配置 | 插件目录保留搜索和分组，详情页分开呈现启用状态与组件的运行结果。设置页使用分区编号、双语小标和方形开关。 |
| 动效与配色 | 会话标题飞入页头，页面切换使用墨色擦除。明暗模式随 DSH 切换，减弱动效后保留静态布局。 |

## 安装

这款皮肤会改变整个 DSH 界面。多款全局主题同时启用时，颜色和布局可能互相覆盖，建议只启用一款。默认开机动画会接管 DSH 加载页，可能与其他开机动画叠加。按 Esc 可跳过本次动画，也可在「设置 → 主题皮肤 → 开机动画」中关闭。

兼容声明为 `^0.3.0-rc.2 || ^0.4.0-alpha.1`。本版优先适配 DSH 0.4.0-rc.1 和 rc.2，在隔离 Web 环境测试，并模拟 Windows 标题栏验证两种收起布局。另对 0.3.0-rc.5 和 0.4.1-alpha.1 做了兼容检查。

桌面应用使用 `desktop` 配置，Web 使用 `web`。只执行对应的一条命令。桌面版请先启动一次完成初始化，再完全退出应用后执行安装命令。

已有同名插件时请先备份并核对安装来源，选择与原来源一致的方式。

### 从 npm 安装或更新

```sh
dsh plugin --profile desktop add dsh-arknights-skins@0.4.1
dsh plugin --profile web add dsh-arknights-skins@0.4.1
```

### 使用本地安装包

下载 [`dsh-arknights-skins-0.4.1.tgz`](https://github.com/Nuo-cl/dsh-arknights-skins/releases/download/v0.4.1/dsh-arknights-skins-0.4.1.tgz)，在下载目录打开终端。源码使用者可先在仓库根目录用 Node.js 20 或更高版本执行 `npm pack`，生成同名安装包。

```sh
dsh plugin --profile desktop add ./dsh-arknights-skins-0.4.1.tgz
dsh plugin --profile web add ./dsh-arknights-skins-0.4.1.tgz
```

### 安装后

重启目标应用，在插件页确认「明日方舟主题皮肤」已启用。通过本地包安装时请保留包文件。

从 npm 安装后，在 DSH 0.4 的「插件 → 我的」中选择主题，查看「版本信息」。窄窗口下该区域会移入单独的标签页。DSH 0.3.0-rc.5 的入口位于「插件 → 已安装」中的主题详情下方。本地目录链接和本地安装包不显示这项 npm 检查。切换安装来源前，请先将链接指向的整个目录另存到独立位置，包管理器替换链接时可能清空原目录。

### 权限与数据

宿主读取插件自带的字体、脚本和样式，向 DSH 页面注入开机动画。客户端访问页面元素，包括会话标题和工作区名称，用于排版和转场。皮肤偏好保存在本地。插件无需 API 密钥，不向外部服务发送会话内容，也不执行终端命令。

「浮窗搜索（实验）」默认关闭。启用后，打开搜索时读取当前 DSH 的会话列表和工作区，输入关键词时向当前连接的 DSH 宿主查询历史。预览显示宿主返回的命中片段，可能包括工具调用等内容。插件不另建索引，不保存搜索词或结果，也不调用模型。

## 设置

在 DSH 的「设置 → 主题皮肤」里可以调整：

| 选项 | 说明 |
|---|---|
| 启用皮肤 | 关闭后立即恢复 DSH 原生外观，不用重启 |
| 背景 ∞ 缺口速度 | 空闲时每圈 16 / 12 / 8 秒；生成回复时固定 4 秒一圈 |
| 开机动画 | 开关开机画面，也可以随时预览 |
| 装饰构件 | 侧栏字标、首页标志和右下角落款 |
| 收起侧栏时保留图标 | Windows 桌面端默认开启，升级后也默认保留。收起侧栏后可用左侧图标新建会话、打开插件或搜索。关闭即恢复完全隐藏 |
| 浮窗搜索（实验） | 打开后，从侧栏放大镜或 DSH 的「搜索会话」快捷键进入。↑ ↓ 选择，Enter 打开，Esc 返回。窄屏可点右侧箭头预览。需要 DSH 0.4 的流式搜索接口，旧版及显示归档的视图沿用侧栏。 |
| 减弱动效 | 默认跟随系统设置。开启后背景静止，转场改为直接切换 |
| 选择器自检 | 列出当前 DSH 版本里找不到的界面元素，见下文 |

Web 端沿用 DSH 自带的图标栏和窄屏抽屉。新会话页的工作树入口需在 DSH 中启用官方实验插件「变更请求与工作树」，并选择可用的 Git 工作区。皮肤只调整入口样式。

开机画面使用固定代号 `OPERATOR`。皮肤、侧栏和动效偏好保存在当前客户端的本地存储，明暗偏好由 DSH 控制。开机和页面中的授权字样是视觉装饰。

## DSH 更新之后

皮肤通过 DSH 内部的样式类名找到各个界面元素。DSH 每次构建都会更换类名里的哈希，因此源码只写样式表文件名和部件名，由运行时解析成当前页面的真实类名。

- **自动适配：** 每次 DSH 加载或替换样式表，都会重新解析当前构建的类名。只更换哈希不需要更新插件；同名的不同样式表发生冲突时，该目标会暂停匹配并在自检中列出。
- **自检：** 「设置 → 主题皮肤 → 选择器自检」会列出仍然找不到的元素、当前构建里缺失的部件和尚未加载的样式模块。自检只反映已访问的界面和当前样式，仍需检查实际布局。
- **反馈：** 遇到这种情况，请提一个 [issue](https://github.com/Nuo-cl/dsh-arknights-skins/issues)，附上 DSH 版本号和自检结果的截图。

### 维护源码（源码仓库）

先运行 `npm run build`，再运行 `npm test`。皮肤源码不写 DSH 的构建哈希：`core/selectors.mjs` 和 `skins/<id>/css` 只写 `rl:package/Sheet.part` 语义目标，运行时由 `core/resolve.js` 从当前 DSH 已加载的样式表读取真实类名，`scripts/build.mjs` 会拒绝硬编码哈希。界面结构变化导致部件缺失时，用「设置 → 主题皮肤 → 选择器自检」或 `__rhineSelfCheck(true)` 查看；离线可运行 `npm run check -- <DSH 包目录>` 查看 pending（安装包没有该模块）、stale（模块存在但部件缺失）或 ambiguous（多个候选类名）的语义目标，再调整。

维护开机动画时，可在装有 Python Playwright 和 Chrome 的环境运行 `python scripts/check-boot.py --channel chrome`。脚本离线测量开屏字标的三行文字，覆盖深浅色和四档像素密度，右边界偏差超过 1 个 CSS 像素时会报错。

## 动效与性能

支持的环境优先使用 OffscreenCanvas 和 Worker 绘制背景和首页标志，也提供主线程回退。在「设置 → 主题皮肤」中可关闭开机画面或开启减弱动效。

## 许可

- **代码：** [MIT](LICENSE)。
- **明日方舟相关内容：** 名称、标志和设定归鹰角网络所有，不在 MIT 许可范围内。
- **字体：** Inter 和 Montserrat 以 SIL OFL 1.1 授权。

完整说明见 [NOTICE.md](NOTICE.md)。

## 插件市场收录

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
