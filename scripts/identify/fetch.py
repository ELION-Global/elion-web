"""Fetch the real station sites, passes and published orbits that trials.py starts from.

Passes: the dataset ryroeu/satnogs-id-doppler (CC BY-SA 4.0). Orbits: SatNOGS observations.
SatNOGS allows about 60 requests an hour, so this takes about two hours. It can be stopped and
started again; what it has is kept in work/, which is not committed.
"""
import json, sys, time, urllib.error, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
lab = Path(__file__).parent / "work"
lab.mkdir(exist_ok=True)
if not (lab / "passes.json").exists():
    rows = []
    for offset in range(0, 60, 10):
        url = f"https://datasets-server.huggingface.co/rows?dataset=ryroeu/satnogs-id-doppler&config=default&split=train&offset={offset}&length=10"
        with urllib.request.urlopen(url, timeout=60) as r:
            rows += [x["row"] for x in json.loads(r.read())["rows"]]
    (lab / "passes.json").write_text(json.dumps(rows))
passes = json.loads((lab / "passes.json").read_text())
cache = lab / "sibling_tles.json"
sib = json.loads(cache.read_text()) if cache.exists() else {}
soup = {"2025-052": [63213, 63214, 63215, 63217, 63218, 63219, 63237, 63238, 63239],
        "2025-155": [64879, 64880, 64890, 64891, 64892, 64893]}
dates = sorted({(p["intdes"], p["start"]) for p in passes})
first = ["2026-02-25", "2026-02-26", "2026-02-27"]
order = [(d, n) for i, d in dates for n in soup[i] if d in first]
order += [(d, n) for i, d in dates for n in soup[i] if i == "2025-155" and d not in first]
order += [(d, n) for i, d in dates for n in soup[i] if i == "2025-052"]
def log(m):
    print(time.strftime("%H:%M:%S"), m, flush=True)
log("start, %d wanted" % sum(f"{d}|{n}" not in sib for d, n in order))
for d, n in order:
    key = f"{d}|{n}"
    while key not in sib:
        day = datetime.fromisoformat(d).replace(tzinfo=timezone.utc)
        a = (day - timedelta(days=2)).strftime("%Y-%m-%dT%H:%M:%SZ"); b = (day + timedelta(days=3)).strftime("%Y-%m-%dT%H:%M:%SZ")
        url = f"https://network.satnogs.org/api/observations/?format=json&norad_cat_id={n}&start={a}&end={b}"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "ELION research (github.com/ELION-Global), cached", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=60) as r: obs = json.loads(r.read())
            sib[key] = sorted({(o["id"], o["start"], o["tle0"], o["tle1"], o["tle2"]) for o in obs if o.get("tle1")})
            cache.write_text(json.dumps(sib)); log(f"ok {key} {len(sib[key])}")
        except urllib.error.HTTPError as e:
            w = float(e.headers.get("Retry-After") or 900); log(f"HTTP {e.code}, waiting {w:.0f} s"); time.sleep(w + 5)
        except Exception as e:
            log(repr(e)); time.sleep(30)
        time.sleep(2)
log("done")
