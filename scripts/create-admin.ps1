. "$PSScriptRoot/common.ps1"
$email=Read-Host 'New admin email'
$secure=Read-Host 'New password (12-72 bytes, letters and digits)' -AsSecureString
$credential=New-Object System.Net.NetworkCredential('admin',$secure)
$OutputEncoding=New-Object System.Text.UTF8Encoding($false)
$encoded=[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path scripts/register.py)))
$uid=@($email,$credential.Password) | docker compose -p foodai-v2 -f compose.yaml exec -T ai-service python -c "import base64;exec(base64.b64decode('$encoded'))"
$credential=$null
$secure.Dispose()
if ($LASTEXITCODE -ne 0 -or $uid -notmatch '^\d+$') { throw 'Registration failed.' }
$granted="SET @uid=$uid;"+[Environment]::NewLine+(Get-Content -Raw scripts/grant.sql) | docker compose -p foodai-v2 -f compose.yaml exec -T mysql sh -c 'MYSQL_PWD=$APP_PASSWORD mysql -h127.0.0.1 -ufoodai_runtime -NB foodai_v2'
if ($LASTEXITCODE -ne 0 -or $granted -ne '1') { throw 'Grant failed.' }
Write-Output 'Admin created. Sign in through FoodAI.'
