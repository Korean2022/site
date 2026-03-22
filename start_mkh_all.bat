@echo off
setlocal

echo [1/4] Start Docker Desktop if needed...
start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"

echo [2/4] Ensure Redis container is running with restart=always...
docker rm -f mkh-redis >nul 2>&1
docker run -d --name mkh-redis --restart always -p 6379:6379 redis:7-alpine

echo [3/4] Start backend...
start "MKH Backend" cmd /k "cd /d C:\Users\god11\.openclaw\workspace\platform && npm -w backend run dev"

echo [4/4] Start worker and frontend...
start "MKH Worker" cmd /k "cd /d C:\Users\god11\.openclaw\workspace\platform && set USE_DOCKER=true && npm -w worker run dev"
start "MKH Frontend" cmd /k "cd /d C:\Users\god11\.openclaw\workspace\platform && npm -w frontend run dev"

echo.
echo Done. Backend: http://localhost:4000  Frontend: http://localhost:5173
pause
