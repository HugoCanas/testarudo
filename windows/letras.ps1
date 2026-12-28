# Lee las letras de una foto con el lector que ya trae Windows, sin internet. Recibe una ruta por línea y contesta con un JSON por línea: [[{ t, c: [x, y, ancho, alto] }]], las palabras de cada renglón.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$entra = [IO.StreamReader]::new([Console]::OpenStandardInput(), [Text.UTF8Encoding]::new($false))
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$tarea = [WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetGenericArguments().Count -eq 1 -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Espera($que, $tipo) { $t = $tarea.MakeGenericMethod($tipo).Invoke($null, @($que)); $null = $t.Wait(-1); $t.Result }
$lector = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $lector) { $hay = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages | Select-Object -First 1; if ($hay) { $lector = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($hay) } }
[Console]::Out.WriteLine($(if ($lector) { "listo $($lector.RecognizerLanguage.LanguageTag)" } else { 'no hay' })); if (-not $lector) { exit }
while ($null -ne ($ruta = $entra.ReadLine())) {
  try {
    $archivo = Espera ([Windows.Storage.StorageFile]::GetFileFromPathAsync([IO.Path]::GetFullPath($ruta))) ([Windows.Storage.StorageFile]); $abierto = Espera ($archivo.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $foto = Espera ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($abierto)) ([Windows.Graphics.Imaging.BitmapDecoder]); $mapa = Espera ($foto.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $leido = Espera ($lector.RecognizeAsync($mapa)) ([Windows.Media.Ocr.OcrResult]); $abierto.Dispose()
    $sale = @($leido.Lines | ForEach-Object { , @($_.Words | ForEach-Object { @{ t = $_.Text; c = @([int]$_.BoundingRect.X, [int]$_.BoundingRect.Y, [int]$_.BoundingRect.Width, [int]$_.BoundingRect.Height) } }) })
    [Console]::Out.WriteLine((ConvertTo-Json -InputObject $sale -Compress -Depth 6))
  } catch { [Console]::Error.WriteLine("$ruta $($_.Exception.Message)"); [Console]::Out.WriteLine('[]') }
}
