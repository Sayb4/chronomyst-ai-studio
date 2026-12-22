@echo off
call npm install
if %errorlevel% neq 0 exit /b %errorlevel%
echo Installation complete.
