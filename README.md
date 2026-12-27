<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/wordmark-dark.svg">
    <img src="brand/wordmark-light.svg" alt="ARKNIGHTS · 明日方舟皮肤" width="420">
  </picture>
</p>

<p align="center">
  《明日方舟》阵营主题皮肤集，用于 DeepSeek Harness（DSH）的桌面端和 Web 界面。<br>
  目前包含：<b>莱茵生命 · RHINE OS</b>
</p>

<p align="center">
  中文 | <a href="README.en.md">English</a>
</p>

> 非官方、非商业的《明日方舟》同人作品，与鹰角网络和 DeepSeek 无关联。原创代码采用 MIT 许可，字体采用 SIL OFL 1.1，游戏相关名称、标志与同人内容不在 MIT 授权范围内。详见 [NOTICE.md](NOTICE.md)。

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

**插件页**

<p>
  <img src="docs/screenshots/plugins-light.jpg" alt="插件页（浅色）" width="49%">
  <img src="docs/screenshots/plugins-dark.jpg" alt="插件页（深色）" width="49%">
</p>

**设置 → 主题皮肤**

<p>
  <img src="docs/screenshots/settings-light.jpg" alt="设置 · 主题皮肤（浅色）" width="49%">
  <img src="docs/screenshots/settings-dark.jpg" alt="设置 · 主题皮肤（深色）" width="49%">
</p>

左边浅色，右边深色。截图中的会话与工作区使用演示数据。首页和设置页取自 0.3.2，对话页和插件页取自早期版本。

## 莱茵生命 · RHINE OS

以莱茵生命形象片的视觉语言重绘整个界面：暖灰纸面、墨色块、制图网格，用青柠色标出当前项。

- **开机画面：** 接管 DSH 的加载页，播放一段「访问授权」序列，按 Esc 可跳过。插件加载失败时显示 WARNING 页，并列出失败的条目。
- **首页：** 立体 ∞ 标志由一片片方片组成，有一个跟随鼠标的光源和一个固定在上方的光源。发出第一条消息后，它缩小落到对话页背景 ∞ 的位置。
- **对话页：** 背景固定一个 ∞，上面有一道缺口沿着环线流动，生成回复时加速。页头带档案编号，用户消息按顺序编号，代码块、工具调用和审批卡片都按皮肤风格重绘。
- **侧栏：** 磨砂玻璃底。工作区是玻璃卡片，鼠标经过时逐张抬起。当前会话是一条墨色带，旁边有青柠色游标。
- **转场：** 切换会话时标题飞入页头，页面之间用墨色擦除切换。设置面板、侧栏、右侧面板的打开和收起都有动画。
- **浅色和深色：** 跟随 DSH 的主题设置。

## 安装

这款皮肤会改变整个 DSH 界面。多款全局主题同时启用时，颜色和布局可能互相覆盖，建议只启用一款。默认开机动画会接管 DSH 加载页，可能与其他开机动画叠加。按 Esc 可跳过本次动画，也可在「设置 → 主题皮肤 → 开机动画」中关闭。

支持 DSH 0.3 系列（从 0.3.0-rc.2 起）和 0.4 系列（从 0.4.0-alpha.1 起）。界面类名按当前运行的 DSH 构建实时解析，DSH 更换类名哈希时无需更新插件。Web 已在 Windows 上实测 0.4.0-alpha.3，桌面专属功能需单独验证。桌面应用使用 `desktop` 配置，Web 使用 `web`。只执行对应的一条命令。桌面版请先启动一次完成初始化，再完全退出应用后执行安装命令。

已有同名插件时请先备份并核对安装来源，选择与原来源一致的方式。

### 从 npm 安装或更新

```sh
dsh plugin --profile desktop add dsh-arknights-skins@0.4.0
dsh plugin --profile web add dsh-arknights-skins@0.4.0
```

### 使用本地安装包

下载 [`dsh-arknights-skins-0.4.0.tgz`](https://github.com/Nuo-cl/dsh-arknights-skins/releases/download/v0.4.0/dsh-arknights-skins-0.4.0.tgz)，在下载目录打开终端。源码使用者可先在仓库根目录用 Node.js 20 或更高版本执行 `npm pack`，生成同名安装包。

```sh
dsh plugin --profile desktop add ./dsh-arknights-skins-0.4.0.tgz
dsh plugin --profile web add ./dsh-arknights-skins-0.4.0.tgz
```

### 安装后

重启目标应用，在插件页确认「明日方舟主题皮肤」已启用。通过本地包安装时请保留包文件。

### 权限与数据

宿主读取插件自带的字体、脚本和样式，向 DSH 页面注入开机动画。客户端访问页面元素，包括会话标题和工作区名称，用于排版和转场。皮肤偏好保存在本地。插件无需 API 密钥，不向外部服务发送会话内容，也不执行终端命令。

## 设置

在 DSH 的「设置 → 主题皮肤」里可以调整：

| 选项 | 说明 |
|---|---|
| 启用皮肤 | 关闭后立即恢复 DSH 原生外观，不用重启 |
| 背景 ∞ 缺口速度 | 空闲时每圈 16 / 12 / 8 秒；生成回复时固定 4 秒一圈 |
| 开机动画 | 开关开机画面，也可以随时预览 |
| 装饰构件 | 侧栏字标、首页标志和右下角落款 |
| 减弱动效 | 默认跟随系统设置。开启后背景静止，转场改为直接切换 |
| 选择器自检 | 列出当前 DSH 版本里找不到的界面元素，见下文 |

开机画面使用固定代号 `OPERATOR`。皮肤开关和动效偏好保存在当前浏览器的本地存储，明暗偏好由 DSH 控制。开机和页面中的授权字样是视觉装饰。

## DSH 更新之后

皮肤通过 DSH 内部的样式类名找到各个界面元素。DSH 每次构建都会更换类名里的哈希，因此源码只写样式表文件名和部件名，由运行时解析成当前页面的真实类名。

- **自动适配：** 每次 DSH 加载或替换样式表，都会重新解析当前构建的类名。只更换哈希不需要更新插件；同名的不同样式表发生冲突时，该目标会暂停匹配并在自检中列出。
- **自检：** 「设置 → 主题皮肤 → 选择器自检」会列出仍然找不到的元素、当前构建里缺失的部件和尚未加载的样式模块。自检只反映已访问的界面和当前样式，仍需检查实际布局。
- **反馈：** 遇到这种情况，请提一个 [issue](https://github.com/Nuo-cl/dsh-arknights-skins/issues)，附上 DSH 版本号和自检结果的截图。

### 维护源码（源码仓库）

先运行 `npm test` 和 `npm run build`。皮肤源码不写 DSH 的构建哈希：`core/selectors.mjs` 和 `skins/<id>/css` 只写 `rl:Sheet.part` 语义目标，运行时由 `core/resolve.js` 从当前 DSH 已加载的样式表读取真实类名，`scripts/build.mjs` 会拒绝硬编码哈希。界面结构变化导致部件缺失时，用「设置 → 主题皮肤 → 选择器自检」或 `__rhineSelfCheck(true)` 查看；离线可运行 `npm run check -- <DSH 包目录>` 查看 pending（安装包没有该模块）、stale（模块存在但部件缺失）或 ambiguous（多个候选类名）的语义目标，再调整。

## 动效与性能

支持的环境优先使用 OffscreenCanvas 和 Worker 绘制背景和首页标志，也提供主线程回退。在「设置 → 主题皮肤」中可关闭开机画面或开启减弱动效。

## 许可

- **代码：** [MIT](LICENSE)。
- **明日方舟相关内容：** 名称、标志和设定归鹰角网络所有，不在 MIT 许可范围内。
- **字体：** Inter 和 Montserrat 以 SIL OFL 1.1 授权。

完整说明见 [NOTICE.md](NOTICE.md)。

## 插件市场收录

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
