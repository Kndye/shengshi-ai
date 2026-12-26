# 省实 AI 教学实验室

面向高中生的 AI 教学网站。基于 Windows 便携版 v1.86.43 开发，包含 4 个课程系列、72 个课程单元、48 个体验入口、数据集和训练工作坊。

## 两条教学原则

1. **让学生沉浸在问题里。** 页面要容易上手，操作要有清楚的反馈。让学生动手探索，别用成排的功能卡片和模板化讲解代替体验。
2. **尊重高中生的判断力。** 降低操作门槛，不降低思考要求。该讲的原理要讲清楚，给学生留下自己判断、验证和解释的空间。

[用注意力课看这两条原则](docs/项目需求.md#两条教学原则)

## 参与项目

**[可独立开始的任务](https://github.com/xnftrone/shengshi-ai/issues?q=is%3Aissue%20is%3Aopen%20label%3A%E5%8F%AF%E7%8B%AC%E7%AB%8B%E5%BC%80%E5%A7%8B) · [按方向找任务](docs/任务看板.md) · [项目需求](docs/项目需求.md) · [提交改动](CONTRIBUTING.md)**

打开 Issue，先看有没有人留言认领，再说明你准备做什么。可自选实现、提新课题或建议调整范围。任务看目标和实际结果，不统一指定模型、框架、课表或人员。

**[下载原版便携包 · Windows x64（1.97 GiB）](https://github.com/xnftrone/shengshi-ai/releases/download/portable-v1.86.43/shengshi-ai-portable-v1.86.43-windows-x64.zip)** · [版本说明与校验值](https://github.com/xnftrone/shengshi-ai/releases/tag/portable-v1.86.43)

只想运行原版？解压后打开 `知觉AI便携版\启动网站.cmd`。参与当前版本开发请先克隆仓库，再按[本地开发](#本地开发)导入资源；只做静态预览无需下载原包。

## 从哪里开始

- **模型选型**：[文本 #39](https://github.com/xnftrone/shengshi-ai/issues/39) · [图像理解 #40](https://github.com/xnftrone/shengshi-ai/issues/40) · [文生图 #41](https://github.com/xnftrone/shengshi-ai/issues/41)。原版配置只用于对照，选型看真实课程效果。
- **网站**：[首页与体验 #42](https://github.com/xnftrone/shengshi-ai/issues/42) · [找课 #1](https://github.com/xnftrone/shengshi-ai/issues/1) · [章节定位 #2](https://github.com/xnftrone/shengshi-ai/issues/2)。
- **课程**：[课程体系 #7](https://github.com/xnftrone/shengshi-ai/issues/7) · [Transformer #24](https://github.com/xnftrone/shengshi-ai/issues/24) · [扩散模型 #29](https://github.com/xnftrone/shengshi-ai/issues/29) · [更多课题](https://github.com/xnftrone/shengshi-ai/issues?q=is%3Aissue%20is%3Aopen%20label%3A%E8%AF%BE%E7%A8%8B)。
- **集成与交付**：[模型接入](https://github.com/xnftrone/shengshi-ai/issues?q=is%3Aissue%20is%3Aopen%20label%3A%E6%A8%A1%E5%9E%8B%E6%8E%A5%E5%85%A5) · [构建与复测](https://github.com/xnftrone/shengshi-ai/issues?q=is%3Aissue%20is%3Aopen%20label%3A%E4%BA%A4%E4%BB%98)。

## 本地开发

准备贡献代码的同学请先 [Fork](https://github.com/xnftrone/shengshi-ai/fork)，克隆时替换成自己的仓库地址。只想试跑，直接执行：

```powershell
git clone https://github.com/xnftrone/shengshi-ai.git
cd shengshi-ai
```

### 只看页面、改样式或讲义

安装 Python 3.10+ 后，在仓库根目录运行：

```powershell
python scripts/preview.py
```

打开 [静态预览](http://127.0.0.1:8010/)。不需要模型、原包或 pip 安装。可浏览页面和部分纯浏览器实验。**这是静态模式**：顶部显示服务未连接；推理、保存、训练不可用，原包中的样图、公式排版和课内 Python 依赖也未提供。完整验证请用下方环境。

### 在 Mac 上运行本地模型与工作坊

在 Apple Silicon Mac 上用 CPython 3.13 和 [本机依赖清单](requirements-local.txt)，可直接启动网站、RapidOCR 和工作坊的文本训练。另备本机 GGUF 可验证真实聊天。仓库和源码补丁都适用，详见[从空目录试跑与离线安装](docs/local-install.md)。

### 需要推理、样图、课内 Python 或训练（Windows x64）

先把 [Windows x64 原版 ZIP（1.97 GiB）](https://github.com/xnftrone/shengshi-ai/releases/download/portable-v1.86.43/shengshi-ai-portable-v1.86.43-windows-x64.zip) 下载到仓库以外，另留约 4 GB 给开发资源。已经导入过 v1.86.43 的同学无需重下。若从 [Release 页面](https://github.com/xnftrone/shengshi-ai/releases/tag/portable-v1.86.43) 进入，请选 `shengshi-ai-portable-v1.86.43-windows-x64.zip`，不要选 GitHub 自动生成的 Source code。

**已装 Python 3.10+**：在仓库根目录运行以下命令，直接读 ZIP，无需解压。下面假设文件在默认下载目录，保存在其他地方时请替换路径。

```powershell
.\setup.cmd "$env:USERPROFILE\Downloads\shengshi-ai-portable-v1.86.43-windows-x64.zip"
```

**没有系统 Python**：先把 ZIP 解压到仓库外。假设解压到 `D:\portable`，用下面的命令从包含 `manifest.json` 的目录导入：

```powershell
.\setup.cmd "D:\portable\知觉AI便携版"
```

<details>
<summary>可选：下载后校验 ZIP 的 SHA-256</summary>

```powershell
Get-FileHash "$env:USERPROFILE\Downloads\shengshi-ai-portable-v1.86.43-windows-x64.zip" -Algorithm SHA256
```

应为 `b4af08b5529967674420ea4f36d772043a1ba5bcb8e2c65a8b183f4641fe6048`（大小写不影响比对）。原版文件名 `省实AI便携版-Windows64.zip` 与 Release 附件内容相同。

</details>

看到 `OK` 后运行 `.\dev.cmd`，访问 [开发版](http://127.0.0.1:8001/) 和 [健康检查](http://127.0.0.1:8001/api/health)。端口冲突用 `.\dev.cmd --port 8011`；Ctrl+C 停止。开发数据写入 `.local/data/`，不覆盖原版。

两种导入都按 v1.86.43 原清单校验 19,547 个资源文件，只读模型、运行库、素材与浏览器依赖，不导入原应用源码或个人数据。重复运行会跳过一致文件，遇到差异会停止。请先备份并移走冲突文件，不要手动伪造成功标记。清单只约束**原版导入**，不是对后续模型的限制。

## 离线试运行包

**制作端**需要 Git 和 Python 3.10+。从干净检出运行以下命令。只向获授权的同学交接源码补丁 ZIP、提交号和 ZIP 的 SHA-256，Windows 试用端可另行下载上方原版资源。macOS 试用端可按[本机试跑说明](docs/local-install.md)自行准备 Python 依赖和模型。

```powershell
python -B .\scripts\package_trial.py ".\dist\省实 AI 试运行.zip"
```

在 macOS 上用 `python3 -B scripts/package_trial.py "dist/省实 AI 试运行.zip"`。

打包从 `HEAD` 读取允许的应用、课程、预览、启动和校验文件及第三方说明。输出文件须尚不存在。相同提交在同一环境下换文件名重复构建，ZIP 的 SHA-256 应一致。`trial-manifest.json` 记录提交号、相对路径、文件哈希及需另行提供的资源。用 `python -B tests/test_package_trial.py` 可在临时 Git 仓库中用合成资源验证构建、安装和失败清理。

**Windows 试用端**无需 Git。先核对 `Get-FileHash "D:\交接\省实 AI 试运行.zip" -Algorithm SHA256` 与交接值一致，再将补丁解压到新目录。只需静态预览时可用系统 Python 运行解压目录中的 `scripts\preview.py`。

```powershell
$patch = "D:\省实 源码补丁"
$trial = "D:\省实 试运行"
Expand-Archive -LiteralPath "D:\交接\省实 AI 试运行.zip" -DestinationPath $patch -ErrorAction Stop

# 已装 Python 3.10+ 可直接读原 ZIP。否则改用上一节的原版解压目录。
$original = "$env:USERPROFILE\Downloads\shengshi-ai-portable-v1.86.43-windows-x64.zip"
& "$patch\setup.cmd" $original $trial
if ($LASTEXITCODE -ne 0) { throw "试装失败，请先检查上方提示" }
& "$trial\runtime\python.exe" -X utf8 -B "$trial\tests\smoke.py"
if ($LASTEXITCODE -ne 0) { throw "冒烟检查失败，请保留输出排查" }
& "$trial\dev.cmd"
```

- 原包、补丁、试运行目录需分开。试运行目录应为空或尚不存在。安装先核对补丁文件和原清单指纹，再逐个校验并导入 `runtime/`、`assets/`、`checkpoints/`、`static/courses/`、`static/samples/`、`static/vendor/`。缺件或校验失败时按提示检查对应文件，换回完整的 v1.86.43 原包或补丁后重试。
- 补丁不含模型、Git 历史、学生作品或本机服务配置。新模型、独立生图引擎和本机凭据需另外准备，放在打包目录之外。安装成功才生成 `.local/resources.ok`，试用数据只写入试运行目录的 `.local/data/`。
- 复核首页、健康检查和手写数字示例（首选 7）。进入“神经网络与生成”第 16 课，按顺序运行三格 Python，核对实际输出。Ctrl+C 停止。换空目录即可复测，原版保持不变。

## 代码在哪

| 内容 | 入口 |
|---|---|
| 首页与导航 | [index.html](static/index.html)、[app.js](static/app.js)、[sidebar.js](static/sidebar.js)、[style.css](static/style.css) |
| 课程 | [courses.js](static/courses.js)、`static/course-lesson-*`、`static/ml-*`、`static/nn-*`、`static/rl-*` |
| 注意力与 Transformer | [讲义](static/nn-attention-content.js)、[计算](static/nn-attention-core.js)、[可视化](static/nn-attention-visual.js)、[交互](static/nn-attention.js) |
| 推理与模型 | [任务清单](app/catalog.py)、[文本模型](app/llm.py)、[文本及 OCR](app/labs.py)、[视觉](app/inference.py)、[API](app/main.py) |
| 数据和训练 | [数据集](app/dataset_library.py)、[工作坊](app/workshop.py)、[表格](app/tabular.py) |

[原版源码标签](https://github.com/xnftrone/shengshi-ai/tree/portable-v1.86.43) · [原版实测与局限](docs/实测报告.md) · [第三方说明](THIRD_PARTY.md)。Git 克隆仅包含源码和项目文档，原版模型、运行库和配套素材通过 Release 附件单独分发。
