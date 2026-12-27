@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>nul
if not errorlevel 1 goto npmcheck
if not exist "%LOCALAPPDATA%\FreeWhenTools\node-path.txt" goto missing
set /p "FW_NODE="<"%LOCALAPPDATA%\FreeWhenTools\node-path.txt"
if not exist "%FW_NODE%\node.exe" goto missing
set "PATH=%FW_NODE%;%PATH%"
:npmcheck
where.exe npm.cmd >nul 2>nul
if not errorlevel 1 goto run
if not exist "%LOCALAPPDATA%\FreeWhenTools\npm.cmd" goto missing
set "PATH=%LOCALAPPDATA%\FreeWhenTools;%PATH%"
:run
if not exist "node_modules\.bin\vite.cmd" call npm.cmd ci
if not exist "node_modules\.bin\vite.cmd" goto failed
if "%~1"=="--check" goto check
call npm.cmd run dev -- --host 127.0.0.1 --open
if errorlevel 1 goto failed
exit /b 0
:check
node --version
call npm.cmd --version
exit /b %errorlevel%
:missing
echo Please install Node.js 24 LTS with npm, then run this launcher again.
:failed
pause
exit /b 1
