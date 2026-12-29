Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Foto($n) { $s = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object Drawing.Bitmap $s.Width, $s.Height; $g = [Drawing.Graphics]::FromImage($b); $g.CopyFromScreen(0, 0, 0, 0, $b.Size); $b.Save("$PWD\sale\$n.png") }
$env:PSModulePath = $null
$d = "$env:USERPROFILE\Downloads\testarudo mejoras"; New-Item -ItemType Directory $d -Force | Out-Null
git ls-files | Where-Object { $_ -notlike '.claude/*' } | ForEach-Object { New-Item -ItemType Directory (Split-Path "$d\$_") -Force | Out-Null; Copy-Item $_ "$d\$_" }
Set-Content "$d\Instalar Testarudo.cmd" -Stream Zone.Identifier "[ZoneTransfer]`r`nZoneId=3"
explorer.exe "$d\Instalar Testarudo.cmd"; Start-Sleep 12; Foto '1-aviso'
[Windows.Forms.SendKeys]::SendWait('{ESC}'); Start-Sleep 2
Unblock-File "$d\Instalar Testarudo.cmd"; explorer.exe "$d\Instalar Testarudo.cmd"; Start-Sleep 12; Foto '2-pregunta'
[Windows.Forms.SendKeys]::SendWait('s{ENTER}'); Start-Sleep 45; Foto '3-listo'
Get-CimInstance Win32_Process | Where-Object { $_.Name -in 'node.exe','conhost.exe','msedge.exe','chrome.exe' } | ForEach-Object { "$($_.ProcessId) $($_.ParentProcessId) $($_.CommandLine)".Substring(0, [Math]::Min(230, "$($_.ProcessId) $($_.ParentProcessId) $($_.CommandLine)".Length)) }
[Windows.Forms.SendKeys]::SendWait('{ENTER}'); Start-Sleep 2
Get-Process msedge -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 3; Foto '4-escritorio'
Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Testarudo" | Select-Object -ExpandProperty Name
explorer.exe "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Testarudo\Uninstall Testarudo.lnk"; Start-Sleep 10; Foto '5-quitar'
[Windows.Forms.SendKeys]::SendWait('y{ENTER}'); Start-Sleep 15; Foto '6-quitado'
"queda: $(Test-Path "$env:LOCALAPPDATA\Programs\Testarudo") $(Test-Path "$env:LOCALAPPDATA\testarudo") $(Test-Path "$([Environment]::GetFolderPath('Desktop'))\Testarudo.lnk") $(Test-Path HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Testarudo)"
