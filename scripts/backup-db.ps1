. "$PSScriptRoot/common.ps1"
New-Item -Type Directory -Force backups | Out-Null
$name='foodai-v2-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[guid]::NewGuid().ToString('N')+'.sql'
try {
    Invoke-FoodCompose exec -T mysql sh -c 'umask 077 && MYSQL_PWD=$MYSQL_PASSWORD mysqldump -h127.0.0.1 -ufoodai_migrator --no-tablespaces --single-transaction --quick --hex-blob --set-gtid-purged=OFF --default-character-set=utf8mb4 foodai_v2 >$1' sh "/tmp/$name"
    Invoke-FoodCompose cp "mysql:/tmp/$name" "backups/$name.partial"
    if (!(Select-String -Quiet -SimpleMatch 'Dump completed' "backups/$name.partial")) { throw 'Incomplete dump.' }
    Move-Item "backups/$name.partial" "backups/$name"
    Write-Output "backups/$name"
} finally { Invoke-FoodCompose exec -T mysql unlink "/tmp/$name" }
