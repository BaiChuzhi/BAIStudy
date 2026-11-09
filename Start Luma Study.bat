@echo off
rem ============================================================
rem  Luma Study - one click launcher
rem  Double click this file (or the desktop shortcut) to start.
rem ============================================================
setlocal
cd /d "%~dp0"

rem Some IDE / tool chains export this; Electron must NOT run as plain Node.
set "ELECTRON_RUN_AS_NODE="

set "ELECTRON_EXE=%~dp0node_modules\electron\dist\electron.exe"
set "ICON=%~dp0assets\img\icon.ico"

if not exist "%ELECTRON_EXE%" goto INSTALL

rem Extra args are forwarded to Electron, e.g.
rem     "Start Luma Study.bat" --remote-debugging-port=9223
:LAUNCH
start "" "%ELECTRON_EXE%" "%CD%" %*
exit /b 0

:INSTALL
echo.
echo  Luma Study: Electron runtime not found in node_modules.
echo  Running "npm install" once, this may take a few minutes...
echo.
call npm install --no-audit --no-fund
if not exist "%ELECTRON_EXE%" (
  echo.
  echo  Install failed. Please open a terminal in this folder, run:
  echo      npm install
  echo  then double click this launcher again.
  echo.
  pause
  exit /b 1
)
goto LAUNCH
