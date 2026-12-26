@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONNOUSERSITE=1
set PYTHONDONTWRITEBYTECODE=1
if exist "runtime\python.exe" (
  "runtime\python.exe" launch.py %*
) else if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" launch.py %*
) else (
  echo 未找到独立运行环境。请运行“安装开发环境.cmd”，或使用完整便携版。
  pause
  exit /b 1
)
if errorlevel 1 (
  echo 启动遇到问题，请查看上方信息。
  pause
)
