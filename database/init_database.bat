@echo off
echo ==========================================================
echo BUP MediConnect - PostgreSQL Database Initializer
echo ==========================================================
echo.
cd /d "%~dp0\..\BUP_MediConnect Backend"
python seed.py
echo.
echo Database initialization completed.
pause
