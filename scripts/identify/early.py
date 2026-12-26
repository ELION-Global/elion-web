"""Days after launch: near-identical siblings a few seconds apart, orbit errors drawn from the measured age law.

    python early.py COUNT SEED
"""
import sys
from trials import *
def with_mean_anomaly(l2, degrees):
    return l2[:43] + f"{(float(l2[43:51]) + degrees) % 360:8.4f}" + l2[51:]
def early(rng, spacing, age, share, width, clock_sd):
    base = trial(rng, "signal", fresh, 0.7, 60)      # borrow a real pass: station, times
    n = base["truth"]; jd = base["t"][0] + 2400000.5
    e, l1, l2 = min(sats[n], key=lambda x: abs(x[0] - jd))
    sat = Satrec.twoline2rv(l1, l2, WGS72); rate = math.degrees(sat.no_kozai) / 60   # degrees per second
    S0 = site(base["lat"], base["lon"], base["alt"]); t = (np.array(base["t"]) - 40587) * 86400000; f0 = base["f0"]
    count = 8; at = np.cumsum(rng.uniform(0.3, 1.7, count)) * spacing; at -= at.mean(); truth = int(rng.integers(count))
    ep = f"{float(l1[18:32]) - age:014.8f}"          # element age, as the engine will read it
    lines = []
    sd = 0.1 + 0.15 * age ** 1.7
    for k in range(count):
        err = sd * rng.standard_t(4) / math.sqrt(2)
        moved = with_mean_anomaly(l2, (at[k] + err) * rate)
        # same orbit, but an epoch "age" days earlier: walk the mean anomaly and node back
        s0 = Satrec.twoline2rv(l1, moved, WGS72)
        M = math.degrees(s0.mo) - math.degrees(s0.mdot) * age * 1440
        node = math.degrees(s0.nodeo) - math.degrees(s0.nodedot) * age * 1440
        arg = math.degrees(s0.argpo) - math.degrees(s0.argpdot) * age * 1440
        one = l1[:2] + f"{90000 + k}" + l1[7:18] + ep + l1[32:53] + " 00000+0" + l1[61:]
        two = l2[:2] + f"{90000 + k}" + l2[7:17] + f"{node % 360:8.4f}" + l2[25:34] + f"{arg % 360:8.4f}" + f" {M % 360:8.4f}" + l2[51:]
        lines += [f"sib{k}", one, two]
    zero = l1[:53] + " 00000+0" + l1[61:]
    T = Satrec.twoline2rv(zero, with_mean_anomaly(l2, at[truth] * rate), WGS72)
    follow = doppler(Satrec.twoline2rv(zero, l2, WGS72), S0, t, f0)
    sig = doppler(T, S0, t + rng.normal(0, clock_sd) * 1000, f0) + rng.uniform(-1500, 1500) + rng.normal(0, width, len(t))
    f = follow + rng.uniform(-4000, 4000, len(t)); on = rng.random(len(t)) < share; f[on] = sig[on]
    return dict(obs="early", truth=90000 + truth, tracked=90000 + int(rng.integers(count)), lat=base["lat"], lon=base["lon"], alt=base["alt"], t=base["t"], f=list(f + f0), f0=f0, tles="\n".join(lines), clock=max(clock_sd, 0.05))
rng = np.random.default_rng(int(sys.argv[2])); count = int(sys.argv[1])
for name, a in {"0.5 s apart": (0.5, 1, .6, 80, .2), "2 s apart": (2, 1, .6, 80, .2), "5 s apart": (5, 1, .6, 80, .2), "5 s apart, 3-day-old orbits": (5, 3, .6, 80, .2), "20 s apart, 3-day-old orbits": (20, 3, .6, 80, .2), "2 s apart, GPS clock": (2, .5, .6, 80, .02)}.items():
    cs = [early(rng, *a) for _ in range(count)]
    (lab / "early.json").write_text(json.dumps(cs)); subprocess.run(["node", str(here / "judge.mjs"), str(lab / "early.json"), str(lab / "early_out.json")], cwd=lab, check=True)
    out = json.loads((lab / "early_out.json").read_text()); v = Counter(); left = []
    for o in out:
        inside = o["truth"] in [r["catalog"] for r in o["remaining"]]; v[o["verdict"] + (" +truth" if inside else " WRONG" if o["remaining"] else "")] += 1
        if o["remaining"]: left.append(len(o["remaining"]))
    print(f"{name:32} {dict(v)} | left of 8: median {np.median(left):.0f}", flush=True)
