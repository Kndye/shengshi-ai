@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  echo Usage: setup.cmd "PATH_TO_THE_EXTRACTED_PORTABLE_DIRECTORY"
  echo Select the folder containing manifest.json and runtime\python.exe.
  exit /b 2
)
if not exist "%~1\manifest.json" (
  echo Missing manifest.json. Check the original portable path.
  exit /b 2
)
if not exist "%~1\runtime\python.exe" (
  echo Missing runtime\python.exe. Extract the original portable ZIP first.
  exit /b 2
)
set "PYTHONDONTWRITEBYTECODE=1"
set "PYTHONNOUSERSITE=1"
"%~1\runtime\python.exe" -B "%~dp0scripts\bootstrap.py" "%~1"
exit /b %errorlevel%
