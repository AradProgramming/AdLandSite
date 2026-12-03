param([string]$ArchivePath = (Join-Path $env:USERPROFILE 'Downloads\AdLand-Product-Source-Intake-2026-12-02.zip'))
$ErrorActionPreference = 'Stop'
$root = 'D:\AdLand'
$work = Join-Path $env:TEMP ('AdLand-Intake-' + [guid]::NewGuid().ToString('N'))
$expanded = Join-Path $work 'package'
$report = Join-Path $root '05_Documentation\QA\product-source-intake-import.json'
function Assert-SafeZip([string]$zipPath,[string]$dest) {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $prefix = [IO.Path]::GetFullPath($dest).TrimEnd('\') + '\'
  $z = [IO.Compression.ZipFile]::OpenRead($zipPath)
  try {
    foreach($e in $z.Entries) {
      $p = [IO.Path]::GetFullPath([IO.Path]::Combine($dest,$e.FullName))
      if(-not $p.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)){throw "Unsafe ZIP path: $($e.FullName)"}
      if((($e.ExternalAttributes -shr 16) -band 0xF000) -eq 0xA000){throw "ZIP symlink blocked: $($e.FullName)"}
    }
  } finally {$z.Dispose()}
}
function Copy-NoClobber([string]$src,[string]$dst) {
  New-Item -ItemType Directory -Force -Path (Split-Path $dst -Parent) | Out-Null
  if(Test-Path -LiteralPath $dst) {
    if((Get-FileHash $src -Algorithm SHA256).Hash -eq (Get-FileHash $dst -Algorithm SHA256).Hash){return 'already-present-identical'}
    throw "Refusing to overwrite different file: $dst"
  }
  Copy-Item -LiteralPath $src -Destination $dst
  return 'copied'
}
if(-not (Test-Path -LiteralPath $ArchivePath -PathType Leaf)){throw "Download the intake ZIP to Downloads first: $ArchivePath"}
New-Item -ItemType Directory -Force -Path $work,$expanded | Out-Null
try {
  Assert-SafeZip $ArchivePath $expanded
  Expand-Archive -LiteralPath $ArchivePath -DestinationPath $expanded
  $manifest = Get-Content (Join-Path $expanded 'source-intake-manifest.json') -Raw | ConvertFrom-Json
  $results = @()
  foreach($item in $manifest.files) {
    $z = Join-Path $expanded $item.name
    if(-not (Test-Path -LiteralPath $z)){throw "Missing archive: $($item.name)"}
    $f = Get-Item $z
    $sha = (Get-FileHash $z -Algorithm SHA256).Hash.ToLowerInvariant()
    if($f.Length -ne [int64]$item.size_bytes -or $sha -ne $item.sha256.ToLowerInvariant()){throw "Integrity failure: $($item.name)"}
    if($item.name -eq 'AdLand-Meet.zip'){$product='AdLand-Meet'}else{$product='Face2Face'}
    $base = Join-Path $root ("02_Products\Desktop-Apps\"+$product)
    $raw = Join-Path $base ("Source-Archives\"+$item.name)
    $copy = Copy-NoClobber $z $raw
    $extract = Join-Path $base ("Source-Intake-2026-12-02\"+[IO.Path]::GetFileNameWithoutExtension($item.name))
    if(Test-Path $extract){throw "Extraction folder exists; refusing overwrite: $extract"}
    New-Item -ItemType Directory -Force -Path $extract | Out-Null
    Assert-SafeZip $z $extract
    Expand-Archive -LiteralPath $z -DestinationPath $extract
    $results += [pscustomobject]@{name=$item.name;bytes=$f.Length;sha256=$sha;archive_copy=$copy;extracted_to=$extract;status='verified-and-imported'}
  }
  $intake = Join-Path $root '02_Products\Source-Intake\2026-12-02'
  $outerCopy = Copy-NoClobber $ArchivePath (Join-Path $intake (Split-Path $ArchivePath -Leaf))
  $out = [ordered]@{imported_at=(Get-Date).ToUniversalTime().ToString('o');source_bundle_copy=$outerCopy;archives=$results;code_executed=$false;builds_run=$false;note='ZIPs hash-verified and extracted; no project code executed.'}
  New-Item -ItemType Directory -Force -Path (Split-Path $report -Parent) | Out-Null
  $out | ConvertTo-Json -Depth 7 | Set-Content $report -Encoding UTF8
  Write-Output "IMPORT_REPORT=$report"
  Write-Output "IMPORTED=$($results.Count)"
} finally {if(Test-Path $work){Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue}}
