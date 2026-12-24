@echo off
rem Hace el manual de usuario de una web o una app de Android: Hermes la usa y Qwen4 lo escribe, con fotos de cada paso, en una pagina, en PDF y en video.
rem Usa la tarjeta grafica: no a la vez que un juego.
title Testarudo - manual de usuario
if "%~1"=="" (
  echo Arrastra la carpeta de la web o de la app encima de este archivo. & pause
  exit /b
)
node "%~dp0manual.mjs" "%~1" --abre
pause
