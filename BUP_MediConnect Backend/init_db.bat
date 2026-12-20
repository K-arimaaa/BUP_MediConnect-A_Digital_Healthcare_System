@echo off
echo ===================================================
echo Initializing BUP MediConnect PostgreSQL Database
echo ===================================================
cd /d "%~dp0"
python seed.py
pause
