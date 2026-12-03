$ErrorActionPreference = 'Stop'
$source = Join-Path $env:USERPROFILE '.ollama\models'
$target = 'D:\AdLand\03_Models\Ollama'
if (-not (Test-Path $source)) { throw "Original Ollama model store not found: $source" }
New-Item -ItemType Directory -Force -Path $target | Out-Null

# Never stop Ollama, llama-server or any other local model process.
# Copy model blobs while preserving the original store. Existing Ollama
# processes keep their current path until they are restarted separately.
robocopy $source $target /E /COPY:DAT /DCOPY:DAT /R:2 /W:2 /MT:4 /J /NFL /NDL /NJH /NJS
if ($LASTEXITCODE -ge 8) { throw "Model copy failed with robocopy exit code $LASTEXITCODE" }

$srcFiles = Get-ChildItem $source -Recurse -File -Force
$dstFiles = Get-ChildItem $target -Recurse -File -Force
$srcBytes = ($srcFiles | Measure-Object Length -Sum).Sum
$dstBytes = ($dstFiles | Measure-Object Length -Sum).Sum
if ($srcFiles.Count -ne $dstFiles.Count -or $srcBytes -ne $dstBytes) {
    throw 'Model-store copy verification failed. The original model files were preserved.'
}

[Environment]::SetEnvironmentVariable('OLLAMA_MODELS', $target, 'User')
$env:OLLAMA_MODELS = $target
Write-Output "OLLAMA_MODELS is configured for the next Ollama launch: $target"
Write-Output "Verified files: $($dstFiles.Count); bytes: $dstBytes"
Write-Output 'No running model process was stopped. Restart Ollama only after closing tasks that currently use it.'
