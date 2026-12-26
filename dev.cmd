@echo off
setlocal
cd /d "%~dp0"
if not exist ".local\resources.ok" (
  echo Run setup.cmd with the path of the original portable app first.
  exit /b 2
)
if not exist "runtime\python.exe" exit /b 2
set "ZHIJUE_DATA_DIR=%~dp0.local\data"
set "PYTHONDONTWRITEBYTECODE=1"
set "PYTHONNOUSERSITE=1"
set "PYTHONUTF8=1"
"runtime\python.exe" -B launch.py --port 8001 %*
exit /b %errorlevel%
