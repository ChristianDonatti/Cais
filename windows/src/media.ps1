# Ponte entre o Links Úteis e o controle de mídia do Windows (o mesmo das teclas de volume).
# Escreve uma linha JSON por atualização e recebe comandos pela entrada padrão.
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch {}

function Emit($obj) {
  [Console]::Out.WriteLine(($obj | ConvertTo-Json -Compress -Depth 3))
  [Console]::Out.Flush()
}

try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
  $null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
} catch {
  Emit @{ t = 'error'; msg = 'winrt' }
  exit 2
}

$asTaskOp = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1

function Await($op, [Type]$type) {
  $task = $asTaskOp.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $task.Wait(4000)) { return $null }
  return $task.Result
}

$mgrType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]
$propsType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties]
$mgr = $null
try { $mgr = Await ($mgrType::RequestAsync()) $mgrType } catch {}
if ($null -eq $mgr) { Emit @{ t = 'error'; msg = 'manager' }; exit 3 }

function ReadArt($props) {
  try {
    $ref = $props.Thumbnail
    if ($null -eq $ref) { return '' }
    $stream = Await ($ref.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
    if ($null -eq $stream) { return '' }
    if ($stream.Size -eq 0 -or $stream.Size -gt 4000000) { $stream.Dispose(); return '' }
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $null = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[] $size
    $reader.ReadBytes($bytes)
    $reader.Dispose()
    $stream.Dispose()
    $mime = 'image/jpeg'
    if ($bytes.Length -gt 3 -and $bytes[0] -eq 0x89) { $mime = 'image/png' }
    return 'data:' + $mime + ';base64,' + [Convert]::ToBase64String($bytes)
  } catch { return '' }
}

function Run([string]$cmd) {
  $s = $mgr.GetCurrentSession()
  if ($null -eq $s) { return }
  $parts = $cmd.Split(' ')
  switch ($parts[0]) {
    'toggle' { $null = Await ($s.TryTogglePlayPauseAsync()) ([bool]) }
    'play'   { $null = Await ($s.TryPlayAsync()) ([bool]) }
    'pause'  { $null = Await ($s.TryPauseAsync()) ([bool]) }
    'next'   { $null = Await ($s.TrySkipNextAsync()) ([bool]) }
    'prev'   { $null = Await ($s.TrySkipPreviousAsync()) ([bool]) }
    'seek'   {
      $ticks = [long]([double]::Parse($parts[1], [Globalization.CultureInfo]::InvariantCulture) * 10000000)
      $null = Await ($s.TryChangePlaybackPositionAsync($ticks)) ([bool])
    }
  }
}

# Leitura da entrada sem travar o laço (StreamReader de verdade, não o leitor sincronizado do console).
$stdin = New-Object System.IO.StreamReader([Console]::OpenStandardInput(), (New-Object System.Text.UTF8Encoding($false)))
$readTask = $stdin.ReadLineAsync()
$lastKey = ''
$lastSent = ''
$tick = 0

while ($true) {
  if ($readTask.IsCompleted) {
    $line = $null
    try { $line = $readTask.Result } catch {}
    if ($null -eq $line) { break }
    try { Run $line.Trim() } catch {}
    $readTask = $stdin.ReadLineAsync()
    $tick = 0
    Start-Sleep -Milliseconds 150
  }
  try {
    $s = $mgr.GetCurrentSession()
    if ($null -eq $s) {
      $state = @{ t = 'state'; has = $false }
      $lastKey = ''
    } else {
      $info = $s.GetPlaybackInfo()
      $tl = $s.GetTimelineProperties()
      $props = Await ($s.TryGetMediaPropertiesAsync()) $propsType
      $status = [string]$info.PlaybackStatus
      $pos = $tl.Position.TotalSeconds
      if ($status -eq 'Playing' -and $tl.LastUpdatedTime.Year -gt 2000) {
        $pos = $pos + ([DateTimeOffset]::Now - $tl.LastUpdatedTime).TotalSeconds
      }
      $dur = ($tl.EndTime - $tl.StartTime).TotalSeconds
      $title = ''; $artist = ''; $album = ''
      if ($null -ne $props) { $title = [string]$props.Title; $artist = [string]$props.Artist; $album = [string]$props.AlbumTitle }
      $app = [string]$s.SourceAppUserModelId
      $key = "$app|$title|$artist"
      if ($key -ne $lastKey -and $null -ne $props) {
        $lastKey = $key
        Emit @{ t = 'art'; key = $key; data = (ReadArt $props) }
      }
      $state = @{
        t = 'state'; has = $true; key = $key; app = $app; title = $title; artist = $artist; album = $album; status = $status
        pos = [math]::Round([math]::Max(0, $pos), 1); dur = [math]::Round([math]::Max(0, $dur), 1)
        canNext = [bool]$info.Controls.IsNextEnabled; canPrev = [bool]$info.Controls.IsPreviousEnabled
        canSeek = [bool]$info.Controls.IsPlaybackPositionEnabled
      }
    }
    $json = $state | ConvertTo-Json -Compress
    if ($json -ne $lastSent -or ($tick % 6) -eq 0) {
      [Console]::Out.WriteLine($json)
      [Console]::Out.Flush()
      $lastSent = $json
    }
  } catch {}
  $tick++
  Start-Sleep -Milliseconds 800
}
