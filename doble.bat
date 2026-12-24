@echo off
rem El Doble: hace un servidor de mentira leyendo el codigo de tu app, y la abre con el. Asi se puede usar y probar sin el servidor de verdad.
rem La primera vez usa la tarjeta grafica (unos minutos). Despues, no.
title El Doble
if "%~1"=="" (
  echo Arrastra la carpeta de la app encima de este archivo. & pause
  exit /b
)
node "%~dp0doble.mjs" "%~1"
pause
