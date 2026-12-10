@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================================
echo   DONG GOI APP WINDOWS (.EXE) - CONG TY TNHH XENO GROUP
echo ==========================================================
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [LOI] Chua cai Node.js. Tai tai: https://nodejs.org
  pause
  exit /b 1
)
echo [1/2] Cai dat cong cu dong goi Electron...
call npm install
if %errorlevel% neq 0 (
  echo [LOI] Cai dat that bai. Kiem tra ket noi mang.
  pause
  exit /b 1
)
echo [2/2] Dang build file XENO-GROUP-BaoGia-Portable.exe va Setup.exe...
call npm run build:win
if %errorlevel% neq 0 (
  echo [LOI] Build that bai.
  pause
  exit /b 1
)
echo.
echo [THANH CONG] File .exe nam trong thu muc: %~dp0dist
start "" "%~dp0dist"
pause
