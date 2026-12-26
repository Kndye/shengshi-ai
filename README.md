# 省实 AI 教学实验室

面向高中生的本地 AI 教学网站。用一个能亲手操作、核对和解释的实验，讲清一个 AI 概念。此仓库基于 Windows 便携版 **v1.86.43**。目前保留原版 48 个体验入口、4 个系列共 72 个课程单元、数据集和训练工作坊。新版 24 节精品课和独立文生图组件仍在规划中。

## 本周做什么

先看 [7 天任务看板](docs/任务看板.md)，再到 [GitHub 里程碑](https://github.com/xnftrone/shengshi-ai/milestone/1) 点开一单认领。24 节课优先复用原实验，开发重点是课程导航、可核算的 Transformer 演示、按课程调用模型和真实生图。D5 接齐功能，D6 全量复测，D7 打包后统一展示。这里是计划，不是已交付清单。

**第一天先打通** [课程入口 #1](https://github.com/xnftrone/shengshi-ai/issues/1)、[章节定位 #2](https://github.com/xnftrone/shengshi-ai/issues/2)、[真实出图 #5](https://github.com/xnftrone/shengshi-ai/issues/5)。其余任务按前置关系推进。原版问题见[实测报告](docs/实测报告.md)，提交方式见[协作约定](CONTRIBUTING.md)。

## 从零开始（Windows x64）

你需要 Git 和项目负责人提供的原版 `省实AI便携版-Windows64.zip`。源码与模型分开发放：先将原版完整解压到仓库以外，找到同时包含 `manifest.json` 和 `runtime\python.exe` 的“知觉AI便携版”目录。除解压空间外，为开发副本另留约 4 GB。已配齐的电脑不用重复导入。

[项目仓库](https://github.com/xnftrone/shengshi-ai)公开期间可以直接克隆。准备贡献代码但没有写入权限？先 Fork，克隆时把下方的 `xnftrone` 替换为自己的 GitHub 用户名。在 PowerShell 执行（已有工作区从第三行开始）：

```powershell
git clone https://github.com/xnftrone/shengshi-ai.git
cd shengshi-ai
.\setup.cmd "D:\省实AI\省实AI便携版-Windows64\知觉AI便携版"
.\dev.cmd
```

- 如果使用离线协作包，把第一行改为 `git clone --origin snapshot --branch main .\shengshi-ai.bundle shengshi-ai`，后续同步见 [协作约定](CONTRIBUTING.md)。
- 路径按实际情况替换；不是 ZIP 路径，也不是其上一级目录。原始包应来自项目组，脚本会使用其中的 Python。首次要逐个校验 19,547 个资源文件，可能需要数分钟，请等到出现 OK。已存在且一致的文件会跳过；遇到差异停止，不覆盖改动。
- 访问 [开发版](http://127.0.0.1:8001/)；[健康检查](http://127.0.0.1:8001/api/health) 应显示正常。开发过程中保留终端，Ctrl+C 结束。端口冲突可用 `.\dev.cmd --port 8011`。修改后端后重启服务，修改静态资源后刷新浏览器。
- 开发用 `dev.cmd`：数据单独保存在 `.local/data/`；原版 `启动网站.cmd` 默认使用 8000，数据规则不同。不要把开发版覆盖回便携版。127.0.0.1 仅限当前电脑。
- 无须管理员、CUDA、额外 Python 或 npm 安装；`requirements.txt` 是原版依赖记录，不建议直接装进全局 Python。默认导入只取固定清单内的模型、运行库、课程素材和浏览器依赖，不复制旧项目、学生数据或应用源码。
- 资源失败：确认拿到 **v1.86.43 原包**（清单指纹见 `scripts/bootstrap.py`），目录路径尽量短。如校验报差异，先移走报错的本地文件再重试。初次可直接从源码做下面的静态检查。

## 提交前验证

```powershell
# 无模型也可运行，需系统 Python 3.10+ 和 Node.js（仅检查，不用于部署）
python tests/check_source.py
node tests/check_js.cjs

# 完整导入后：4 项检查，在临时目录训练一个小文本分类器，不写真实作品
.\runtime\python.exe -X utf8 -B tests\smoke.py

# 可选：先启动开发版，在空闲时另开终端执行，会占用 CPU 并模拟一次并发
.\runtime\python.exe -X utf8 -B scripts\benchmark.py --port 8001 --output .local\results.json
```

最后一条命令只请求本机，默认同一道注意力题问四次。本轮观察结果见 [接口实测记录](docs/evidence/http.json)。模型输出有随机性，任务冲突用例的 HTTP 429 是问题记录，不是接受标准。

## 快速定位

| 负责内容 | 先读这里 |
|---|---|
| 导航、首页和样式 | `static/index.html`、`static/app.js`、`static/sidebar.js`、`static/style.css` |
| 入门课、机器学习、神经网络、强化学习 | `static/courses.js`、`static/course-lesson-*.js`、`static/ml-*`、`static/nn-*`、`static/rl-*` |
| 示范课 | `static/nn-attention-content.js` 讲义、`-core.js` 计算、`-visual.js` 图示、`nn-attention.js` 页面 |
| 模型与调度 | `app/main.py`、`app/catalog.py`、`app/llm.py`、`app/labs.py`、`app/inference.py` |
| 数据与训练 | `app/workshop.py`、`app/workshop_learning.py`、`app/dataset_library.py`、`app/tabular.py` |
| 课程代码运行 | `static/course-python.js`、`static/course-python-worker.js`，浏览器依赖通过 setup 导入 |
| 原版记录 | [使用说明](使用说明.md)、[历史验收](验收记录.md)、[第三方说明](THIRD_PARTY.md) |

## 基线与边界

- `portable-v1.86.43` 标签保存从便携版提取的 479 个源码与文档文件，不是完整分发安装包。新开发只在分支上进行。此前独立设计稿不是已实现功能。
- 仓库公开可见不代表项目素材和模型获得了再分发许可。原有视觉权重的来源和许可待核对。代码可在团队内部按授权提供，运行库、模型、原始图片、录音、学生工作或密钥不要推到远端。
- 这里只整理开发与验证流程，不表示共享服务器、账号系统、模型升级或校内压测已完成。
