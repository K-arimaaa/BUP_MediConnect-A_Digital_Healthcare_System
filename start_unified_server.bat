@echo off
title BUP MediConnect - Unified Server (Port 5000)
echo ===============================================================================
echo            BUP MediConnect - Single Server Unified Mode
echo           Frontend and Backend bundled on: http://localhost:5000/
echo ===============================================================================
echo.

cd /d "%~dp0BUP_MediConnect Backend"
python run.py
pause
