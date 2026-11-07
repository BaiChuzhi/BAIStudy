@echo off
rem ============================================================
rem  Luma Study - launcher with console (logs stay visible)
rem  Use this one if the app does not start, to see the error.
rem ============================================================
setlocal
cd /d "%~dp0"
set "ELECTRON_RUN_AS_NODE="

set "ELECTRON_EXE=%~dp0node_modules\electron\dist\electron.exe"

echo  Luma Study - console mode
echo  Folder: %CD%
echo.

if not exist "%ELECTRON_EXE%" (
  echo  Electron runtime missing. Running npm install...
  call npm install --no-audit --no-fund
)

if not exist "%ELECTRON_EXE%" (
  echo  Electron runtime still missing, aborting.
  pause
  exit /b 1
)

"%ELECTRON_EXE%" "%CD%"
echo.
echo  Luma Study exited (code %ERRORLEVEL%).
pause
