@echo off
chcp 65001 >nul
echo ========================================
echo  SafeTrip - Demarrage Global
echo ========================================

echo.
echo [1/4] Demarrage Backend Principal (port 3000)...
start "SafeTrip Backend Main (3000)" cmd /k "cd /d "%~dp0backend" && node server.js"

timeout /t 2 /nobreak >nul

echo [2/4] Demarrage Backend Module 2 - Exploration (port 8081)...
start "SafeTrip Backend Module2 (8081)" cmd /k "cd /d "%~dp0backend-module2" && node server.js"

timeout /t 2 /nobreak >nul

echo [3/4] Demarrage Backend Module 4 - Experience (port 8083)...
start "SafeTrip Backend Module4 (8083)" cmd /k "cd /d "%~dp0backend-module4" && node server.js"

echo.
echo ========================================
echo  Tous les backends sont demarres !
echo  - Backend Principal : http://localhost:3000
echo  - Module 2 (GPS)    : http://localhost:8081
echo  - Module 4 (Experi.): http://localhost:8083
echo ========================================
echo.
timeout /t 3 /nobreak >nul

echo [4/4] Lancement du Frontend Flutter...
start "SafeTrip Flutter" cmd /k "cd /d "%~dp0frontend" && flutter run -d chrome"

echo.
echo ========================================
echo  Projet SafeTrip lance avec succes !
echo ========================================
pause
