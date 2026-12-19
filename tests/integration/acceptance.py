"""Create throwaway test identities on a NEW, private CI stack. Never use in production."""
import os,subprocess,secrets,time
from pathlib import Path
import httpx
root=Path(__file__).resolve().parents[2]
if os.environ.get('FOODAI_QA')!='private-v2-test' or os.environ.get('CI')!='true':
    raise SystemExit('Requires CI=true and FOODAI_QA=private-v2-test on an empty disposable install.')
def run(*args,cwd=root,**kw):
    subprocess.run(args,cwd=cwd,check=True,**kw)
for role in ['ADMIN','USER']:
    email=f'ci-{secrets.token_hex(10)}@example.test'
    password='A1'+secrets.token_hex(16)
    if role=='ADMIN':
        run('bash','scripts/create-admin.sh',input=f'{email}\n{password}\n',text=True)
    else:
        with httpx.Client(trust_env=False,timeout=20) as api:
            api.post('http://127.0.0.1:8092/api/v1/auth/register',json=dict(fullName='QA User',email=email,password=password)).raise_for_status()
    os.environ['QA_'+role]=email
    os.environ['QA_ADMIN_PASSWORD' if role=='ADMIN' else 'QA_PASSWORD']=password
run('python3','tests/integration/live.py')
run('python3','tests/integration/nutrition.py')
run("python3","tests/integration/gacha.py")
run("python3","tests/integration/recommendations.py")
run("python3","tests/integration/workspace.py")
# All tests share one loopback address. Replenish Nginx's 12/minute login budget between batches.
time.sleep(35)
run("python3","tests/integration/reviews.py")
time.sleep(65)
run('npx','playwright','test','workspace.spec.ts','visual.spec.ts','governance.spec.ts','states.spec.ts','keyboard.spec.ts','reviews.spec.ts','--reporter=list',cwd=root/'apps/web')
