@echo off
echo ============================================
echo   Spill-ML setup (first time only)
echo ============================================
echo.

where python >nul 2>&1 || (echo Python not found. Install Python 3.11 or 3.12 and tick "Add to PATH". & pause & exit /b 1)
where npm >nul 2>&1 || (echo Node.js not found. Install Node.js 18+ from nodejs.org. & pause & exit /b 1)

echo [1/2] Creating backend environment and installing Python packages...
cd /d "%~dp0backend"
if not exist venv python -m venv venv
call venv\Scripts\activate
python -m pip install --upgrade pip >nul
pip install -r requirements.txt || (echo Python package install failed. & pause & exit /b 1)
call deactivate

echo [2/2] Installing frontend packages...
cd /d "%~dp0frontend"
call npm install || (echo npm install failed. & pause & exit /b 1)

echo.
echo Setup complete. Run start.bat to launch the dashboard.
pause
