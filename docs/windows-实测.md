# Windows 实测记录（2026-12-26）

对象：`codex/classroom-optimizations` @ `7747e2a`（基于上游 main `dbd30a6`，含 #44 #45 #47 #48 #49 #50 #51 #52 #55 #57 的功能）。
环境：Windows 11 家庭中文版 x64 · i9-14900HX（24 核 32 线程）· 31.7 GB 内存 · Chrome 159.0.8154.113 · Node v24.22.1 · 便携 runtime 的 Python 3.10.11（嵌入式，`._pth`） · 本机 v1.86.43 资源（runtime/ checkpoints/ static/courses 等）。

## 怎么跑

1. 开发服务器（独立数据目录）：`ZHIJUE_DATA_DIR=work\data-win`，`runtime\python.exe -B launch.py --port 8020 --no-browser` → `/api/health` 48/48 就绪。
2. 浏览器测试：`npm install --prefix .local playwright`（用系统 Chrome，不下载浏览器），再 `NODE_PATH=.local/node_modules node tests\xxx.cjs 8020`。
3. Python 测试：`runtime\python.exe -X utf8 -B tests\xxx.py`。
4. `static/courses` 在 git worktree 里若是目录联接（junction），Starlette StaticFiles 不跟随，`/static/courses/...` 会 404 → smoke 的 test_home 失败。把 `static/courses` 换成实体目录（从原包/主仓库拷贝）后正常。**这是 worktree 的问题，不是站点的问题。**

## 结果

| 测试 | 结果 |
|---|---|
| `attention_check.cjs`（纯 node） | OK：6.6 / 5.6 / (0.9,0.8) / 历史回答 |
| `check_js.cjs` | OK：323 个 JS |
| `check_source.py` | OK：550 tracked files / 434 静态引用 |
| Playwright（Chrome）：`attention_draft.cjs` | OK：1366×768 与 767×886 的 opt-in、恢复、TXT、Notebook、清除；存储不可用时可作答下载 |
| `busy_retry.cjs` | OK：手动重试图片、重发聊天、改输入和参数错误 |
| `course_assets.cjs` | OK：1366/767 下 60 节课懒加载、导航、重试、复用 |
| `course_entry.cjs` | OK：1366/767 下四系列 72 入口、推荐课、侧栏、深链、历史、离开保护、冲浪 |
| `course_text.cjs` | OK：模型标注、格式核对、失败修改、TXT 导出 |
| `experience_feedback.cjs` | OK：1366 缺模型 / 767 权限拒绝 / 390 离线 下上课入口、键盘开始、暂停、结果、重玩 |
| `prompt_lab.cjs` | OK：1366/390 模拟传输的重试、独立结果与下载（未跑 `--live`） |
| `studio_catalog.cjs` | OK：1366/390 总览、换词、搜索、历史、导出、重试、22 节已挂载实验 |
| `studio_data.cjs` / `studio_math.cjs` / `studio_media.cjs` | OK：数据/11 节数值课/媒体实验，1366×768 与 390×844 |
| `test_busy_retry.py` | OK |
| `test_course_ocr.py` | OK |
| `test_course_text.py` | OK |
| `test_classroom_comparison.py` | OK |
| `test_package_trial.py` | OK |
| `onboarding.py` | OK |
| `test_prompt_image.py` | 修后 OK（skipped=1：本机没有配置生图权重，live 那一项跳过） |
| `local_trial.py` | 修后 OK |
| `smoke.py` | 实体 static/courses 后 OK（4/4） |

## 在 Windows 便携 runtime 上发现并修复的 2 个兼容问题

1. `tests/test_prompt_image.py`：用了 `self.enterContext(TestClient(app))`，`TestCase.enterContext` 是 Python 3.11 才有的；Windows 便携 runtime 是 3.10.11 → 5 个用例报 `AttributeError`。改成 `self.client = TestClient(app); self.addCleanup(self.client.close)`。
2. `tests/local_trial.py`：`import smoke` 在嵌入式 Python 下失败 —— `python310._pth` 固定了 sys.path，不含脚本所在目录（也不是工作目录），所以 `tests/smoke.py` 找不到。改成测试前把 `tests` 目录 `sys.path.insert(0, ...)`。

其余测试在 Windows 上直接通过。`static/courses` 为 junction 时 `smoke.py` 的 test_home 会 404（StaticFiles 不跟随符号链接），换实体目录即可；与代码无关。

## 没测到的（限制）

- **生图 live**：本机没有 `bk-sdm-tiny` / `bk-sdm-small` 权重（`ZHIJUE_IMAGE_MODEL` 未配置），只验证了缺模型时的报错路径与参数校验；18 步模型未在本机跑图。
- **文本模型路由**：未配 `ZHIJUE_NOTICE_*` / `ZHIJUE_POEM_*` 本机文本服务；默认本机 Qwen2.5-1.5B 的路径有覆盖，9B 的实测数据来自 PR 作者（Apple M6），不是本机。
- **摄像头/麦克风**：真实设备未授权、未测（相关测试用缺模型/拒绝权限/离线分支）。
- **Windows 原版 ZIP 的 trial.cmd 导入**：`test_package_trial.py` 在 Windows 上通过；没有再用真实 v1.86.43 ZIP 走一遍 `trial.cmd`。

## 用真实 v1.86.43 ZIP 跑 trial.cmd（端到端，2026-12-26）

- 打包源码补丁（HEAD=101e921）：`python -B scripts\package_trial.py "E:\123\trial-test\省实 AI 试运行.zip"` → 2,639,252 字节，ZIP SHA-256 `52194962a18fcc7cb8bad1419c91f5ea02581318b55cd3ef6b98d40f0e35b540`。
- 解压补丁到 `E:\123\trial-test\patch`，然后：
  `E:\123\trial-test\patch\trial.cmd "D:\download\省实AI便携版-Windows64.zip" "E:\123\trial-test\trial"`
  → **exit 0**，输出 `OK: Run dev.cmd in the installed directory.`，耗时 38.4 秒（系统 Python 3.13 直接读 ZIP）。
- 试运行目录：`.local/resources.ok` 已生成；20,048 个文件 / 3,520.6 MB（runtime、checkpoints、assets、static/courses、static/samples、static/vendor 已从原包校验导入）。
- `trial\runtime\python.exe -X utf8 -B trial\tests\smoke.py` → **4/4 OK**。
- 起 trial 的 dev 服务（`launch.py --port 8021`，`ZHIJUE_DATA_DIR=trial\.local\data`）：`/api/health` 48/48，语言模型 available。
- 对 8021 跑 playwright：`course_entry.cjs`（1366/767）OK、`studio_catalog.cjs`（1366/390）OK、`attention_draft.cjs`（1366/767 与存储不可用）OK。
- 结论：真实 v1.86.43 ZIP → trial.cmd → smoke → 服务 → 浏览器测试 这条 Windows 端到端链路通过。
