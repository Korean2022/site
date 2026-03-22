@echo off
setlocal

echo Stopping node dev servers...
taskkill /FI "WINDOWTITLE eq MKH Backend" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq MKH Worker" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq MKH Frontend" /T /F >nul 2>&1

echo Stopping Redis container...
docker stop mkh-redis >nul 2>&1

echo Done.
pause
