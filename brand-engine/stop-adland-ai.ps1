$ErrorActionPreference = 'Stop'
$listener = Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue
if (-not $listener) { Write-Output 'AdLand Intelligence gateway is already stopped. Ollama was left running.'; return }
$processIds = @($listener | Select-Object -ExpandProperty OwningProcess -Unique)
foreach ($processId in $processIds) {
    if (-not $processId -or $processId -eq $PID) { continue }
    $process = Get-CimInstance Win32_Process -Filter "ProcessId=$processId"
    if (-not ($process.CommandLine -match 'ai-gateway\.py')) { throw 'Port 8765 belongs to a non-AdLand process; nothing was stopped.' }
    Stop-Process -Id $processId -Force
}
Write-Output 'AdLand Intelligence gateway stopped. Ollama is left running.'
