"""Check published runtime IDs against OSV. Inputs are a Spring Boot jar, Maven cache and pip list --format=json.
Only public artifact names + versions are sent. This does not scan base images or native libraries.
"""
import argparse, datetime, json, subprocess, zipfile
from pathlib import Path

def inventory(jar, repo, pip):
    index = {}
    for path in repo.rglob("*.jar"):
        rel = path.relative_to(repo).parts
        if len(rel) >= 4:
            index.setdefault(path.name, set()).add(("Maven", ".".join(rel[:-3])+":"+rel[-3], rel[-2]))
    packages, unknown = [], []
    with zipfile.ZipFile(jar) as source:
        for name in sorted(source.namelist()):
            if name.startswith("BOOT-INF/lib/") and name.endswith(".jar"):
                artifact = Path(name).name
                matches = index.get(artifact, set())
                if not matches and artifact.startswith("spring-boot-jarmode-tools-"):
                    # Boot Maven plugin embeds its matching launcher tools.
                    version = artifact.removeprefix("spring-boot-jarmode-tools-").removesuffix(".jar")
                    if "BOOT-INF/lib/spring-boot-"+version+".jar" in source.namelist():
                        matches = {("Maven", "org.springframework.boot:spring-boot-jarmode-tools", version)}
                if len(matches) == 1:
                    packages.append(next(iter(matches)))
                else:
                    unknown.append(artifact)
    packages.extend(("PyPI", p["name"], p["version"]) for p in json.loads(pip.read_text()))
    return sorted(set(packages)), unknown

def check(packages):
    for start in range(0, len(packages), 32):
        batch = packages[start:start+32]
        queries = [{"package":{"ecosystem": eco, "name":name}, "version":ver} for eco,name,ver in batch]
        response = subprocess.run(["curl","--fail","-sS","--retry","2","--max-time","45",
              "-H","Content-Type: application/json","--data-binary","@-","https://api.osv.dev/v1/querybatch"],
              input=json.dumps({"queries":queries}), text=True, capture_output=True, check=True)
        for query, item in zip(queries, json.loads(response.stdout)["results"], strict=True):
            if "next_page_token" in item or "error" in item:
                raise RuntimeError("Incomplete OSV response")
            yield {**query, "ids": sorted(v["id"] for v in item.get("vulns",[]))}

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    for arg in ("jar","repo","pip"):
        parser.add_argument(arg,type=Path)
    args = parser.parse_args()
    packages, missing = inventory(args.jar,args.repo,args.pip)
    if not any(p[0]=="Maven" for p in packages) or not any(p[0]=="PyPI" for p in packages):
        raise RuntimeError("Empty inventory")
    rows = list(check(packages))
    print(json.dumps(dict(source="OSV querybatch",time=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                      unresolved=missing,results=rows),indent=2))
    if missing or any(row["ids"] for row in rows):
        raise SystemExit(1)
