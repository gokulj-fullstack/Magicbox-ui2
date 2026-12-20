@echo off
setlocal
cd /d "%~dp0customer" || exit /b 1

if not exist "node_modules" (
  echo Installing dependencies...
  call npm.cmd install
  if errorlevel 1 (
    echo Failed to install dependencies.
    exit /b 1
  )
)

netstat -ano -p tcp | findstr ":5500 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
  echo MAGIX BOX dev server is already running at http://127.0.0.1:5500/
  start "" "http://127.0.0.1:5500/"
  exit /b 0
)

echo Starting MAGIX BOX React + Vite server...
start "MAGIX BOX Vite Server" /min cmd /c "npm.cmd run dev"

set /a tries=0
:wait_loop
netstat -ano -p tcp | findstr ":5500 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 goto server_ready
set /a tries+=1
if %tries% GEQ 35 goto server_timeout
ping -n 2 127.0.0.1 >nul
goto wait_loop

:server_ready
echo MAGIX BOX is running at http://127.0.0.1:5500/
start "" "http://127.0.0.1:5500/"
exit /b 0

:server_timeout
echo Server is starting in the background. Visit http://127.0.0.1:5500/
exit /b 0
