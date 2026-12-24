@echo off
rem Repite los fallos que Testarudo ya encontro, en la version de entonces y en la de ahora, y dice cuales siguen saliendo.
rem Con doble clic los repasa todos. Si arrastras aqui encima la carpeta de un programa, solo los suyos. Unos veinte segundos por fallo.
title Testarudo - repaso
node "%~dp0repaso.mjs" --abre %*
pause
