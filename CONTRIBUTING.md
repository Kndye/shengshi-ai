# 协作约定

1. 从 [任务看板](docs/任务看板.md) 点进 [GitHub Issue](https://github.com/xnftrone/shengshi-ai/milestone/1)，在原单留言认领，进度和阻塞只记在该单。D1 是实际开工日，D 列是目标完成日。课单可以先写，前置接口接通后再联调。
2. 从最新 main 建分支，一次只改一个功能；仅涉及独立课单的相邻小任务可以合并提交，每单注明对应结果。不要直接改原便携版、上传模型、测试照片、录音、作业、凭据或整套便携包。新增主线课单放在 `static/lessons/Lxx.json`；`static/courses/` 是原版只读素材区，默认忽略。
3. 先复现，再修改，再验证。按 README 运行静态检查；完整环境再运行冒烟测试。网页改动在至少两种窗口宽度人工验证。教材公式同时附手算结果、实际程序结果和适用条件。
4. `git diff --cached` 核对范围，提交后按模板写清“改了什么、如何重现、验证结果、已知限制”。在 PR 描述中写 `Closes #编号`，多项逐行列出，缺关键实机结果先标草稿。不要用大规模格式化淹没实际改动。

## 没有写入权限：用 Fork 提交

公开期间先 Fork [项目仓库](https://github.com/xnftrone/shengshi-ai)，克隆自己的副本。首次添加上游后，从上游最新版本建分支：

```powershell
git remote add upstream https://github.com/xnftrone/shengshi-ai.git
git fetch upstream
git switch -c fix/web-02-course-links upstream/main
```

按下方的添加、检查、提交和推送命令把分支推到自己的 origin，再向 `xnftrone/shengshi-ai:main` 发起 PR。不要把便携包、作业或个人信息发到公开 Issue。

## 已有团队仓库写入权限

```powershell
git switch main
git pull --ff-only origin main
git switch -c fix/web-02-course-links
# 修改后，只添加实际改动的文件
git add -- static/courses.js
git diff --cached
git commit -m "fix(WEB-02): restore lesson anchors on reload"
git push -u origin HEAD
```

通过合并请求进入 main。若从离线包开始，`snapshot` 仅指向本地文件，不能当团队服务器。得到团队地址后用 `git remote add origin https://github.com/xnftrone/shengshi-ai.git` 配置，再 `git fetch origin` 对齐基线。仓库负责人应使用同一份历史初始化空远端，避免每人各自 git init。

## 暂无远端时

```powershell
git switch -c feat/l13-attention
# 完成修改，按文件 git add，再 git commit
git format-patch main..HEAD -o ..\patches
```

将生成的补丁交给负责人。提交者姓名与邮箱会出现在补丁中，请使用适合项目协作的 Git 身份。负责人在独立分支查看并用 `git am` 应用，复测后再合入主分支。只交换补丁，不互相覆盖整个文件夹。
