@echo off
rem Arrastra aqui encima la carpeta de una web o de una app de Android, o varias. Con doble clic abre la lista de las ya probadas.
rem Usa la tarjeta grafica: no a la vez que un juego. Unos 30-40 minutos por cada una.
title Testarudo
if "%~1"=="" (
  if exist "%~dp0sesiones\index.html" (start "" "%~dp0sesiones\index.html") else (echo Arrastra la carpeta de una web o de una app de Android encima de este archivo. & pause)
  exit /b
)
node "%~dp0testarudo.mjs" --abre %*
pause
