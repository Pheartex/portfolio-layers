@echo off
chcp 65001 >nul
title Portfolyo 3 - önizleme
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadı. https://nodejs.org adresinden kurup yeniden dene.
  pause
  exit /b 1
)
if not exist "node_modules\vite" (
  echo İlk açılış: gerekli paketler kuruluyor...
  call npm install --no-fund --no-audit
  if errorlevel 1 (
    echo Paketler kurulamadı. İnternet bağlantını kontrol et.
    pause
    exit /b 1
  )
)
rem Site zaten aciksa ikinci kez baslatma, yalnizca tarayicida ac
curl -s -m 2 http://localhost:5200/ 2>nul | findstr /c:"Ahmet" >nul
if not errorlevel 1 (
  start "" http://localhost:5200/
  exit /b 0
)
echo.
echo  Site birazdan tarayıcıda açılacak.
echo  Telefonda bakmak için: aynı Wi-Fi'ye bağlan, sonunda "Wi-Fi" yazan Network adresini aç.
echo  Kapatmak için bu pencereyi kapat.
echo.
call npm run dev -- --open
if errorlevel 1 pause
