@echo off
rem Arrastra aqui encima la carpeta de tu trabajo. Hace el ZIP sin lo que sobra y lo prueba en una carpeta vacia, como si lo abriera otra persona.
rem No usa ni la IA ni la tarjeta grafica.
title Testarudo - entrega
if "%~1"=="" (
  echo Arrastra la carpeta de tu trabajo encima de este archivo. & pause
  exit /b
)
node "%~dp0entrega.mjs" "%~1" --abre
pause
