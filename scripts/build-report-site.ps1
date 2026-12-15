param(
  [string]$ProjectRoot = ([System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')))
)

$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$docs = Join-Path $ProjectRoot 'docs'
$figureOut = Join-Path $docs 'assets\figures'
$dataOut = Join-Path $docs 'assets\data'
$downloadOut = Join-Path $docs 'assets\downloads'
foreach ($dir in @($figureOut, $dataOut, $downloadOut)) {
  if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
}
[System.IO.File]::WriteAllBytes((Join-Path $docs '.nojekyll'), [byte[]]@())

Get-ChildItem -LiteralPath (Join-Path $ProjectRoot 'results\figures') -Filter '*.svg' -File | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $figureOut $_.Name) -Force
}

$chartJsonPath = Join-Path $ProjectRoot 'results\tables\chart-data.json'
$chartJson = [System.IO.File]::ReadAllText($chartJsonPath, $utf8)
[System.IO.File]::WriteAllText((Join-Path $dataOut 'chart-data.json'), $chartJson, $utf8)
[System.IO.File]::WriteAllText((Join-Path $dataOut 'chart-data.js'), ('window.SALINE_CHART_DATA = ' + $chartJson + ';'), $utf8)

$downloads = @(
  'data\raw\table1_salt_ions.csv',
  'data\raw\table_s1_soil_properties.csv',
  'data\raw\table_s2_collinearity.csv',
  'data\raw\table_s3_r2_upper.csv',
  'data\raw\paper_reported_statistics.csv',
  'data\processed\merged_27_samples.csv',
  'results\tables\recomputed_correlations.csv',
  'results\tables\sign_consistency_audit.csv',
  'results\tables\recomputed_vif.csv',
  'results\tables\vif_comparison.csv',
  'results\tables\pca_loadings.csv',
  'results\tables\pca_variance.csv',
  'results\tables\maom_r2_ranking.csv',
  'results\tables\vpa_values.csv',
  'skills\saline-maom-repro\SKILL.md',
  'logs\skill-invocation.md'
)
foreach ($relative in $downloads) {
  $source = Join-Path $ProjectRoot $relative
  if (-not (Test-Path -LiteralPath $source)) { throw ('Missing build input: ' + $relative) }
  Copy-Item -LiteralPath $source -Destination (Join-Path $downloadOut ([System.IO.Path]::GetFileName($source))) -Force
}

Write-Output ('REPORT_ASSETS_OK: copied 5 SVG figures, chart data, and ' + $downloads.Count + ' downloads into docs/assets.')
