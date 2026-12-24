@echo off
rem El Solucionario: Hermes resuelve el ultimo examen de practica de tu proyecto en una copia, y te explica cada paso.
rem Arrastra la carpeta del proyecto (antes hay que haberle hecho un examen con simulacro.bat).
rem Usa la tarjeta grafica: no a la vez que un juego.
title El Solucionario
if "%~1"=="" (
  echo Arrastra la carpeta del proyecto encima de este archivo. & pause
  exit /b
)
node "%~dp0soluciona.mjs" %* --abre
pause
