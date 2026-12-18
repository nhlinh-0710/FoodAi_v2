"""Requires httpx, playwright, QA_USER, QA_PASSWORD, local QA only."""
import os,json,time,statistics,platform,math
from pathlib import Path
import httpx
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8092'
cred={'email':os.environ['QA_USER'],'password':os.environ['QA_PASSWORD']}
client=httpx.Client(base_url=base+'/api/v1/',trust_env=False,timeout=40)
r=client.post('auth/login',json=cred)
r.raise_for_status()
client.headers['Authorization']='Bearer '+r.json()['accessToken']
def quant(samples):
    return dict(n=len(samples),median_ms=round(statistics.median(samples),2),p95_ms=round(sorted(samples)[math.ceil(len(samples)*.95)-1],2))
print(json.dumps({'cpu':next((i.split(':',1)[1].strip() for i in Path('/proc/cpuinfo').read_text().splitlines() if 'model name' in i),platform.machine()),'cpu_max':Path('/sys/fs/cgroup/cpu.max').read_text().strip(),'memory_max':Path('/sys/fs/cgroup/memory.max').read_text().strip()}))
for path in ['diary/daily-summary','foods/1/variants','recommendations/eat-out','discovery/feed']:
    samples=[]
    for n in range(21):
        start=time.perf_counter()
        r=client.post(path,json={'limit':3}) if 'recommendations' in path else client.get(path)
        r.raise_for_status()
        if n:samples.append((time.perf_counter()-start)*1000)
    print(json.dumps({path:quant(samples)}))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    p=browser.new_page(viewport={'width':1440,'height':900})
    p.goto(base)
    p.wait_for_selector('input[name=email]')
    p.evaluate("document.fonts.ready")
    print(json.dumps(dict(browser=browser.version,login_ready_ms=round(p.evaluate('performance.now()')),login_fcp_ms=p.evaluate("performance.getEntriesByName('first-contentful-paint')[0]?.startTime"))))
    for k,v in cred.items():p.locator(f'[name={k}]').fill(v)
    p.get_by_text('Đăng nhập',exact=True).click()
    p.wait_for_selector('header h1')
    for href in ['/nhat-ky','/kham-pha','/nau-an','/tro-ly']:
        start=time.perf_counter()
        p.locator('nav a[href="'+href+'"]').first.click()
        p.wait_for_url(base+href)
        p.locator('.loading').first.wait_for(state='hidden')
        print(json.dumps({href:round((time.perf_counter()-start)*1000,1)}))
    browser.close()
