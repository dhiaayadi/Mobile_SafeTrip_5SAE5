@echo off
echo ========================================
echo  SafeTrip - Demarrage de tous les backends
echo ========================================

echo.
echo [1/3] Demarrage Backend Principal (port 3000)...
start "SafeTrip Backend Main (3000)" cmd /k "cd /d c:\Users\HP\Downloads\PI_Rania-mobile\PI_Rania-mobile\backend && node server.js"

timeout /t 2 /nobreak >nul

echo [2/3] Demarrage Backend Module 2 - Exploration (port 8081)...
start "SafeTrip Backend Module2 (8081)" cmd /k "cd /d c:\Users\HP\Downloads\PI_Rania-mobile\PI_Rania-mobile\backend-module2 && node server.js"

timeout /t 2 /nobreak >nul

echo [3/3] Demarrage Backend Module 4 - Experience (port 8083)...
start "SafeTrip Backend Module4 (8083)" cmd /k "cd /d c:\Users\HP\Downloads\PI_Rania-mobile\PI_Rania-mobile\backend-module4 && node server.js"

echo.
echo ========================================
echo  Tous les backends sont en cours...
echo  - Backend Principal : http://localhost:3000
echo  - Module 2 (GPS)    : http://localhost:8081
echo  - Module 4 (Experi.): http://localhost:8083
echo ========================================
echo.
echo Attente 5 secondes avant de lancer Flutter...
timeout /t 5 /nobreak >nul

echo.
echo [4/4] Lancement de l'emulateur Android et Flutter...
start "SafeTrip Flutter" cmd /k "flutter emulators --launch Medium_Phone && timeout /t 20 /nobreak && cd /d c:\Users\HP\Downloads\PI_Rania-mobile\PI_Rania-mobile\frontend && flutter run -d emulator-5554"

echo.
echo ========================================
echo  Projet SafeTrip demarrage en cours !
echo  Fermez cette fenetre une fois tout lance.
echo ========================================
pause
