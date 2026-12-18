"""Diagnostics without writing user images or assigning fake labels."""
import httpx,os,time,json,io,threading
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageFilter
route='http://127.0.0.1:8000/api/v1/recognize'
headers={'X-API-Key':os.environ['FOODAI_AI_API_KEY']}
client=httpx.Client(trust_env=False,timeout=35)
def encode(im):
    out=io.BytesIO()
    im.save(out,format='PNG')
    return out.getvalue()
log_lock = threading.Lock()
def infer(name,buf,key=True):
    start=time.perf_counter()
    r=client.post(route,files={'file':('test.png',buf,'image/png')},headers=headers if key else {})
    found=r.json().get('predictions',[])
    result=dict(case=name,http=r.status_code,ms=round(1000*(time.perf_counter()-start),1),
                detections=[[i['food_name'],i['confidence']] for i in found])
    with log_lock:
        print(json.dumps(result),flush=True)
    return r.status_code
pho=Path('/fixtures/pho.png').read_bytes()
with Image.open(io.BytesIO(pho)) as ref:
    assert infer('no-key',pho,False) in [401,403]
    assert infer('truncated',pho[:22]) in [400,422]
    assert infer('gaussian-sigma-10',encode(ref.filter(ImageFilter.GaussianBlur(10))))==200
    masked=ref.copy()
    masked.paste(0,(0,0,ref.width//2,ref.height))
    assert infer('left-50pct-occluded',encode(masked))==200
    assert infer('out-of-domain-checker',encode(Image.effect_mandelbrot((480,480),(-3,-2,2,2),64)))==200
with ThreadPoolExecutor(max_workers=4) as pool:
    status=list(pool.map(lambda n:infer('burst-'+str(n),pho),range(4)))
assert 200 in status and 429 in status and set(status)<={200,429}
