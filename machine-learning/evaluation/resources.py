"""Execute inside the AI container with smoke.py staged at /tmp/foodai-bench.py."""
from pathlib import Path
import sys,time,os,json,re,runpy

def sample():
    vals=Path('/proc/1/stat').read_text().split()
    status=Path('/proc/1/status').read_text()
    return dict(cpu_seconds=(int(vals[13])+int(vals[14]))/os.sysconf('SC_CLK_TCK'),
                rss_kib=int(re.search(r'VmRSS:\s+(\d+)',status)[1]),
                peak_rss_kib=int(re.search(r'VmHWM:\s+(\d+)',status)[1]))
before=sample()
start=time.perf_counter()
runpy.run_path('/tmp/foodai-bench.py')
elapsed=time.perf_counter()-start
after=sample()
print(json.dumps(dict(server_before=before,server_after=after,elapsed_seconds=round(elapsed,3),
                      avg_cpu_cores=round((after['cpu_seconds']-before['cpu_seconds'])/elapsed,3))),file=sys.stderr)
