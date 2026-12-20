@echo off
title BUP MediConnect - Fullstack Setup
echo ===============================================================================
echo            BUP MediConnect - Fullstack Setup & Dependency Installer
echo ===============================================================================
echo.

set PROJECT_ROOT=%~dp0

echo [Step 1/4] Installing Python Backend dependencies...
cd /d "%PROJECT_ROOT%BUP_MediConnect Backend"
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install Python dependencies. Please check Python installation.
    pause
    exit /b %errorlevel%
)

echo.
echo [Step 2/4] Installing React Frontend npm packages...
cd /d "%PROJECT_ROOT%BUP_MediConnect Frontend"
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install npm dependencies. Please check Node.js installation.
    pause
    exit /b %errorlevel%
)

echo.
echo [Step 3/4] Building production React frontend bundle...
call npm run build

echo.
echo [Step 4/4] Initializing PostgreSQL database seed data...
cd /d "%PROJECT_ROOT%BUP_MediConnect Backend"
python seed.py

echo.
echo ===============================================================================
echo Setup successfully completed!
echo You can now double-click "run_fullstack.bat" to start the entire system.
echo ===============================================================================
pause
