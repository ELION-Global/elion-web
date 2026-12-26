"""Made-up recordings with known answers, judged by src/lib/identify.mjs.

The maker shares no code with the judge: python-sgp4, its own sidereal time, and a numerical
derivative of range. The orbits and station sites are real (fetch.py).

    python trials.py COUNT SEED [WORDS IN THE NAME OF A TRIAL ...]
"""
import itertools, json, math, subprocess, sys, time
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np
here = Path(__file__).parent
lab = here / "work"
from sgp4.model import Satrec, WGS72
passes = json.loads((lab / "passes.json").read_text())
sib = json.loads((lab / "sibling_tles.json").read_text())
TEVEL = {63213, 63214, 63215, 63217, 63218, 63219, 63237, 63238, 63239}
def epoch(s): return s.jdsatepoch + s.jdsatepochF
def ecef(sat, jd):
    e, r, v = sat.sgp4(math.floor(jd), jd - math.floor(jd))
    assert e == 0
    T = (jd - 2451545.0) / 36525
    g = math.radians(((67310.54841 + (876600 * 3600 + 8640184.812866) * T + 0.093104 * T * T - 6.2e-6 * T**3) % 86400) / 240)
    return math.cos(g) * r[0] + math.sin(g) * r[1], -math.sin(g) * r[0] + math.cos(g) * r[1], r[2]
def site(lat, lon, alt):
    la, lo, e2 = math.radians(lat), math.radians(lon), 0.00669437999014
    N, h = 6378.137 / math.sqrt(1 - e2 * math.sin(la) ** 2), alt / 1000
    return ((N + h) * math.cos(la) * math.cos(lo), (N + h) * math.cos(la) * math.sin(lo), (N * (1 - e2) + h) * math.sin(la)), (math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))
def rng_el(sat, st, ms):
    p = ecef(sat, ms / 86400000 + 2440587.5)
    d = [a - b for a, b in zip(p, st[0])]
    R = math.sqrt(sum(x * x for x in d))
    return R, math.degrees(math.asin(sum(a * b for a, b in zip(d, st[1])) / R))
def doppler(sat, st, times, f0):
    return np.array([-f0 * (rng_el(sat, st, m + 500)[0] - rng_el(sat, st, m - 500)[0]) / 299792.458 for m in times])
pool = defaultdict(dict)
for k, v in sib.items():
    n = int(k.split("|")[1])
    if n in TEVEL:
        for o in v: pool[n][o[3][18:32]] = (o[3], o[4])
sats = {n: sorted((epoch(Satrec.twoline2rv(a, b, WGS72)), a, b) for a, b in d.values()) for n, d in pool.items()}
stations = sorted({(q["station_lat"], q["station_lon"], q["station_alt_m"]) for q in passes})
def trial(rng, kind, age, share, width, tracked="truth", tones=0, corrected=True, clock_sd=0.2, spur=False):
    for _ in range(20000):
        truth = int(rng.choice(list(sats)))
        jd0, a, b = sats[truth][rng.integers(len(sats[truth]))]
        cand = {}
        for n, lst in sats.items():
            opts = [x for x in lst if age[0] <= jd0 - x[0] <= age[1]]
            if opts: cand[n] = opts[rng.integers(len(opts))]
        if truth not in cand or len(cand) < 5: continue
        st = stations[rng.integers(len(stations))]
        S0, T = site(*st), Satrec.twoline2rv(a, b, WGS72)
        ts = (jd0 - 2440587.5) * 86400000 + np.arange(0, 43200000, 60000)
        el = np.array([rng_el(T, S0, m)[1] for m in ts])
        up = np.where(el > 20)[0]
        if len(up) == 0: continue
        i0 = i1 = up[0]
        while i0 > 0 and el[i0 - 1] > 3: i0 -= 1
        while i1 + 1 < len(el) and el[i1 + 1] > 3: i1 += 1
        t = np.arange(ts[i0], ts[i1], 1000.0)
        if len(t) < 200: continue
        f0 = 436.4e6
        track = truth if tracked == "truth" else int(rng.choice([n for n in cand if n != truth]))
        if kind == "absent": track = int(rng.choice([n for n in cand if n != truth]))
        follow = doppler(Satrec.twoline2rv(cand[track][1], cand[track][2], WGS72), S0, t, f0) if corrected else np.zeros(len(t))
        half = 4000 if corrected else 14000
        if track != truth and np.median(abs(doppler(T, S0, t[::60], f0) - follow[::60])) > half: continue
        true_d = doppler(T, S0, t + rng.normal(0, clock_sd) * 1000, f0)
        f = follow + rng.uniform(-half, half, len(t))
        if kind != "noise":
            sig = true_d + rng.uniform(-2000, 2000) + rng.normal(0, width, len(t))
            on = (rng.random(len(t)) < share) & (abs(sig - follow) < half)
            if on.sum() < 0.5 * share * len(t): continue   # the signal was outside the recorded window
            f[on] = sig[on]
        if spur:   # fixed in the shifted recording, so it follows the tracked satellite perfectly
            near = rng.random(len(t)) < rng.uniform(0.1, 0.9)
            f[near] = (follow + rng.uniform(-2000, 2000) + rng.normal(0, rng.uniform(3, 15), len(t)))[near]
        for _k in range(tones):
            tone = follow[rng.integers(len(t))] + rng.uniform(-3000, 3000) * (1 if corrected else 4)
            near = (abs(tone - follow) < half) & (rng.random(len(t)) < 0.7)
            f[near] = tone + rng.normal(0, 25, near.sum())
        used = {n: x for n, x in cand.items() if not (kind == "absent" and n == truth)}
        return dict(obs=kind, truth=truth, tracked=track if corrected else None, lat=st[0], lon=st[1], alt=st[2],
                    t=list(t / 86400000 + 40587), f=list(f + f0), f0=f0, tles="\n".join(f"{n}\n{x[1]}\n{x[2]}" for n, x in used.items()))
    raise RuntimeError("no trial")
fresh = (0.02, 1)
SPECS = {
    "clean, fresh orbits": dict(kind="signal", age=fresh, share=0.7, width=60),
    "weak, 15% of points": dict(kind="signal", age=fresh, share=0.15, width=60),
    "wide signal, 400 Hz": dict(kind="signal", age=fresh, share=0.6, width=400),
    "orbits 2 to 3 days old": dict(kind="signal", age=(2, 3), share=0.7, width=60),
    "with 2 ground tones": dict(kind="signal", age=fresh, share=0.6, width=60, tones=2),
    "raw recording": dict(kind="signal", age=fresh, share=0.4, width=300, corrected=False),
    "receiver followed a sibling": dict(kind="signal", age=fresh, share=0.7, width=60, tracked="other"),
    "NOISE ONLY": dict(kind="noise", age=fresh, share=0, width=60),
    "NOISE, 2 ground tones": dict(kind="noise", age=fresh, share=0, width=60, tones=2),
    "raw recording, 2 ground tones": dict(kind="signal", age=fresh, share=0.4, width=300, corrected=False, tones=2),
    "raw NOISE, 2 ground tones": dict(kind="noise", age=fresh, share=0, width=60, corrected=False, tones=2),
    "NOISE, a line drawn by the receiver": dict(kind="noise", age=fresh, share=0, width=60, spur=True),
    "real one NOT in the list": dict(kind="absent", age=fresh, share=0.7, width=60),
}
only = sys.argv[3:]
specs = {k: v for k, v in SPECS.items() if not only or any(o in k for o in only)}
if __name__ == "__main__":
    count, seed = int(sys.argv[1]), int(sys.argv[2])
    rng = np.random.default_rng(seed)
    report = {}
    for name, spec in specs.items():
        t0 = time.time()
        cases = [trial(rng, **spec) for _ in range(count)]
        made = time.time() - t0
        (lab / "syn.json").write_text(json.dumps(cases))
        subprocess.run(["node", str(here / "judge.mjs"), str(lab / "syn.json"), str(lab / "syn_out.json")], cwd=lab, check=True)
        out = json.loads((lab / "syn_out.json").read_text())
        v = Counter()
        for o in out:
            inside = o["truth"] in [r["catalog"] for r in o["remaining"]]
            v[o["verdict"] + (" +truth" if inside else " WRONG" if o["remaining"] else "")] += 1
        report[name] = dict(v)
        ev = [o["evidence"] for o in out]
        print(f"{name:30} {dict(v)} | evidence {min(ev):.0f}..{max(ev):.0f} | median {int(np.median([o['ms'] for o in out]))} ms | made in {made:.0f} s", flush=True)
    (lab / f"report_{seed}_{len(specs)}.json").write_text(json.dumps(report, indent=1))
