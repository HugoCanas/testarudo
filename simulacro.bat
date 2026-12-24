@echo off
rem El Simulacro: escribe un examen practico nuevo sobre tu proyecto, con su tiempo y sus puntos, para practicar.
rem Arrastra la carpeta del proyecto. Si arrastras a la vez un examen de clase (PDF o texto), copia su estilo.
rem Usa la tarjeta grafica: no a la vez que un juego.
title El Simulacro
if "%~1"=="" (
  echo Arrastra la carpeta del proyecto encima de este archivo. & pause
  exit /b
)
node "%~dp0simulacro.mjs" %* --abre
pause
