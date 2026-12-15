param(
  [string]$ProjectRoot = ([System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))),
  [string]$BrowserPath = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $BrowserPath)) {
  $BrowserPath = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
}
$pagePath = Join-Path $ProjectRoot 'docs\index.html'
$pageUri = ([System.Uri]$pagePath).AbsoluteUri
$profileDir = Join-Path $env:TEMP ('maom-report-test-' + $PID)
New-Item -ItemType Directory -Path $profileDir -Force | Out-Null
$browser = Start-Process -FilePath $BrowserPath -ArgumentList @(
  '--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
  ('--user-data-dir=' + $profileDir), '--window-size=1440,1000', $pageUri
) -PassThru -WindowStyle Hidden

function Receive-Text([System.Net.WebSockets.ClientWebSocket]$Socket) {
  $buffer = New-Object byte[] 131072
  $segment = New-Object 'System.ArraySegment[byte]' -ArgumentList @(,$buffer)
  $stream = New-Object System.IO.MemoryStream
  while ($true) {
    $result = $Socket.ReceiveAsync($segment, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
    if ($result.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) { return $null }
    $stream.Write($buffer, 0, $result.Count)
    if ($result.EndOfMessage) { return [System.Text.Encoding]::UTF8.GetString($stream.ToArray()) }
  }
}

try {
  $deadline = (Get-Date).AddSeconds(20)
  $portFile = Join-Path $profileDir 'DevToolsActivePort'
  while (-not (Test-Path -LiteralPath $portFile) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 100 }
  if (-not (Test-Path -LiteralPath $portFile)) { throw 'No DevTools port.' }
  $port = [int](Get-Content -LiteralPath $portFile)[0]
  Start-Sleep -Milliseconds 500
  $targets = Invoke-RestMethod -Uri ('http://127.0.0.1:' + $port + '/json/list') -TimeoutSec 5
  $target = $targets | Where-Object { $_.type -eq 'page' -and $_.url -like '*docs/index.html*' } | Select-Object -First 1
  if (-not $target) { $target = $targets | Where-Object { $_.type -eq 'page' } | Select-Object -First 1 }
  $socket = New-Object System.Net.WebSockets.ClientWebSocket
  $null = $socket.ConnectAsync([System.Uri]$target.webSocketDebuggerUrl, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
  try {
    $expression = @"
(() => {
  const r = {};
  r.title = document.title;
  r.heatCells = document.querySelectorAll('.heat-cell').length;
  r.profileRows = document.querySelectorAll('.profile-row').length;
  r.vifRows = document.querySelectorAll('.vif-row').length;
  r.rankRowsInitial = document.querySelectorAll('.rank-row').length;
  r.galleryCards = document.querySelectorAll('.gallery-card').length;
  document.querySelector('[data-evidence="published"]').click();
  r.evidencePanel = document.querySelector('.switch-panel.active').dataset.evidencePanel;
  document.querySelector('#publishedToggle [data-published="vpa"]').click();
  r.publishedPanel = document.querySelector('.published-panel.active').dataset.publishedPanel;
  document.querySelector('#rankFilters [data-filter="high"]').click();
  r.rankRowsHigh = document.querySelectorAll('.rank-row').length;
  document.querySelector('#classTabs [data-class="Saline_IV"]').click();
  r.profileClass = document.querySelector('#profileClass').textContent;
  document.querySelectorAll('.mechanism-card')[2].click();
  r.mechanismActive = document.querySelector('.mechanism-card.active').dataset.mechanism;
  document.querySelector(".heat-cell[data-driver='na_g_kg'][data-soil='tn_g_kg_mean']").click();
  r.detailPairAfterClick = document.querySelector('#detailPair').textContent;
  return r;
})()
"@
    $message = @{ id = 7; method = 'Runtime.evaluate'; params = @{ expression = $expression; returnByValue = $true } } | ConvertTo-Json -Depth 6 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($message)
    $segment = New-Object 'System.ArraySegment[byte]' -ArgumentList @(,$bytes)
    $null = $socket.SendAsync($segment, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
    $response = $null
    while (-not $response) {
      $text = Receive-Text $socket
      $parsed = $text | ConvertFrom-Json
      if ($parsed.id -eq 7) { $response = $parsed.result.result.value }
    }
    $expected = @{
      heatCells = 27; profileRows = 5; vifRows = 6; rankRowsInitial = 18; galleryCards = 5;
      evidencePanel = 'published'; publishedPanel = 'vpa'; rankRowsHigh = 5; profileClass = '极重 IV'; mechanismActive = '2'
    }
    $errors = @()
    foreach ($key in $expected.Keys) {
      if ([string]$response.$key -ne [string]$expected[$key]) { $errors += ($key + ': got ' + $response.$key + ', expected ' + $expected[$key]) }
    }
    if ($response.detailPairAfterClick -ne 'Na⁺ × TN') { $errors += ('Unexpected heatmap detail after click: ' + $response.detailPairAfterClick) }
    if ($errors.Count) { throw ('Report interaction test failed: ' + ($errors -join '; ')) }

    Write-Output ('REPORT_TEST_OK: ' + ($response | ConvertTo-Json -Compress))
  } finally {
    try { $null = $socket.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [System.Threading.CancellationToken]::None).GetAwaiter().GetResult() } catch {}
    $socket.Dispose()
  }
} finally {
  if ($browser -and -not $browser.HasExited) { try { Stop-Process -Id $browser.Id -Force } catch {} }
}
