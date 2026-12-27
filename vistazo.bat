@echo off
rem Doble clic y escribe la direccion de una web, o arrastra aqui encima la carpeta de un proyecto. En un minuto dice lo que esta roto, con una foto de cada cosa.
rem No usa ni la IA ni la tarjeta grafica, y no envia nada a la web que mira.
title Testarudo - vistazo
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Bajalo de https://nodejs.org, instalalo y vuelve a abrir esto. & pause
  exit /b
)
set "DONDE=%~1"
if "%DONDE%"=="" set /p "DONDE=Direccion de la web (por ejemplo, mi-web.com): "
if "%DONDE%"=="" exit /b
node "%~dp0vistazo.mjs" "%DONDE%" --abre
pause
