@echo off
rem Arrastra aqui encima, a la vez, el enunciado (.pdf, .md o .txt) y la carpeta del programa. Dice punto por punto que cumple y que falta.
rem Usa la tarjeta grafica: no a la vez que un juego.
title Testarudo - examinador
if "%~2"=="" (
  echo Arrastra a la vez el enunciado ^(.pdf, .md o .txt^) y la carpeta del programa encima de este archivo. & pause
  exit /b
)
node "%~dp0examina.mjs" --abre %*
pause
