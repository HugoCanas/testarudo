@echo off
rem Escribe la memoria tecnica de un proyecto con lo que hay en su codigo: base de datos, servidor, pantallas, pruebas. En una pagina, en PDF y en un texto para retocarla.
rem Sirve la carpeta de una app o la de un trabajo en grupo entero. Usa la tarjeta grafica: no a la vez que un juego.
title Testarudo - memoria tecnica
if "%~1"=="" (
  echo Arrastra la carpeta del proyecto encima de este archivo. & pause
  exit /b
)
node "%~dp0memoria.mjs" "%~1" --abre
pause
