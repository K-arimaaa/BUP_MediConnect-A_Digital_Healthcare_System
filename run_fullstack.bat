@echo off
title BUP MediConnect - Fullstack Launcher
echo ===============================================================================
echo            BUP MediConnect - Unified Fullstack System Launcher
echo           (Python Flask + PostgreSQL Database + React Frontend)
echo ===============================================================================
echo.

set PROJECT_ROOT=%~dp0
cd /d "%PROJECT_ROOT%"

echo [1/3] Starting Python Flask REST API Backend (Port 5000)...
start "BUP MediConnect - Flask Backend" cmd /k "cd /d "%PROJECT_ROOT%BUP_MediConnect Backend" && python run.py"

echo [2/3] Starting React Vite Frontend Server (Port 5173)...
start "BUP MediConnect - Vite Frontend" cmd /k "cd /d "%PROJECT_ROOT%BUP_MediConnect Frontend" && npm run dev"

echo.
echo [3/3] Opening BUP MediConnect in your web browser...
timeout /t 3 /nobreak >nul
start http://localhost:5173/

echo.
echo ===============================================================================
echo System is running!
echo   * Frontend Web Application : http://localhost:5173/
echo   * Backend REST API         : http://localhost:5000/api
echo   * API Health Check         : http://localhost:5000/api/health
echo   * Unified Server Port      : http://localhost:5000/
echo ===============================================================================
echo.
echo Press any key to stop both servers...
pause >nul

taskkill /fi "WINDOWTITLE eq BUP MediConnect - Flask Backend*" /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq BUP MediConnect - Vite Frontend*" /f >nul 2>&1
echo Done.
