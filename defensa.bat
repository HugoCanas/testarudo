@echo off
rem Hace las diapositivas para defender un proyecto, en un PowerPoint que se puede cambiar, con lo que hay que decir en cada una.
rem Usa la memoria y el manual que ya tenga; si no tiene memoria, la escribe antes. Usa la tarjeta grafica: no a la vez que un juego.
title Testarudo - defensa
if "%~1"=="" (
  echo Arrastra la carpeta del proyecto encima de este archivo. & pause
  exit /b
)
set /p minutos=Cuantos minutos dura la defensa? [15] 
node "%~dp0defensa.mjs" "%~1" %minutos% --abre
pause
