$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
Set-Location (Split-Path -Parent $PSScriptRoot)
function Invoke-FoodCompose {
    & docker compose -p foodai-v2 -f compose.yaml @args
    if ($LASTEXITCODE -ne 0) { throw 'Docker Compose failed. See docs/TROUBLESHOOTING.md' }
}
function New-FoodSecret {
    $buffer = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($buffer) } finally { $rng.Dispose() }
    return [BitConverter]::ToString($buffer).Replace('-','').ToLowerInvariant()
}
& docker info | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop.' }
& docker compose version | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Install Compose v2.' }
$port = 8092
if (Test-Path .env) {
    foreach ($s in Get-Content .env) {
        if ($s -match '^FOODAI_HTTP_PORT=(.*)$') { $port = [int]$Matches[1] }
    }
}
if ($port -in 8088,8091 -or $port -lt 1024 -or $port -gt 65535) { throw 'Invalid or reserved port.' }
$env:FOODAI_HTTP_PORT="$port"
$env:FOODAI_CORS_ALLOWED_ORIGINS="http://localhost:$port,http://127.0.0.1:$port"
