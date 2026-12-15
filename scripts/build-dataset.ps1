param(
  [string]$ProjectRoot = ([System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')))
)

$ErrorActionPreference = 'Stop'
$rawDir = Join-Path $ProjectRoot 'data\raw'
$processedDir = Join-Path $ProjectRoot 'data\processed'
if (-not (Test-Path -LiteralPath $processedDir)) {
  New-Item -ItemType Directory -Path $processedDir -Force | Out-Null
}

$bundle = [ordered]@{
  sourceFiles = [ordered]@{
    table1 = 'data/raw/table1_salt_ions.csv'
    tableS1 = 'data/raw/table_s1_soil_properties.csv'
    tableS2 = 'data/raw/table_s2_collinearity.csv'
    tableS3 = 'data/raw/table_s3_r2_upper.csv'
    paperReported = 'data/raw/paper_reported_statistics.csv'
  }
  table1 = @(Import-Csv -LiteralPath (Join-Path $rawDir 'table1_salt_ions.csv'))
  tableS1 = @(Import-Csv -LiteralPath (Join-Path $rawDir 'table_s1_soil_properties.csv'))
  tableS2 = @(Import-Csv -LiteralPath (Join-Path $rawDir 'table_s2_collinearity.csv'))
  tableS3 = @(Import-Csv -LiteralPath (Join-Path $rawDir 'table_s3_r2_upper.csv'))
  paperReported = @(Import-Csv -LiteralPath (Join-Path $rawDir 'paper_reported_statistics.csv'))
}

$json = $bundle | ConvertTo-Json -Depth 8 -Compress
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $processedDir 'input-datasets.json'), $json, $utf8)
[System.IO.File]::WriteAllText((Join-Path $processedDir 'datasets.js'), ('window.SALINE_DATASETS = ' + $json + ';'), $utf8)

Write-Output "Bundled $($bundle.table1.Count) Table 1 rows, $($bundle.tableS1.Count) Table S1 rows, $($bundle.tableS2.Count) Table S2 rows, $($bundle.tableS3.Count) Table S3 rows and $($bundle.paperReported.Count) reported statistics."
