"""Run inside the active AI container via stdin, with QA images mounted read-only."""
import os,json,time,re
from pathlib import Path
import httpx
api=httpx.Client(base_url="http://127.0.0.1:8000",trust_env=False,timeout=35,headers={"X-API-Key":os.environ["FOODAI_AI_API_KEY"]})
print(json.dumps(api.get("/health").json()))
for f in sorted(Path("/fixtures").glob("*.png")):
    data=f.read_bytes()
    start=time.perf_counter()
    r=api.post("/api/v1/recognize",files={"file":(f.name,data,"image/png")})
    r.raise_for_status()
    print(json.dumps(dict(file=f.name,ms=round((time.perf_counter()-start)*1000,1),instances=[[d["food_name"],d["confidence"],d["has_mask"]] for d in r.json()["predictions"]],server_peak_rss_kib=int(re.search(r"VmHWM: +([0-9]+)",Path("/proc/1/status").read_text().expandtabs())[1]))),flush=True)
