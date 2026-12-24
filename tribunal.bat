@echo off
rem El Tribunal: lee tu proyecto y te hace las preguntas que te haria un profesor al defenderlo. Se abre en el navegador y contestas escribiendo.
rem Usa la tarjeta grafica: no a la vez que un juego.
title Tribunal
if "%~1"=="" (
  echo Arrastra la carpeta del proyecto encima de este archivo. & pause
  exit /b
)
node "%~dp0tribunal.mjs" "%~1"
pause
