@echo off
setlocal

set TASK_NAME=MKH_AutoStart
set SCRIPT=C:\Users\god11\.openclaw\workspace\platform\start_mkh_all.bat

echo Registering startup scheduled task: %TASK_NAME%
schtasks /Create /TN "%TASK_NAME%" /TR "\"%SCRIPT%\"" /SC ONLOGON /RL HIGHEST /F

echo Done. It will run at user logon.
pause
