$ErrorActionPreference = 'Stop'
$workspace = 'D:\AdLand'
$repo = Join-Path $workspace '01_Website\AdLandSite'
$models = Join-Path $workspace '03_Models\Ollama'
$gateway = Join-Path $repo 'brand-engine\ai-gateway.py'
$tokenPath = Join-Path $workspace '00_Admin\Private\AI-Command-Center\gateway-token.txt'
$toolModel = 'qwen3:4b'
$responseModel = 'qwen2.5:3b'
if (-not (Test-Path $gateway)) { throw "AdLand gateway source not found: $gateway" }
if (-not (Test-Path $tokenPath)) { throw 'Private AdLand gateway token is missing.' }

$env:OLLAMA_MODELS = $models
$env:ADLAND_AI_MODEL = $toolModel
$env:ADLAND_AI_RESPONSE_MODEL = $responseModel
[Environment]::SetEnvironmentVariable('OLLAMA_MODELS', $models, 'User')
[Environment]::SetEnvironmentVariable('ADLAND_AI_MODEL', $toolModel, 'User')
[Environment]::SetEnvironmentVariable('ADLAND_AI_RESPONSE_MODEL', $responseModel, 'User')

$ollama = (Get-Command ollama.exe -ErrorAction Stop).Source
$python = (Get-Command py.exe -ErrorAction Stop).Source
if (-not (Get-NetTCPConnection -LocalPort 11434 -State Listen -ErrorAction SilentlyContinue)) {
    Start-Process -FilePath $ollama -ArgumentList 'serve' -WindowStyle Hidden
}
$ollamaReady = $false
for ($i = 0; $i -lt 60; $i++) {
    try { $tags = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2; $ollamaReady = $true; break }
    catch { Start-Sleep -Seconds 1 }
}
if (-not $ollamaReady) { throw 'Ollama did not become ready on 127.0.0.1:11434.' }
$installed = @($tags.models | ForEach-Object { [string]$_.name })
foreach ($required in @($toolModel, $responseModel)) {
    if ($installed -notcontains $required) { throw "$required is not installed in D:\AdLand\03_Models\Ollama." }
}

$token = (Get-Content $tokenPath -Raw).Trim()
if ($token.Length -lt 48) { throw 'The local AdLand gateway token is invalid.' }
$headers = @{ Authorization = "Bearer $token"; Origin = 'https://aradprogramming.github.io' }
$listener = Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) {
    $oldProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
    if (-not ($oldProcess.CommandLine -match 'ai-gateway\.py')) { throw 'Port 8765 is occupied by a non-AdLand process; refusing to stop it.' }
    $alreadyReady = $false
    try {
        $existing = Invoke-RestMethod -Uri 'http://127.0.0.1:8765/health' -Headers $headers -TimeoutSec 3
        $alreadyReady = $existing.ok -and $existing.model -eq $toolModel -and $existing.response_model -eq $responseModel
    } catch { }
    if ($alreadyReady) { Write-Output "AdLand Intelligence already runs with $toolModel / $responseModel. Workspace: $workspace"; return }
    Stop-Process -Id $listener.OwningProcess -Force
    for ($i = 0; $i -lt 15; $i++) {
        if (-not (Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue)) { break }
        Start-Sleep -Seconds 1
    }
}
Start-Process -FilePath $python -ArgumentList @('-3', $gateway) -WorkingDirectory $repo -WindowStyle Hidden
$gatewayReady = $false
for ($i = 0; $i -lt 45; $i++) {
    try {
        $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8765/health' -Headers $headers -TimeoutSec 3
        if ($health.ok -and $health.model -eq $toolModel -and $health.response_model -eq $responseModel) { $gatewayReady = $true; break }
    } catch { Start-Sleep -Seconds 1 }
}
if (-not $gatewayReady) { throw 'AdLand gateway did not pass authenticated health and model checks.' }
Write-Output "AdLand Intelligence is ready. Tool model: $toolModel; response model: $responseModel; workspace: $workspace"
