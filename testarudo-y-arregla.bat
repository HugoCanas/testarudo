@echo off
rem Como testarudo.bat, pero ademas Hermes y Qwen4 arreglan en una copia lo que encuentren en cada web. Los proyectos no se tocan.
rem Para dejarlo por la noche con varias carpetas: usa la tarjeta grafica, no a la vez que un juego.
title Testarudo - prueba y arregla
if "%~1"=="" (
  echo Arrastra una o varias carpetas encima de este archivo. & pause
  exit /b
)
node "%~dp0testarudo.mjs" --arregla --abre %*
pause
