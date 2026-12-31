@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Per giocare serve Node.js, gratis: si apre adesso la pagina per scaricarlo.
  echo   Installa la versione LTS, poi fai di nuovo doppio clic su avvia.bat.
  echo.
  start https://nodejs.org/it/download
  pause
  exit /b 1
)
node server\controlla.mjs
if errorlevel 1 ( pause & exit /b 1 )
node server\server.mjs
pause
