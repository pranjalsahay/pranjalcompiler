@echo off
echo ============================================
echo   Spill-ML Full Stack Application
echo ============================================
echo.

:: Start Backend
echo [1/2] Starting FastAPI backend on port 8000...
cd /d "%~dp0backend"
start "Spill-ML Backend" cmd /c "venv\Scripts\activate && python -m uvicorn main:app --host 127.0.0.1 --port 8000"

:: Wait for backend to initialize
echo      Waiting for backend to load model...
timeout /t 3 /nobreak >nul

:: Start Frontend
echo [2/2] Starting React frontend on port 5173...
cd /d "%~dp0frontend"
start "Spill-ML Frontend" cmd /c "npm run dev -- --host 127.0.0.1 --port 5173"

echo.
echo ============================================
echo   Both servers are starting!
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:5173
echo   API Docs: http://localhost:8000/docs
echo ============================================
echo.
echo Press any key to stop both servers...
pause >nul

:: Kill both
taskkill /FI "WINDOWTITLE eq Spill-ML Backend" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Spill-ML Frontend" /F >nul 2>&1
echo Servers stopped.
