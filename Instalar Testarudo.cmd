@echo off
rem Con doble clic instala Testarudo, o pone al dia el que haya. Lo hace windows\instala.ps1: el permiso para usarlo (Bypass) es solo para esta vez.
rem Sin acentos a proposito: cada Windows los lee aqui de una manera.
setlocal
rem Si esto se abre desde el PowerShell nuevo, le deja puestos sus modulos al de Windows, que no los entiende.
set "PSModulePath="
title Testarudo
if not exist "%~dp0windows\instala.ps1" goto sinsacar
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows\instala.ps1" %*
if not errorlevel 1 exit /b 0
if errorlevel 2 exit /b %errorlevel%
echo.
echo   Windows no ha dejado empezar la instalacion. Suele pasar en ordenadores de empresa o de clase: pregunta a quien lo lleva.
echo   Windows did not allow the installation to start. This is common on work or school computers: ask whoever manages it.
echo.
pause
exit /b 1
:sinsacar
echo.
echo   Primero hay que sacar los archivos del ZIP:
echo     1. Cierra esta ventana y busca el ZIP que has descargado.
echo     2. Haz clic derecho encima, elige "Extraer todo" y pulsa "Extraer".
echo     3. En la carpeta que sale, abre otra vez "Instalar Testarudo".
echo.
echo   First, take the files out of the ZIP: right-click it, choose "Extract all",
echo   and open "Instalar Testarudo" again from the folder you get.
echo.
pause
exit /b 1
