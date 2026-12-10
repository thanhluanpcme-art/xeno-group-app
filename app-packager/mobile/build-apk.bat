@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================================
echo   DONG GOI APP ANDROID (.APK) - CONG TY TNHH XENO GROUP
echo ==========================================================
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [LOI] Chua cai Node.js. Tai tai: https://nodejs.org
  pause
  exit /b 1
)
echo [1/3] Cai dat Capacitor...
call npm install
if %errorlevel% neq 0 (
  echo [LOI] Cai dat that bai.
  pause
  exit /b 1
)
echo [2/3] Tao & dong bo ma nguon Android...
call npm run prepare-icons
if not exist android (
  call npx cap add android
)
call npx cap sync android
echo [3/3] Dang build file APK bang Gradle (yeu cau da cai Java 17 + Android SDK)...
if exist android\gradlew.bat (
  cd android
  call gradlew.bat assembleDebug
  if %errorlevel% equ 0 (
    echo.
    echo [THANH CONG] File APK nam tai: %~dp0android\app\build\outputs\apk\debug\app-debug.apk
    start "" "%~dp0android\app\build\outputs\apk\debug"
    pause
    exit /b 0
  )
)
echo.
echo [LUU Y] Neu may chua cai Android SDK/Java 17:
echo   - Hoac day thu muc len GitHub de tu dong build APK mien phi (da cau hinh san .github/workflows/build-apps.yml)
echo   - Hoac dung PWABuilder.com tu link web hosting cua ban!
pause
