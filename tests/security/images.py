"""Inspect the four local images. Never transmit application data or build secrets.
Print the release gate separately from the existing blocking filesystem check.
"""
import json
import os
from pathlib import Path
import subprocess
import tempfile

def inventory(report):
    results = report.get("Results", [])
    if not any(result.get("Class") == "os-pkgs" for result in results):
        raise ValueError("No operating-system inventory returned")
    findings = set()
    for result in results:
        for v in result.get("Vulnerabilities", []):
            findings.add((v["Severity"], v["VulnerabilityID"], v["PkgName"],
                          v["InstalledVersion"], v.get("FixedVersion") or "unfixed"))
    return sorted(findings)

def run():
    total = 0
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp) / "trivy.json"
        for service in ("frontend", "backend", "ai-service", "mysql"):
            image = subprocess.check_output(["docker", "compose", "images", "-q", service], text=True).strip()
            if not image or len(image.splitlines()) != 1:
                raise RuntimeError("Expected one local image for " + service)
            subprocess.run(["trivy", "image", "--image-src", "docker", "--scanners", "vuln",
                            "--timeout", "10m", "--severity", "HIGH,CRITICAL", "--format", "json",
                            "--output", str(path), image], check=True)
            report = json.loads(path.read_text())
            findings = inventory(report)
            total += len(findings)
            print("IMAGE", service, image, "HIGH/CRITICAL package findings", len(findings), flush=True)
            for finding in findings:
                print(service, *finding)
    if total:
        result = f"G20 BLOCKED by {total} HIGH/CRITICAL package findings. Review the image inventory before release."
        print("::warning::" + result if os.getenv("GITHUB_ACTIONS") else result)
    else:
        result = "Image inventory returned no HIGH/CRITICAL package findings. Further security review still required."
        print(result)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print("### FoodAI image security\n\n" + result, file=summary)

if __name__ == "__main__":
    run()
