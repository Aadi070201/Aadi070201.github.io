"""Export real per-day results of the Drift-monitor study for the website.

Reads results/daily_stats.parquet and results/calibration.json from the Drift-monitor project,
keeps 6 seeds per setting, and computes first alarms with the original Python CUSUM as a test
fixture for the TypeScript port. Also renders real PneumoniaMNIST X-rays with the project's own
drift transforms.

Usage:  DRIFT_DIR=../validation_project python scripts/export_drift_runs.py
"""
import json
import os
import sys
import types
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image

ROOT = Path(os.environ.get("DRIFT_DIR", "../validation_project"))
sys.path.insert(0, str(ROOT / "src"))
stub = types.ModuleType("drift_monitor.data"); stub.Split = object; stub.sample_day_indices = None
sys.modules["drift_monitor.data"] = stub  # only the pure image transforms are needed
from drift_monitor.alarms import CusumCalibration, cusum_alarms  # noqa: E402
from drift_monitor.drift import SEVERITY_FRACTION, apply_scenario  # noqa: E402

OUT = Path("public/drift"); OUT.mkdir(parents=True, exist_ok=True)
d = pd.read_parquet(ROOT / "results/daily_stats.parquet")
cal = json.load(open(ROOT / "results/calibration.json"))
MON = ["auroc", "ks_score", "embedding_maha", "mean_confidence"]
SEEDS = [0, 1, 2, 3, 4, 5]
runs, check = {}, []
for (sc, sev, on, seed), g in d.groupby(["scenario", "severity", "onset", "seed"]):
    if seed not in SEEDS:
        continue
    g = g.sort_values("day")
    key = f"{sc}|{sev}|{on}|{seed}"
    runs[key] = {m: [None if np.isnan(v) else round(float(v), 4) for v in g[m]] for m in MON}
    if len(check) < 12 and sc in ("noise", "prevalence_shift", "contrast_shift") and seed == 0:
        fa = {}
        for m in ["ks_score", "auroc", "embedding_maha"]:
            c = CusumCalibration(**{k: cal[m][k] for k in ("mu", "sigma", "k", "h")})
            lag = 7 if m == "auroc" else 0
            post = [a + lag for a in cusum_alarms(g[m].to_numpy(), c) if a + lag >= 20]
            fa[m] = post[0] if post else None
        check.append({"key": key, "first": fa})
meta = {"onset": 20, "days": 60, "labelDelay": 7, "seeds": SEEDS,
        "scenarios": sorted(d.scenario.unique().tolist()), "calibration": {m: cal[m] for m in MON}}
json.dump({"meta": meta, "runs": runs}, open(OUT / "drift_runs.json", "w"), separators=(",", ":"))
json.dump(check, open("src/lib/__fixtures__/drift.json", "w"), indent=1)

z = np.load(ROOT / "results/sample_images.npz"); imgs, labs = z["images"], z["labels"]
for lab, i in {"normal": int(np.where(labs == 0)[0][3]), "pneumonia": int(np.where(labs == 1)[0][5])}.items():
    Image.fromarray(imgs[i]).save(OUT / f"xray_{lab}_none.png")
    for sc in ["contrast_shift", "noise", "blur_resolution", "compression"]:
        for sev, frac in SEVERITY_FRACTION.items():
            out = apply_scenario(imgs[i:i + 1].copy(), sc, frac, np.random.default_rng(0))
            Image.fromarray(out[0]).save(OUT / f"xray_{lab}_{sc}_{sev}.png")
print(len(runs), "runs written")
