param(
  [string]$DocxPath = (Join-Path $PSScriptRoot '..\paper\supplementary-material.docx'),
  [string]$OutputPath = (Join-Path $PSScriptRoot '..\data\raw\table_s1_soil_properties.csv')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

$resolvedDocx = [System.IO.Path]::GetFullPath($DocxPath)
$resolvedOutput = [System.IO.Path]::GetFullPath($OutputPath)
$zip = [System.IO.Compression.ZipFile]::OpenRead($resolvedDocx)

try {
  $entry = $zip.GetEntry('word/document.xml')
  $reader = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
  [xml]$document = $reader.ReadToEnd()
  $reader.Close()

  $table = $document.SelectNodes('//*[local-name()="tbl"]')[0]
  $rows = $table.SelectNodes('./*[local-name()="tr"]')
  $headers = @(
    'sample',
    'ph_mean','ph_sd',
    'som_g_kg_mean','som_g_kg_sd',
    'tn_g_kg_mean','tn_g_kg_sd',
    'tp_g_kg_mean','tp_g_kg_sd',
    'nh4_n_mg_kg_mean','nh4_n_mg_kg_sd',
    'no3_n_mg_kg_mean','no3_n_mg_kg_sd',
    'ap_mg_kg_mean','ap_mg_kg_sd',
    'cec_cmol_kg_mean','cec_cmol_kg_sd',
    'silt_clay_pct_mean','silt_clay_pct_sd'
  )

  $outputRows = New-Object System.Collections.Generic.List[string]
  $outputRows.Add(($headers -join ','))

  for ($rowIndex = 1; $rowIndex -lt $rows.Count; $rowIndex++) {
    $cells = $rows[$rowIndex].SelectNodes('./*[local-name()="tc"]')
    $values = foreach ($cell in $cells) {
      $texts = $cell.SelectNodes('.//*[local-name()="t"]')
      (((($texts | ForEach-Object { $_.InnerText }) -join '') -replace '\s+', ' ').Trim())
    }

    $output = @($values[0])
    for ($cellIndex = 1; $cellIndex -lt $values.Count; $cellIndex++) {
      if ($values[$cellIndex] -notmatch '^([0-9.]+)\s*±\s*([0-9.]+)$') {
        throw "Cannot parse Table S1 cell: $($values[$cellIndex])"
      }
      $output += $Matches[1]
      $output += $Matches[2]
    }
    $outputRows.Add(($output -join ','))
  }
} finally {
  $zip.Dispose()
}

$outputDirectory = [System.IO.Path]::GetDirectoryName($resolvedOutput)
if (-not (Test-Path -LiteralPath $outputDirectory)) {
  New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
}
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllLines($resolvedOutput, $outputRows, $utf8)
Write-Output "Wrote $($outputRows.Count - 1) samples to $resolvedOutput"
