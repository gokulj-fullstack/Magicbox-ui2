@echo off
setlocal

set FOUND=0

for /f "tokens=5" %%a in ('netstat -ano -p tcp ^| findstr ":5501 " ^| findstr "LISTENING"') do (
  set FOUND=1
  echo Stopping MAGIX BOX Admin server ^(PID %%a^)...
  taskkill /F /T /PID %%a >nul 2>&1
)

if "%FOUND%"=="1" (
  echo MAGIX BOX Admin server stopped.
) else (
  echo No MAGIX BOX Admin server running on port 5501.
)

exit /b 0
