@echo off
setlocal
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing admin dependencies...
  call npm.cmd install
  if errorlevel 1 (
    echo Failed to install dependencies.
    exit /b 1
  )
)

netstat -ano -p tcp | findstr ":5501 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
  echo MAGIX BOX Admin is already running at http://127.0.0.1:5501/
  start "" "http://127.0.0.1:5501/"
  exit /b 0
)

echo Starting MAGIX BOX Admin Dashboard...
start "MAGIX BOX Admin Server" /min cmd /c "npm.cmd run dev"

set /a tries=0
:wait_loop
netstat -ano -p tcp | findstr ":5501 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 goto server_ready
set /a tries+=1
if %tries% GEQ 15 goto server_timeout
ping -n 2 127.0.0.1 >nul
goto wait_loop

:server_ready
echo MAGIX BOX Admin is running at http://127.0.0.1:5501/
start "" "http://127.0.0.1:5501/"
exit /b 0

:server_timeout
echo Admin server is starting in the background. Visit http://127.0.0.1:5501/
exit /b 0
