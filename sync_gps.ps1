# ============================================================
# sync_gps.ps1
# Synchronise la vraie position GPS de ce PC avec l'emulateur Android
# Utilise la geolocalisation IP (precise a la ville)
# Lance ce script AVANT ou APRES avoir demarre l'app Flutter
# ============================================================

param(
    [int]$IntervalSeconds = 10,   # Mise a jour toutes les 10 secondes
    [string]$AdbPath = "C:\Users\hp\AppData\Local\Android\Sdk\platform-tools\adb.exe"
)

Write-Host ""
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "  SYNC GPS - Vraie position PC --> Emulateur Android" -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "  Mise a jour toutes les $IntervalSeconds secondes" -ForegroundColor White
Write-Host "  La position se met a jour automatiquement si tu deplace" -ForegroundColor White
Write-Host "  Appuie Ctrl+C pour arreter" -ForegroundColor Yellow
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host ""

# Verifier ADB
if (-not (Test-Path $AdbPath)) {
    Write-Host "[ERREUR] ADB introuvable: $AdbPath" -ForegroundColor Red
    exit 1
}

# Verifier la connexion emulateur
$devices = & $AdbPath devices 2>&1
if ($devices -notmatch "emulator") {
    Write-Host "[ATTENTION] Aucun emulateur detecte. Lance l'emulateur d'abord." -ForegroundColor Yellow
    Write-Host "  ADB devices:" -ForegroundColor DarkGray
    Write-Host "  $devices" -ForegroundColor DarkGray
}

$lastLat = $null
$lastLng = $null
$updateCount = 0
$errorCount = 0

Write-Host "[START] Synchronisation GPS demarree..." -ForegroundColor Green
Write-Host ""

while ($true) {
    try {
        # Geolocalisation basee sur l'IP publique du PC
        $response = Invoke-RestMethod -Uri "http://ip-api.com/json" -TimeoutSec 8 -ErrorAction Stop

        if ($response.status -eq "success") {
            # Convertir en double (gerer virgule FR et point EN)
            $lat = [double]("$($response.lat)" -replace ',', '.')
            $lng = [double]("$($response.lon)" -replace ',', '.')
            $city    = $response.city
            $country = $response.country
            $errorCount = 0

            # Detecter si la position a change (> ~100m = 0.001 degre)
            $posChanged = ($lastLat -eq $null) -or
                          ([Math]::Abs($lat - $lastLat) -gt 0.001) -or
                          ([Math]::Abs($lng - $lastLng) -gt 0.001)

            # Toujours envoyer a l'emulateur
            $result = & $AdbPath emu geo fix $lng $lat 2>&1

            $updateCount++
            $timestamp = Get-Date -Format "HH:mm:ss"

            if ($posChanged) {
                Write-Host ""
                Write-Host "[$timestamp] Nouvelle position detectee:" -ForegroundColor Green
                Write-Host "  Ville:     $city, $country" -ForegroundColor Cyan
                Write-Host "  Latitude:  $([Math]::Round($lat, 4))" -ForegroundColor White
                Write-Host "  Longitude: $([Math]::Round($lng, 4))" -ForegroundColor White
                Write-Host "  -> Envoye a l'emulateur Android [OK]" -ForegroundColor Green
                Write-Host ""
                $lastLat = $lat
                $lastLng = $lng
            } else {
                # Position inchangee → juste un point
                Write-Host -NoNewline "." -ForegroundColor DarkGray
            }

        } else {
            Write-Host ""
            Write-Host "[ATTENTION] API geolocalisation retourne: $($response.status)" -ForegroundColor Yellow
        }

    } catch {
        $errorCount++
        Write-Host ""
        Write-Host "[ERREUR #$errorCount] Impossible de contacter l'API: $($_.Exception.Message)" -ForegroundColor Red

        if ($errorCount -ge 3 -and $lastLat -ne $null) {
            Write-Host "  -> Utilisation de la derniere position connue: $lastLat, $lastLng" -ForegroundColor DarkYellow
        }
    }

    Start-Sleep -Seconds $IntervalSeconds
}
