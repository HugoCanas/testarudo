# Los programas que hay en este ordenador, con el nombre que tienen en el menú Inicio: un renglón de JSON por cada uno.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
foreach ($x in (New-Object -ComObject Shell.Application).NameSpace('shell:AppsFolder').Items()) { @{ nombre = $x.Name; id = $x.Path } | ConvertTo-Json -Compress }
