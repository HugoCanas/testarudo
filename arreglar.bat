@echo off
rem Arrastra aqui encima la carpeta de una web que ya haya probado Testarudo. Hermes y Qwen4 arreglan en una copia lo que encontro.
rem El proyecto no se toca: al acabar sale una pagina con cada arreglo y la orden para aplicarlo. Usa la tarjeta grafica: no a la vez que un juego.
title Testarudo - arreglador
if "%~1"=="" (
  echo Arrastra la carpeta de una web ya probada encima de este archivo. & pause
  exit /b
)
node "%~dp0arregla.mjs" --abre %*
pause
