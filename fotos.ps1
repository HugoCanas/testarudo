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
(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 3; Foto '4-escritorio'
Start-Process 'ms-settings:appsfeatures'; Start-Sleep 12; Foto '5-aplicaciones'
Get-ChildItem "$env:LOCALAPPDATA\Programs\Testarudo", "$env:LOCALAPPDATA\testarudo" -ErrorAction SilentlyContinue | Select-Object FullName
(New-Object -ComObject Shell.Application).MinimizeAll(); explorer.exe "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Testarudo\Desinstalar Testarudo.lnk"; Start-Sleep 10; Foto '6-quitar'
