@echo off
title BUP MediConnect - Automated Test Runner
echo ===============================================================================
echo            BUP MediConnect - Unified Fullstack Automated Test Runner
echo ===============================================================================
echo.

set PROJECT_ROOT=%~dp0
cd /d "%PROJECT_ROOT%"

node scripts/run-tests.js

echo.
echo ===============================================================================
echo Execution finished. Press any key to close this window...
echo ===============================================================================
pause >nul
