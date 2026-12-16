"""Run the virtual_stenting pipeline on real ARCADE angiograms and export cases for the website.

Segmentation (the project's ONNX U-Net) -> longest vessel path -> QCA -> FFR solver.
Exports per case: the angiogram, the centreline path, the real lumen profile and the reference
radius, plus Python solver results that the TypeScript port is tested against.

Usage (from this repo, with the virtual_stenting project next to it):
    KEEP=12,125,155,185,101,112,100,137 python scripts/export_stent_cases.py
    mv public/stent/fixture.json src/lib/__fixtures__/stent.json
"""
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, os.environ.get("VSTENT_SRC", "../Virtual_stenting_QFR/src"))
from vstent.data.arcade import load_split  # noqa: E402
from vstent.imaging.centerline import longest_path_endpoints  # noqa: E402
from vstent.imaging.segment import THRESHOLD  # noqa: E402
from vstent.inference.onnx_runtime import SegmentationRunner  # noqa: E402
from vstent.inference.pipeline import analyse_vessel  # noqa: E402
from vstent.physics.geometry import VesselProfile  # noqa: E402
from vstent.physics.solver import PhysicsParams, solve_ffr, solve_ffr_batch  # noqa: E402
from vstent.planning.stent import Stent, apply_stents  # noqa: E402

RAW = os.environ.get("ARCADE_DIR", "../Virtual_stenting_QFR/data/raw/arcade")
SEG = os.environ.get("SEG_MODEL", "../Virtual_stenting_QFR/models/seg/seg_unet_r34-20261028-141743")
OUT = Path(os.environ.get("OUT_DIR", "public/stent")); OUT.mkdir(parents=True, exist_ok=True)
params = PhysicsParams()

# load_split expects <raw>/<task>/<split>; the laptop copy has an extra arcade/ level
data = load_split(RAW, "stenosis", "val", 100)
seg = SegmentationRunner.from_dir(SEG)
cases, fixtures = [], []
for img, boxes, name in zip(data.images, data.boxes, data.file_names, strict=True):
    stem = Path(name).stem
    prob = seg.predict(img)
    try:
        start, end = longest_path_endpoints(prob >= THRESHOLD)
        res = analyse_vessel(prob, start, end, params=params)
    except ValueError as e:
        print(stem, "skip", e); continue
    q = res.qca
    prof = q.profile
    pts = q.centerline.points
    # The longest-path endpoints come in arbitrary order. Blood flows from the wide proximal
    # end, so orient every vessel to start where the lumen is wider, then re-solve.
    k = max(5, prof.r.size // 7)
    if prof.r[:k].mean() < prof.r[-k:].mean():
        prof = VesselProfile(prof.s, prof.r[::-1].copy())
        pts = pts[::-1].copy()
    f = solve_ffr(prof, params)
    L = float(q.s_mm[-1])
    print(f"{stem}: L={L:.0f}mm DS={q.max_percent_stenosis:.0f}% MLD={q.mld_mm:.2f} FFR={f.ffr_distal:.3f} n={prof.s.size}")
    cases.append(dict(id=stem, L=L, ds=q.max_percent_stenosis, mld=q.mld_mm, ffr=f.ffr_distal,
                      res=res, img=img, boxes=boxes, prof=prof, pts=pts, sol=f))

# keep clinically readable cases: moderate path length, a real narrowing, FFR in a plausible range
import os
def tapers(c):
    # a single vessel followed from the ostium is widest in its first third
    r = c["prof"].r; t = r.size // 3
    return r[:t].mean() >= max(r[t:2 * t].mean(), r[2 * t:].mean())
good = [c for c in cases if 40 <= c["L"] <= 200 and 0.5 <= c["ffr"] <= 0.93 and c["ds"] >= 40 and tapers(c)]
good.sort(key=lambda c: c["ffr"])
keep = os.environ.get("KEEP")
pick = [c for c in good if c["id"] in keep.split(",")] if keep else good
print("picked", [(c["id"], round(c["ffr"], 2)) for c in pick])

web = []
for c in pick:
    prof, res, q, sol = c["prof"], c["res"], c["res"].qca, c["sol"]
    r_ref = prof.reference_radius()
    # stent the narrowest point with a catalogue-sized stent, as a cross-check fixture
    i_min = int(np.argmin(prof.r / r_ref))
    s_mid = prof.s[i_min]
    length = 15e-3
    s0 = float(np.clip(s_mid - length / 2, prof.s[0], prof.s[-1] - length))
    dia = float(min([2.25, 2.5, 2.75, 3.0, 3.25, 3.5, 3.75, 4.0], key=lambda d: abs(d - 2 * r_ref[i_min] * 1e3))) * 1e-3
    stented = apply_stents(prof, [Stent(s0, length, dia)])
    post = solve_ffr_batch(stented.r, prof.ds, r_ref, params, r_micro=sol.r_micro)
    pts = c["pts"]  # (row, col) px along the path, same order as the profile
    idx = np.linspace(0, len(pts) - 1, min(160, len(pts))).astype(int)
    Image.fromarray(c["img"]).save(OUT / f"{c['id']}.jpg", quality=86)
    web.append(dict(
        id=c["id"], source=f"ARCADE stenosis/val {c['id']}.png",
        ds=float(prof.ds), s0=float(prof.s[0]),
        r=[round(float(v) * 1e6, 1) for v in prof.r],          # micrometres
        rRef=[round(float(v) * 1e6, 1) for v in r_ref],
        path=[[round(float(p[1]), 1), round(float(p[0]), 1)] for p in pts[idx]],   # x, y px
        pathS=[round(float(v), 5) for v in np.linspace(prof.s[0], prof.s[-1], len(idx))],
        boxes=[[round(v, 1) for v in b] for b in c["boxes"]],
        maxDS=round(c["ds"], 1), mld=round(c["mld"], 2), lengthMm=round(c["L"], 1),
        ffrSolver=round(sol.ffr_distal, 4),
    ))
    fixtures.append(dict(id=c["id"], pre=sol.ffr_distal, rMicro=sol.r_micro,
                         stent=dict(start=s0, length=length, diameter=dia), post=float(post.ffr_distal[0])))

json.dump(dict(params=params.model_dump(), cases=web), open(OUT / "cases.json", "w"), separators=(",", ":"))
json.dump(fixtures, open(OUT / "fixture.json", "w"), indent=1)
print("wrote", len(web))
