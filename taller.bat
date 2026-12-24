@echo off
rem El Taller: todos tus programas en una pagina, con un boton para probarlos, arreglarlos, corregirlos, escribir su manual o pasar el tribunal.
rem Hace los trabajos de uno en uno. Al cerrar esta ventana se para lo que este haciendo.
title Taller
node "%~dp0taller.mjs"
if errorlevel 1 pause
