@echo off
title Auto-Sync GPS vers Emulateur Android
echo =========================================================
echo   LANCEMENT DE LA SYNCHRONISATION GPS EN DIRECT
echo =========================================================
powershell -ExecutionPolicy Bypass -File "%~dp0sync_gps.ps1"
pause

