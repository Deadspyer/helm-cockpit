@echo off
rem Construit dist\Helm-Setup-x.y.z.exe (installeur Windows de Helm).
cd /d "%~dp0"
if not exist node_modules (
  echo Installation des dependances...
  call npm install || (pause & exit /b 1)
)
powershell -NoProfile -ExecutionPolicy Bypass -File build\package.ps1
pause
