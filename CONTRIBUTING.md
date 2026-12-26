# 协作约定

1. 先在 [任务看板](docs/任务看板.md) 认领编号，写清会改的文件、怎样算完成。公共导航、全局样式和路由改动提前对齐。
2. 从最新 main 建分支，一个分支只做一个任务。不要直接改原便携版、上传模型、测试照片、录音、作业、凭据或整套便携包。新增课件代码放在可跟踪的 `static/` 子目录；`static/courses/` 是原版只读素材区，默认忽略。
3. 先复现，再修改，再验证。按 README 运行静态检查；完整环境再运行冒烟测试。网页改动在至少两种窗口宽度人工验证。教材公式同时附手算结果、实际程序结果和适用条件。
4. `git diff --cached` 核对范围，提交后按模板写清“改了什么、如何重现、验证结果、已知限制”。申请另一位同学审查。不要用大规模格式化淹没实际改动。

## 已连接团队私有仓库时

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
git switch -c docs/edu-01-questions
# 完成修改，按文件 git add，再 git commit
git format-patch main..HEAD -o ..\patches
```

将生成的补丁交给负责人。提交者姓名与邮箱会出现在补丁中，请使用适合项目协作的 Git 身份。负责人在独立分支查看并用 `git am` 应用，复测后再合入主分支。只交换补丁，不互相覆盖整个文件夹。
