# Instala Testarudo en Windows, lo pone al día o lo quita. Lo abre «Instalar Testarudo.cmd», con doble clic. No pide permisos de administrador y no toca nada de las demás personas del ordenador.
#   instala.ps1 [-Si] [-SinAbrir] [-Idioma es|en]     instala, o pone al día lo que haya
#   instala.ps1 -Quita [-Si]                          lo quita y deja los datos de la persona
# El programa va entero en «Programs\Testarudo\programa», con su propio Node. Lo de la persona nunca está ahí: sus datos van en %LOCALAPPDATA%\testarudo (MIO en ajustes.mjs) y lo que hace, en la carpeta «testarudo» de su usuario.
# Lo nuevo se prepara al lado, se prueba y se cambia de una vez por lo de antes: si algo falla, sigue estando lo que había.
# Este archivo va en UTF-8 con BOM: sin él, el PowerShell que trae Windows lee mal los acentos. Y dentro de "…" no puede haber “ ”, que para PowerShell son comillas.
param([switch]$Si, [switch]$Quita, [switch]$SinAbrir, [switch]$NodeSuyo, [string]$Idioma, [string]$DeNode = 'https://nodejs.org/dist/latest-v24.x')
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
if (-not $Idioma) { $Idioma = if ($env:TESTARUDO_IDIOMA) { $env:TESTARUDO_IDIOMA } else { (Get-UICulture).Name } }
$EnEspanol = $Idioma -match '^(es|ca|gl|eu)\b'
function T($uno, $otro) { if ($EnEspanol) { $uno } else { $otro } }
function Dime($texto) { Write-Host "  $texto" }
function Acaba($codigo) { if (-not $Si) { Write-Host; Read-Host (T '  Pulsa Intro para cerrar esta ventana' '  Press Enter to close this window') | Out-Null }; exit $codigo }
if ($ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage') { Dime (T 'Este ordenador solo deja instalar lo que apruebe quien lo administra, como pasa en muchas empresas y colegios. Pídeselo a esa persona.' 'This computer only allows installing what its administrator approves, as in many companies and schools. Ask that person.'); Acaba 2 }
try { [Console]::OutputEncoding = New-Object Text.UTF8Encoding $false } catch { } # sin ventana no hace falta
[Environment]::CurrentDirectory = $env:USERPROFILE; Set-Location -LiteralPath $env:USERPROFILE # una carpeta en la que está un programa no se puede cambiar de nombre

$Base = Join-Path $env:LOCALAPPDATA 'Programs\Testarudo'; $Programa = "$Base\programa"; $Nuevo = "$Base\nuevo"; $Antes = "$Base\antes"; $Apuntes = "$Base\instalacion.txt"
$Origen = Split-Path $PSScriptRoot; $Suya = Join-Path $env:USERPROFILE 'testarudo'; $Datos = Join-Path $env:LOCALAPPDATA 'testarudo'; $Tarea = 'testarudo-avisos' # la de reloj.mjs
$Clave = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Testarudo'; $Menu = Join-Path ([Environment]::GetFolderPath('Programs', 'DoNotVerify')) 'Testarudo'; $Icono = Join-Path ([Environment]::GetFolderPath('DesktopDirectory', 'DoNotVerify')) 'Testarudo.lnk'
$PowerShell = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"

function Hay($ruta) { Test-Path -LiteralPath $ruta }
function Borra($ruta) { for ($i = 0; Hay $ruta; $i++) { try { Remove-Item -LiteralPath $ruta -Recurse -Force } catch { if ($i -ge 10) { throw }; Start-Sleep -Milliseconds 500 } } } # el antivirus a veces lo tiene cogido un momento
function Pregunta($texto) { if ($Si) { return $true }; Write-Host; (Read-Host "  $texto") -match '^\s*(s|si|sí|y|yes)\s*$' }
<# Lo que está en marcha desde aquí: se reconoce porque usa el Node de esta carpeta. #>
function EnMarcha { @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith("$Base\", [StringComparison]::OrdinalIgnoreCase) }) }
function Para { foreach ($p in EnMarcha) { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } }
<# Primero se le pide que se cierre él, que deja todo en su sitio. Lo que siga, se para. #>
function Cierra { if (-not (EnMarcha)) { return $false }; if (Hay "$Programa\casa.mjs") { Corre "$Programa\node\node.exe" "$Programa\casa.mjs" '--cierra' | Out-Null; for ($i = 0; $i -lt 10 -and (EnMarcha); $i++) { Start-Sleep -Milliseconds 300 } }; Para; $true }
<# Cambia de nombre una carpeta. Si justo entonces arranca algo de dentro (la tarea que mira los avisos), se para y se vuelve a probar. #>
function Mueve($de, $a) { for ($i = 0; ; $i++) { try { [IO.Directory]::Move($de, $a); return } catch { if ($i -ge 40) { throw }; Para; Start-Sleep -Milliseconds 500 } } }
<# Un programa de los de terminal: lo que dice va a los apuntes, y devuelve si ha ido bien. #>
function Corre($exe) { $ErrorActionPreference = 'Continue'; & $exe @args 2>&1 | ForEach-Object { "$_" } | Out-File -LiteralPath $Apuntes -Append -Encoding utf8; $LASTEXITCODE -eq 0 }

<# Lo que no se copia: lo del proyecto que no hace falta para usarlo, y lo de la persona, que es justo lo que .gitignore deja fuera. #>
function DeLaPersona($carpeta) { if (Hay "$carpeta\.gitignore") { Get-Content -LiteralPath "$carpeta\.gitignore" -Encoding UTF8 | ForEach-Object { $_.Trim().TrimEnd('/').Replace('/', '\') } | Where-Object { $_ -and $_ -notlike '#*' } } }
function Sobra($ruta, $lista) { $solo = Split-Path $ruta -Leaf; foreach ($x in $lista) { if ($ruta -like $x -or ($x -notlike '*\*' -and $solo -like $x)) { return $true } }; $false }
function Copia($de, $a, $no = @(), $van = '') {
  [IO.Directory]::CreateDirectory($a) | Out-Null
  foreach ($x in Get-ChildItem -LiteralPath $de -Force) { $ruta = "$van$($x.Name)"; if (Sobra $ruta $no) { continue }; if ($x.PSIsContainer) { Copia $x.FullName "$a\$($x.Name)" $no "$ruta\" } else { [IO.File]::Copy($x.FullName, "$a\$($x.Name)", $true) } }
}
<# Las herramientas de clase (LEEME.md) guardan al lado del programa. Antes de tirar una versión se saca lo que la persona tenga ahí. #>
function Rescata($de, $a) {
  $lista = @(DeLaPersona $de | Where-Object { $_ -notin 'node_modules', 'ajustes.json', '__pycache__' -and $_ -notlike '*\*' })
  foreach ($x in Get-ChildItem -LiteralPath $de -Force) { if (-not (Sobra $x.Name $lista)) { continue }; [IO.Directory]::CreateDirectory($a) | Out-Null; $va = "$a\$($x.Name)"; for ($i = 2; Hay $va; $i++) { $va = "$a\$($x.BaseName)-$i$($x.Extension)" }; Move-Item -LiteralPath $x.FullName -Destination $va }
}

<# Descarga un archivo entero, o falla: si se corta a la mitad, se prueba otra vez desde el principio. #>
function Baja($url, $a) {
  for ($vez = 1; ; $vez++) {
    $r = $null; $de = $null; $f = $null
    try {
      $q = [Net.WebRequest]::Create($url); $q.Timeout = 30000; $q.ReadWriteTimeout = 60000; if ($q.Proxy) { $q.Proxy.Credentials = [Net.CredentialCache]::DefaultNetworkCredentials }
      $r = $q.GetResponse(); $total = $r.ContentLength; $de = $r.GetResponseStream(); $f = [IO.File]::Create($a); $trozo = New-Object byte[] 262144; $van = 0; $dicho = -10
      while (($n = $de.Read($trozo, 0, $trozo.Length)) -gt 0) { $f.Write($trozo, 0, $n); $van += $n; if ($total -gt 5MB -and ($p = [int][Math]::Floor(100 * $van / $total)) -ge $dicho + 10) { $dicho = $p - $p % 10; Dime "    $dicho %" } }
      if ($total -gt 0 -and $van -ne $total) { throw (T 'la descarga se ha cortado' 'the download was cut off') }; return
    } catch { if ($vez -ge 3) { throw ((T 'No he podido descargar {0}: {1}. Comprueba que tienes Internet y vuelve a probar.' 'I could not download {0}: {1}. Check your Internet connection and try again.') -f $url, $_.Exception.GetBaseException().Message.Trim().TrimEnd('.')) } }
    finally { foreach ($x in $f, $de, $r) { if ($x) { $x.Dispose() } } }
    Start-Sleep -Seconds 2
  }
}
<# Los datos de un Node, si vale: 22 o más nuevo y con su npm. Se pregunta a él mismo dónde está de verdad, porque nvm, Volta y otros ponen delante un atajo. #>
function DatosDe($exe) {
  if (-not $exe -or -not (Hay $exe)) { return }; $dice = try { & $exe -p "[process.versions.node,process.arch,fs.realpathSync(process.execPath)].join('|')" 2>$null } catch { }
  if ("$dice" -notmatch '^(\d+\.\d+\.\d+)\|(x64|arm64)\|(.+)$') { return }; $x = @{ version = [version]$Matches[1]; exe = $Matches[3]; npm = "$(Split-Path $Matches[3])\node_modules\npm" }
  if ($x.version.Major -ge 22 -and (Hay "$($x.npm)\bin\npm-cli.js")) { $x }
}
<# Pone en $a un Node: una copia del más nuevo que haya en el ordenador o, si no hay, el de nodejs.org. Es una copia para que Testarudo siga abriéndose aunque la persona quite o cambie el suyo. #>
function PonNode($a) {
  $sitios = @(); if (-not $NodeSuyo) { $sitios = @(Get-Command node.exe -All -CommandType Application -ErrorAction SilentlyContinue | ForEach-Object { $_.Source }) + "$env:ProgramFiles\nodejs\node.exe", "$env:LOCALAPPDATA\Programs\nodejs\node.exe", "$env:USERPROFILE\scoop\apps\nodejs-lts\current\node.exe", "$env:USERPROFILE\scoop\apps\nodejs\current\node.exe" }
  $hay = @($sitios + "$Programa\node\node.exe" | Select-Object -Unique | ForEach-Object { DatosDe $_ }) | Sort-Object { $_.version } -Descending | Select-Object -First 1
  if ($hay -and -not $hay.exe.StartsWith("$Base\", [StringComparison]::OrdinalIgnoreCase)) {
    Dime ((T 'Uso el Node {0} que ya tienes.' 'Using Node {0}, which you already have.') -f $hay.version); [IO.Directory]::CreateDirectory($a) | Out-Null; [IO.File]::Copy($hay.exe, "$a\node.exe"); Copia $hay.npm "$a\node_modules\npm"; if (DatosDe "$a\node.exe") { return }; Borra $a # el de algunos programas no funciona fuera de su sitio
  }
  $tipo = switch ("$env:PROCESSOR_ARCHITEW6432$env:PROCESSOR_ARCHITECTURE") { { $_ -like '*ARM64*' } { 'arm64'; break } { $_ -like '*AMD64*' } { 'x64'; break } default { throw (T 'Este Windows es de 32 bits, y Testarudo necesita uno de 64.' 'This is a 32-bit Windows, and Testarudo needs a 64-bit one.') } }
  $zip = "$Nuevo\node.zip"; $sumas = "$Nuevo\sumas.txt"; [IO.Directory]::CreateDirectory($Nuevo) | Out-Null; $mio = if ($hay -and $hay.exe.StartsWith("$Base\", [StringComparison]::OrdinalIgnoreCase)) { $hay }
  try {
    Baja "$DeNode/SHASUMS256.txt" $sumas; if ([IO.File]::ReadAllText($sumas) -notmatch "(?m)^([0-9a-f]{64})\s+(node-v([\d.]+)-win-$tipo\.zip)\s*$") { throw (T 'En nodejs.org no encuentro el Node para este ordenador.' 'I cannot find the Node for this computer on nodejs.org.') }
    $suma = $Matches[1]; $nombre = $Matches[2]; $version = [version]$Matches[3]
    if (-not $mio -or $version -gt $mio.version) {
      Dime ((T 'Descargo Node {0} de nodejs.org, su web oficial (unos 35 MB)...' 'Downloading Node {0} from nodejs.org, its official website (about 35 MB)...') -f $version); Baja "$DeNode/$nombre" $zip
      if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $suma) { throw (T 'Lo que ha llegado no es igual que lo que publica nodejs.org, así que no lo uso. Vuelve a probar dentro de un rato.' 'What arrived is not the same as what nodejs.org publishes, so I will not use it. Try again later.') }
      Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($zip)
      try { foreach ($x in $z.Entries) { if ($x.FullName -notmatch '^[^/\\]+/(node\.exe|LICENSE|node_modules/npm/.*[^/])$' -or $x.FullName -match '\.\.[/\\]') { continue }; $va = Join-Path $a $Matches[1].Replace('/', '\'); [IO.Directory]::CreateDirectory((Split-Path $va)) | Out-Null; [IO.Compression.ZipFileExtensions]::ExtractToFile($x, $va, $true) } } finally { $z.Dispose() }
      if (-not (DatosDe "$a\node.exe")) { throw (T 'El Node descargado no funciona en este ordenador.' 'The downloaded Node does not work on this computer.') }; return
    }
  } catch { if (-not $mio) { throw } } # con el que ya tiene Testarudo basta: se pondrá al día otra vez
  finally { foreach ($x in $zip, $sumas) { if (Hay $x) { Borra $x } } }
  Copia (Split-Path $mio.exe) $a
}

<# Un acceso directo. Se hace desde el Explorador, y no con WScript.Shell, porque ese no sabe con los nombres de otros alfabetos. #>
function Acceso($archivo, $abre, $con, $dice) {
  [IO.Directory]::CreateDirectory((Split-Path $archivo)) | Out-Null; [IO.File]::WriteAllBytes($archivo, (New-Object byte[] 0))
  $l = (New-Object -ComObject Shell.Application).NameSpace((Split-Path $archivo)).ParseName((Split-Path $archivo -Leaf)).GetLink; $l.Path = $abre; $l.Arguments = $con; $l.WorkingDirectory = $env:USERPROFILE; $l.Description = $dice; $l.SetIconLocation("$Programa\windows\testarudo.ico", 0); $l.Save()
}
function PonAccesos($iconoTambien) {
  $conhost = "$env:SystemRoot\System32\conhost.exe"; $casa = "--headless `"$Programa\node\node.exe`" `"$Programa\casa.mjs`"" # sin ventana negra, como la tarea de reloj.mjs
  if (Hay $Menu) { Get-ChildItem -LiteralPath $Menu -Filter *.lnk | Remove-Item -Force }
  foreach ($x in @("$Menu\Testarudo.lnk") + $(if ($iconoTambien) { $Icono })) { Acceso $x $conhost "$casa --sin-ventana" (T 'Abre la página de Testarudo' 'Opens the Testarudo page') }
  Acceso "$Menu\$(T 'Cerrar Testarudo' 'Close Testarudo').lnk" $conhost "$casa --cierra" (T 'Cierra Testarudo del todo' 'Closes Testarudo completely')
  Acceso "$Menu\$(T 'Desinstalar Testarudo' 'Uninstall Testarudo').lnk" $PowerShell $DeQuitar (T 'Quita Testarudo de este ordenador y deja tus datos' 'Removes Testarudo from this computer and leaves your data')
}
$DeQuitar = "-NoProfile -ExecutionPolicy Bypass -File `"$Programa\windows\instala.ps1`" -Quita"
function Apuntalo($version) { # en Configuración > Aplicaciones
  $pesa = [int]((Get-ChildItem -LiteralPath $Programa -Recurse -Force -File | Measure-Object Length -Sum).Sum / 1KB); New-Item $Clave -Force | Out-Null
  foreach ($x in @{ DisplayName = 'Testarudo'; DisplayVersion = $version; Publisher = 'Testarudo'; DisplayIcon = "$Programa\windows\testarudo.ico"; InstallLocation = $Base; UninstallString = "`"$PowerShell`" $DeQuitar"; QuietUninstallString = "`"$PowerShell`" $DeQuitar -Si" }.GetEnumerator()) { New-ItemProperty $Clave $x.Key -Value $x.Value -PropertyType String -Force | Out-Null }
  foreach ($x in @{ NoModify = 1; NoRepair = 1; EstimatedSize = $pesa }.GetEnumerator()) { New-ItemProperty $Clave $x.Key -Value $x.Value -PropertyType DWord -Force | Out-Null }
}
function LaTarea { Get-ScheduledTask -TaskName $Tarea -ErrorAction SilentlyContinue }
function Abre { Start-Process -FilePath "$Menu\Testarudo.lnk" }

function Instala {
  foreach ($x in 'casa.mjs', 'package.json', 'package-lock.json', 'windows\testarudo.ico') { if (-not (Hay "$Origen\$x")) { throw ((T 'En esta carpeta falta {0}. Descarga el ZIP otra vez, haz clic derecho en él, elige «Extraer todo» y abre «Instalar Testarudo» desde la carpeta que salga.' 'This folder is missing {0}. Download the ZIP again, right-click it, choose “Extract all” and open “Instalar Testarudo” from the folder you get.') -f $x) } }
  if ([Environment]::OSVersion.Version.Major -lt 10) { throw (T 'Hace falta Windows 10 o más nuevo.' 'Windows 10 or newer is needed.') }
  $version = (Get-Content -LiteralPath "$Origen\package.json" -Raw -Encoding UTF8 | ConvertFrom-Json).version; if (-not (Hay $Programa) -and (Hay $Antes)) { Mueve $Antes $Programa } # se fue la luz justo al cambiarlo
  $habia = Hay "$Programa\casa.mjs"
  if ($habia) { Dime (T 'Ya tienes Testarudo. Lo pongo al día con lo que hay en esta carpeta.' 'You already have Testarudo. I will update it with what is in this folder.'); Dime (T 'Si está abierto, se cierra un momento y se vuelve a abrir. Tus datos y tus guías no se tocan.' 'If it is open, it closes for a moment and opens again. Your data and your guides are not touched.') }
  else {
    Dime (T 'Voy a instalar Testarudo en este ordenador, solo para ti:' 'I am going to install Testarudo on this computer, only for you:'); Write-Host
    Dime (T '- Copio el programa en tu carpeta de programas:' '- I copy the program into your programs folder:'); Dime "  $Base"
    Dime (T '- Descargo de Internet lo que necesita para funcionar (menos de 100 MB).' '- I download what it needs to work from the Internet (less than 100 MB).')
    Dime (T '- Pongo un icono en el escritorio y otro en el menú Inicio.' '- I put an icon on the desktop and another one in the Start menu.'); Write-Host
    Dime (T 'No cambio nada más de Windows, y se quita desde Configuración > Aplicaciones.' 'I change nothing else in Windows, and you can remove it from Settings > Apps.')
  }
  if (-not (Pregunta (T 'Escribe S y pulsa Intro para seguir. Con cualquier otra cosa, no hago nada' 'Type Y and press Enter to go on. With anything else, I do nothing'))) { Write-Host; Dime (T 'No he hecho nada.' 'I have not done anything.'); Acaba 3 }
  Write-Host; [IO.Directory]::CreateDirectory($Base) | Out-Null; [IO.File]::WriteAllText($Apuntes, "$(Get-Date -Format s) $version $Origen`r`n"); Borra $Nuevo; if (Hay $Antes) { Rescata $Antes $Programa; Borra $Antes }
  $guarda = $env:Path, $env:NODE_OPTIONS, $env:NODE_USE_SYSTEM_CA; $abierto = $false; $script:Estaba = $habia
  try {
    $env:NODE_OPTIONS = $null; $env:NODE_USE_SYSTEM_CA = '1' # algunos antivirus miran lo que se descarga con su propio certificado, que solo conoce Windows
    PonNode "$Nuevo\node"; $node = "$Nuevo\node\node.exe"; $env:Path = "$Nuevo\node;$env:Path"
    Dime (T 'Copio el programa...' 'Copying the program...'); Copia $Origen $Nuevo (@(DeLaPersona $Origen) + '.git', '.github', '.claude', '.claude-plugin', 'node', 'nuevo', 'examen', 'fotos', '*.test.mjs', 'Instalar Testarudo.cmd')
    if (Hay "$Programa\ajustes.json") { [IO.File]::Copy("$Programa\ajustes.json", "$Nuevo\ajustes.json") } else { [IO.File]::WriteAllText("$Nuevo\ajustes.json", (@{ carpeta = $Suya } | ConvertTo-Json)) } # lo que haga se guarda fuera de aquí: ver SUYO en ajustes.mjs
    Dime (T 'Descargo las piezas que usa...' 'Downloading the parts it uses...'); Push-Location -LiteralPath $Nuevo
    try {
      if (-not (Corre $node "$Nuevo\node\node_modules\npm\bin\npm-cli.js" ci '--omit=dev' '--ignore-scripts' '--no-audit' '--no-fund' '--no-update-notifier' '--prefer-offline' '--fetch-retries=2' '--fetch-retry-maxtimeout=20000' "--cache=$Base\npm")) { throw ((T 'No he podido descargar las piezas que usa Testarudo. Comprueba que tienes Internet y vuelve a probar. Los detalles están en {0}' 'I could not download the parts Testarudo uses. Check your Internet connection and try again. The details are in {0}') -f $Apuntes) }
      if (-not (Corre $node "$Nuevo\entra.mjs" '--version') -or -not (Corre $node '--input-type=module' '-e' "import('./ajustes.mjs').then(m=>m.pide('playwright').chromium.name())")) { throw ((T 'Lo he preparado, pero no arranca, así que no lo instalo. Los detalles están en {0}' 'I prepared it, but it does not start, so I am not installing it. The details are in {0}') -f $Apuntes) }
    } finally { Pop-Location; $Host.UI.RawUI.WindowTitle = 'Testarudo' } # npm le pone el suyo
    if ($habia) { $abierto = Cierra; Mueve $Programa $Antes }
    try { Mueve $Nuevo $Programa } catch { if ($habia) { Mueve $Antes $Programa }; throw }
  } catch { try { Borra $Nuevo } catch { }; if ($abierto -and (Hay "$Menu\Testarudo.lnk")) { Abre }; throw }
  finally { $env:Path, $env:NODE_OPTIONS, $env:NODE_USE_SYSTEM_CA = $guarda }
  if ($habia) { try { Rescata $Antes $Programa; Borra $Antes } catch { Add-Content -LiteralPath $Apuntes "$_" -Encoding UTF8 } } # si algo lo tiene cogido, se tira la próxima vez
  $script:Estaba = $false; try { PonAccesos ((-not $habia) -or (Hay $Icono)); Apuntalo $version } catch { throw ((T 'El programa está puesto, pero no he podido poner sus iconos: {0}. Vuelve a abrir «Instalar Testarudo».' 'The program is in place, but I could not add its icons: {0}. Open “Instalar Testarudo” again.') -f $_.Exception.Message.Trim().TrimEnd('.')) } # si quitó el icono del escritorio, no se le vuelve a poner
  $t = LaTarea; $con = if ($t) { "$($t.Actions[0].Arguments)" } # la de los avisos, si la puso otro Testarudo (con npx, desde otra carpeta), pasa a este: el otro puede desaparecer
  if ($t -and $con -notlike '*--carpeta=*' -and $con.IndexOf("$Programa\", [StringComparison]::OrdinalIgnoreCase) -lt 0) { $era = $env:TESTARUDO_IDIOMA; if ($con -match '--idioma=(\w+)') { $env:TESTARUDO_IDIOMA = $Matches[1] }; Corre "$Programa\node\node.exe" "$Programa\avisame.mjs" '--siempre' | Out-Null; $env:TESTARUDO_IDIOMA = $era }
  Write-Host; Dime (T 'Listo. Testarudo está instalado.' 'Done. Testarudo is installed.'); Write-Host
  Dime (T '- Para abrirlo: el icono «Testarudo» del escritorio o del menú Inicio. Sale en tu navegador.' '- To open it: the “Testarudo” icon on the desktop or in the Start menu. It shows up in your browser.')
  Dime (T '- Para cerrarlo del todo: el botón «Cerrar Testarudo», abajo en su página.' '- To close it completely: the “Close Testarudo” button, at the bottom of its page.')
  Dime ((T '- Lo que hagas se guarda en {0}' '- What you do is saved in {0}') -f $Suya)
  Dime (T '- El ZIP y la carpeta que has extraído ya se pueden borrar.' '- You can now delete the ZIP and the folder you extracted.')
  if (-not $SinAbrir) { Abre }
}

function Quitalo {
  if (-not (Hay $Base) -and -not (Hay $Clave)) { Dime (T 'Testarudo no está instalado.' 'Testarudo is not installed.'); return }
  Dime (T 'Voy a quitar Testarudo de este ordenador: el programa, sus iconos y su tarea de avisos.' 'I am going to remove Testarudo from this computer: the program, its icons and its alerts task.'); Dime (T 'Tus datos y lo que has hecho con él no se borran.' 'Your data and what you have done with it are not deleted.')
  if (-not (Pregunta (T 'Escribe S y pulsa Intro para quitarlo. Con cualquier otra cosa, no hago nada' 'Type Y and press Enter to remove it. With anything else, I do nothing'))) { Write-Host; Dime (T 'No he hecho nada.' 'I have not done anything.'); Acaba 3 }
  $script:Estaba = $true; Cierra | Out-Null; if ((Hay $Programa) -and (Hay $Antes)) { Rescata $Antes $Suya; Borra $Antes }; if (Hay $Programa) { Mueve $Programa $Antes }; $script:Estaba = $false # de aquí en adelante ya no se puede usar: si no se puede apartar, no se ha tocado nada
  $t = LaTarea; if ($t -and "$($t.Actions[0].Arguments)".IndexOf("$Base\", [StringComparison]::OrdinalIgnoreCase) -ge 0) { $t | Unregister-ScheduledTask -Confirm:$false }
  foreach ($x in $Icono, $Menu, 'HKCU:\Software\Classes\AppUserModelId\Testarudo.Avisos') { if (Hay $x) { Borra $x } }; if (Hay $Antes) { Rescata $Antes $Suya }
  foreach ($x in $Antes, $Nuevo, "$Base\npm", $Apuntes) { if (Hay $x) { Borra $x } }; if ((Hay $Base) -and -not (Get-ChildItem -LiteralPath $Base -Force)) { [IO.Directory]::Delete($Base) }; if (Hay $Clave) { Remove-Item $Clave -Recurse -Force }
  Write-Host; Dime (T 'Testarudo ya no está en este ordenador.' 'Testarudo is no longer on this computer.')
  $quedan = @($Suya, $Datos | Where-Object { Hay $_ }); if ($quedan) { Write-Host; Dime (T 'Esto es tuyo y sigue aquí. Si no lo quieres, borra tú estas carpetas:' 'This is yours and it is still here. If you do not want it, delete these folders yourself:'); foreach ($x in $quedan) { Dime "  $x" } }
}

$Host.UI.RawUI.WindowTitle = 'Testarudo'; Write-Host; Dime 'TESTARUDO'; Write-Host; $Estaba = $false; $codigo = 0
$solo = New-Object Threading.Mutex $false, 'Local\testarudo-instala'; $mio = try { $solo.WaitOne(0) } catch { $true } # el otro se cerró de golpe
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072; if (-not $mio) { throw (T 'Ya hay otra ventana instalando o quitando Testarudo. Espera a que acabe.' 'Another window is already installing or removing Testarudo. Wait for it to finish.') }; if ($Quita) { Quitalo } else { Instala } } # 3072: TLS 1.2, que no todos los Windows usan sin decírselo
catch { $codigo = 2; Write-Host; Dime (T 'No ha podido ser.' 'It did not work.'); Dime $_.Exception.Message; if ($Estaba) { Dime (T 'La versión que tenías sigue en su sitio y funciona como antes.' 'The version you had is still in place and works as before.') }; if (Hay $Base) { try { Add-Content -LiteralPath $Apuntes "$($_ | Out-String)$($_.ScriptStackTrace)" -Encoding UTF8 } catch { } } }
finally { if ($mio) { $solo.ReleaseMutex() } }
Acaba $codigo
