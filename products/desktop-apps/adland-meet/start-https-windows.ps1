$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command mkcert -ErrorAction SilentlyContinue)) {
  Write-Host 'mkcert is not installed. Install it from https://github.com/FiloSottile/mkcert first.' -ForegroundColor Yellow
  exit 1
}
if (-not (Test-Path 'node_modules')) { npm install; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
$ip = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.InterfaceAlias -notmatch 'Loopback|vEthernet|WSL|Docker|Hyper-V' } |
  Select-Object -First 1 -ExpandProperty IPAddress
if (-not $ip) {
  Write-Host 'Could not determine your LAN IPv4 address. Run ipconfig and adjust this script with your address.' -ForegroundColor Yellow
  exit 1
}
New-Item -ItemType Directory -Force -Path 'certs' | Out-Null
mkcert -install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
mkcert -cert-file 'certs/lan-cert.pem' -key-file 'certs/lan-key.pem' localhost 127.0.0.1 $ip
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$env:TLS_CERT = 'certs/lan-cert.pem'
$env:TLS_KEY = 'certs/lan-key.pem'
Write-Host "`nHTTPS certificate created for host IP: $ip" -ForegroundColor Green
Write-Host 'Important: each client browser/device must trust this mkcert CA for camera/microphone access.' -ForegroundColor Yellow
Write-Host "Host URL: https://${ip}:4173`n"
npm start
