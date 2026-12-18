"""Triage a redacted Gitleaks JSON report. Unknown results fail closed."""
from collections import Counter
from pathlib import Path
import json,sys
root=Path(__file__).resolve().parents[2]
stats=Counter()
for f in json.load(open(sys.argv[1],encoding='utf-8')):
    src=Path(f['File'])
    if not src.is_absolute() and not src.exists():
        src=root/src
    rel=src.resolve().relative_to(root)
    line=src.read_text(encoding='utf-8').splitlines()[int(f['StartLine'])-1].strip()
    if f['RuleID']!='generic-api-key':
        stats['unknown']+=1
    elif rel.parent.as_posix()=='database/catalog/variants/sources/nin' and line.startswith('"key": "') and line.split('"')[3] in (
        'vit-d3-cholecalciferol','vit-d2-ergocalciferol'):
        stats['NIN vitamin field '+line.split('"')[3]]+=1
    elif rel.as_posix()=='apps/backend/src/test/java/com/foodai/backend/auth/JwtTokenServiceTest.java' and line.startswith('private static final String SECRET = "foodai-jwt-test-secret-'):
        stats['synthetic JWT unit test']+=1
    elif rel.as_posix()=='apps/backend/src/test/java/com/foodai/backend/admin/AdminHitlUnificationTest.java' and 'demo-cloud' in line and 'SECRET_VAL_456' in line:
        stats['synthetic cloud unit test']+=1
    else:
        stats['unknown']+=1
        print('Review',rel,f['StartLine'])
print(json.dumps({'raw':sum(stats.values()),'unexpected':stats['unknown'],'classification':stats},indent=2))
if stats['unknown']:sys.exit(1)
