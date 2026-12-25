@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build-apk.ps1" %*
if errorlevel 1 (
  echo.
  echo La compilacion no termino correctamente.
  pause
  exit /b 1
)
echo.
pause
