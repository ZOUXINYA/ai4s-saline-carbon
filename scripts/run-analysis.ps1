param(
  [string]$ProjectRoot = ([System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))),
  [string]$BrowserPath = '',
  [int]$TimeoutSeconds = 40
)

$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)

& (Join-Path $PSScriptRoot 'build-dataset.ps1') -ProjectRoot $ProjectRoot

if (-not $BrowserPath) {
  $candidates = @(
    'C:\Program Files\Google\Chrome\Application\chrome.exe',
    'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    'C:\Program Files\Microsoft\Edge\Application\msedge.exe'
  )
  $BrowserPath = $candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
}
if (-not $BrowserPath -or -not (Test-Path -LiteralPath $BrowserPath)) {
  throw 'No supported Chromium browser found. Pass -BrowserPath explicitly.'
}

$rootFull = [System.IO.Path]::GetFullPath($ProjectRoot).TrimEnd('\')
$pagePath = Join-Path $ProjectRoot 'analysis\run-analysis.html'
$pageUri = ([System.Uri]$pagePath).AbsoluteUri
$profileDir = Join-Path $env:TEMP ('maom-analysis-cdp-' + $PID)
New-Item -ItemType Directory -Path $profileDir -Force | Out-Null

$browserArgs = @(
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--remote-debugging-port=0',
  ('--user-data-dir=' + $profileDir),
  '--window-size=1280,900',
  $pageUri
)
$browser = Start-Process -FilePath $BrowserPath -ArgumentList $browserArgs -PassThru -WindowStyle Hidden

function Receive-WebSocketText([System.Net.WebSockets.ClientWebSocket]$Socket) {
  $buffer = New-Object byte[] 65536
  $segment = New-Object 'System.ArraySegment[byte]' -ArgumentList @(,$buffer)
  $stream = New-Object System.IO.MemoryStream
  while ($true) {
    $result = $Socket.ReceiveAsync($segment, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
    if ($result.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) { return $null }
    $stream.Write($buffer, 0, $result.Count)
    if ($result.EndOfMessage) {
      $message = [System.Text.Encoding]::UTF8.GetString($stream.ToArray())
      $stream.SetLength(0)
      return $message
    }
  }
}

$payload = $null
try {
  $portFile = Join-Path $profileDir 'DevToolsActivePort'
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  while (-not (Test-Path -LiteralPath $portFile) -and (Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 100
  }
  if (-not (Test-Path -LiteralPath $portFile)) { throw 'Browser did not expose a DevTools port.' }
  Start-Sleep -Milliseconds 350
  $portLines = Get-Content -LiteralPath $portFile
  $port = [int]$portLines[0]

  $targets = $null
  while (-not $targets -and (Get-Date) -lt $deadline) {
    try {
      $targets = Invoke-RestMethod -Uri ('http://127.0.0.1:' + $port + '/json/list') -TimeoutSec 3
    } catch {
      Start-Sleep -Milliseconds 200
    }
  }
  $target = $targets | Where-Object { $_.type -eq 'page' -and $_.url -like '*run-analysis.html*' } | Select-Object -First 1
  if (-not $target) {
    $target = $targets | Where-Object { $_.type -eq 'page' } | Select-Object -First 1
  }
  if (-not $target -or -not $target.webSocketDebuggerUrl) { throw 'Analysis page target was not found in the browser.' }

  $socket = New-Object System.Net.WebSockets.ClientWebSocket
  $null = $socket.ConnectAsync([System.Uri]$target.webSocketDebuggerUrl, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
  try {
    $expression = "document.getElementById('analysis-output') ? document.getElementById('analysis-output').textContent : ''"
    $evaluate = @{
      id = 1
      method = 'Runtime.evaluate'
      params = @{
        expression = $expression
        returnByValue = $true
        awaitPromise = $true
      }
    } | ConvertTo-Json -Depth 6 -Compress
    $requestBytes = [System.Text.Encoding]::UTF8.GetBytes($evaluate)
    $requestSegment = New-Object 'System.ArraySegment[byte]' -ArgumentList @(,$requestBytes)
    $null = $socket.SendAsync($requestSegment, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()

    $resultJson = $null
    while (-not $resultJson -and (Get-Date) -lt $deadline) {
      $message = Receive-WebSocketText $socket
      if ($null -eq $message) { break }
      try { $parsed = $message | ConvertFrom-Json } catch { continue }
      if ($parsed.id -eq 1) {
        if ($parsed.result.exceptionDetails) { throw ('Browser evaluation failed: ' + $parsed.result.exceptionDetails.text) }
        $resultJson = [string]$parsed.result.result.value
      }
    }
    if (-not $resultJson) { throw 'Analysis page returned an empty result. Check analysis runner errors.' }
    $payload = $resultJson | ConvertFrom-Json
  } finally {
    try {
      if ($socket.State -eq [System.Net.WebSockets.WebSocketState]::Open) {
        $null = $socket.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
      }
    } catch {}
    $socket.Dispose()
  }
} finally {
  if ($browser -and -not $browser.HasExited) {
    try { Stop-Process -Id $browser.Id -Force } catch {}
  }
}

if ($payload.PSObject.Properties.Name -contains 'error' -and $payload.error) {
  throw ('Analysis runner failed: ' + $payload.error)
}

$written = New-Object System.Collections.Generic.List[object]
foreach ($property in $payload.files.PSObject.Properties) {
  $relative = $property.Name -replace '/', '\'
  $target = [System.IO.Path]::GetFullPath((Join-Path $ProjectRoot $relative))
  if (-not $target.StartsWith($rootFull + '\', [System.StringComparison]::OrdinalIgnoreCase)) {
    throw ('Refusing to write outside project root: ' + $property.Name)
  }
  $parent = [System.IO.Path]::GetDirectoryName($target)
  if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
  $content = [string]$property.Value
  [System.IO.File]::WriteAllText($target, $content, $utf8)
  $written.Add([ordered]@{
    path = $property.Name
    bytes = $utf8.GetByteCount($content)
    sha256 = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
  })
}

$manifestDir = Join-Path $ProjectRoot 'logs'
if (-not (Test-Path -LiteralPath $manifestDir)) { New-Item -ItemType Directory -Path $manifestDir -Force | Out-Null }
$manifest = [ordered]@{
  runAt = (Get-Date).ToString('o')
  workflow = 'skills/saline-maom-repro/SKILL.md'
  runner = 'analysis/run-analysis.html'
  browser = $BrowserPath
  summary = $payload.summary
  files = $written
}
[System.IO.File]::WriteAllText((Join-Path $manifestDir 'run-manifest.json'), ($manifest | ConvertTo-Json -Depth 10), $utf8)

Write-Output ('ANALYSIS_OK: wrote ' + $written.Count + ' files')
Write-Output ('SUMMARY: n=' + $payload.summary.n + ', correlations=' + $payload.summary.correlations + ', raw p<0.05=' + $payload.summary.rawSignificant + ', BH q<0.05=' + $payload.summary.fdrSignificant + ', sign consistency=' + $payload.summary.signAuditConsistent + '/' + $payload.summary.signAuditTotal)
