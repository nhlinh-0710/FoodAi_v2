param([Parameter(Mandatory=$true)][string]$Dump)
$inputFile=(Resolve-Path -LiteralPath $Dump -ErrorAction Stop).Path
. "$PSScriptRoot/common.ps1"
foreach ($marker in 'Dump completed','flyway_schema_history') {
    if (!(Select-String -Quiet -SimpleMatch $marker -LiteralPath $inputFile)) { throw 'Unexpected or truncated dump.' }
}
if ((Read-Host 'Replace private database? Type RESTORE foodai_v2 to continue') -cne 'RESTORE foodai_v2') { throw 'Cancelled.' }
Invoke-FoodCompose stop frontend backend
& "$PSScriptRoot/backup-db.ps1"
$name='/tmp/'+[guid]::NewGuid().ToString('N')+'.sql'
Invoke-FoodCompose cp $inputFile "mysql:$name"
try { Invoke-FoodCompose exec -T mysql sh -c 'MYSQL_PWD=$MYSQL_PASSWORD mysql -h127.0.0.1 -ufoodai_migrator --binary-mode --default-character-set=utf8mb4 foodai_v2 <$1' sh $name }
finally { Invoke-FoodCompose exec -T mysql unlink $name }
Invoke-FoodCompose start backend frontend
