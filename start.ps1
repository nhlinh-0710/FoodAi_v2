. "$PSScriptRoot/scripts/common.ps1"
$model='apps/ai-service/models/foodai-yolov8-seg-v1.pt'
if ((Get-FileHash -Algorithm SHA256 $model).Hash -ne '4fe690e1116e20e9f3b29f83209c9c775f16dbacec1a9bf85733ea2ffa5ed46d') { throw 'Invalid model. Use the complete release.' }
if ((Get-PSDrive -Name (Get-Location).Drive.Name).Free -lt 18GB) { throw 'Allow 18 GiB before build. Also check Docker disk, reserve 10 GiB.' }
if (!(Test-Path .env)) {
    & docker volume ls --filter 'name=^foodai-v2_db$' --format '{{.Name}}' | ForEach-Object { if ($_ -eq 'foodai-v2_db') { throw 'Existing volume. Recover .env.' } }
    if ($LASTEXITCODE -ne 0) { throw 'Cannot inspect volumes.' }
    $lines=@("FOODAI_HTTP_PORT=$port")
    foreach($key in 'DB_ROOT_PASSWORD','DB_PASSWORD','MIGRATOR_PASSWORD','FOODAI_JWT_SECRET','FOODAI_AI_API_KEY') { $lines+="$key=$(New-FoodSecret)" }
    $bytes=[Text.Encoding]::ASCII.GetBytes(($lines -join [Environment]::NewLine)+[Environment]::NewLine)
    $f=[IO.File]::Open((Join-Path $PWD '.env'),[IO.FileMode]::CreateNew)
    try { $f.Write($bytes,0,$bytes.Length) } finally { $f.Dispose() }
}
Invoke-FoodCompose config -q
$busy=[Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object Port -eq $port
if ($busy) {
    $own=Invoke-FoodCompose ps --status running --services
    if ('frontend' -notin $own -or (Invoke-FoodCompose port frontend 8080) -ne "127.0.0.1:$port") { throw "Port $port is busy. Change FOODAI_HTTP_PORT in .env." }
}
Invoke-FoodCompose up --build --wait --wait-timeout 360 -d
Write-Output "FoodAI 2.0   http://127.0.0.1:$port"
