@echo off
setlocal

set ROOT=%~dp0..
set BACKEND=%ROOT%\backend
set FRONTEND=%ROOT%\frontend

echo Starting CaneGuard AI backend (http://127.0.0.1:8000)...
start "CaneGuard Backend" cmd /k "cd /d \"%BACKEND%\" && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

echo Starting CaneGuard AI frontend (http://127.0.0.1:5173)...
start "CaneGuard Frontend" cmd /k "cd /d \"%FRONTEND%\" && npm run dev -- --host 127.0.0.1 --port 5173"

echo.
echo Backend:  http://127.0.0.1:8000
echo API docs: http://127.0.0.1:8000/docs
echo Frontend: http://127.0.0.1:5173
echo.
echo Two terminal windows were opened. Close them to stop the servers.
