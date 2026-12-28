# Arranca ventanas.cs: lo compila en memoria con lo que ya trae Windows. No instala ni deja nada.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$de = @('System', 'System.Core', 'System.Drawing', 'System.Windows.Forms', 'System.Web.Extensions', 'UIAutomationClient', 'UIAutomationTypes', 'WindowsBase')
Add-Type -ReferencedAssemblies $de -TypeDefinition ([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'ventanas.cs'), [Text.Encoding]::UTF8))
[Testarudo.Programa]::Empieza()
