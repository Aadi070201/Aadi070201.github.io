"""PaDiM (Defard et al. 2020) on the Inner battery CT slices.

Run from the repo root:  pip install -r scripts/requirements.txt && python scripts/padim_battery.py

Train: good slices only. Test: held-out good slices + all bad slices.
Outputs web assets: scan JPEGs, heatmap PNGs (RGBA), and a JSON with scores.
"""
import glob, json, os, random
import numpy as np, torch, torch.nn.functional as F, torchvision
from PIL import Image
from scipy.ndimage import gaussian_filter
from sklearn.metrics import roc_auc_score

torch.manual_seed(0); random.seed(0); np.random.seed(0)
SRC = "data/battery"            # folders good/ and bad/ with the CT slice PNGs
OUT = "public/battery"; os.makedirs(OUT, exist_ok=True)
S = 256

good = sorted(glob.glob(f"{SRC}/good/150*.png"))
bad = sorted(glob.glob(f"{SRC}/bad/*.png"))
test_good = good[1::3]                       # every third slice held out
train_good = [g for g in good if g not in test_good]
print(len(train_good), "train good |", len(test_good), "test good |", len(bad), "bad")

m = torchvision.models.resnet18()
m.load_state_dict(torchvision.models.ResNet18_Weights.IMAGENET1K_V1.get_state_dict(progress=True))
m.eval()
mean = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1); std = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)

def align(p, angle=0.0):
    """Centre the cell on its can wall, normalise its radius, optionally rotate."""
    raw = Image.open(p).convert("RGB"); a = np.asarray(raw).astype(int)
    rim = (a[..., 0] > 180) & (a[..., 2] < 120)
    ys, xs = np.nonzero(rim); cy, cx = ys.mean(), xs.mean(); R = np.median(np.hypot(ys - cy, xs - cx))
    h = R * 1.06
    im = raw.crop((int(cx - h), int(cy - h), int(cx + h), int(cy + h))).resize((S, S), Image.BILINEAR)
    return im.rotate(angle, resample=Image.BILINEAR, fillcolor=(0, 40, 255)) if angle else im

yy, xx = np.mgrid[:S, :S]; rr = np.hypot(yy - S / 2 + .5, xx - S / 2 + .5) / (S / 2 / 1.06)
ROI = ((rr > 0.22) & (rr < 0.93)).astype(np.float32)          # electrode winding only

def load(p, angle=0.0):
    im = align(p, angle)
    return im, (torch.from_numpy(np.asarray(im)).permute(2, 0, 1).float()[None] / 255 - mean) / std

@torch.no_grad()
def feats(x):
    x = m.maxpool(m.relu(m.bn1(m.conv1(x))))
    l1 = m.layer1(x); l2 = m.layer2(l1); l3 = m.layer3(l2)
    e = torch.cat([l1, F.interpolate(l2, size=l1.shape[-2:], mode="nearest"),
                   F.interpolate(l3, size=l1.shape[-2:], mode="nearest")], 1)
    return e

idx = torch.tensor(sorted(random.sample(range(448), 100)))
E = torch.cat([feats(load(p, ang)[1])[:, idx] for p in train_good for ang in (0, 45, 90, 135, 180, 225, 270, 315)])        # N,100,64,64
N, C, H, W = E.shape
E = E.permute(2, 3, 0, 1).reshape(H * W, N, C)                       # HW,N,C
mu = E.mean(1)                                                       # HW,C
X = E - mu[:, None]
cov = torch.einsum("pnc,pnd->pcd", X, X) / (N - 1) + 0.01 * torch.eye(C)
icov = torch.linalg.inv(cov)

def score(p):
    im, x = load(p)
    e = feats(x)[:, idx][0].permute(1, 2, 0).reshape(H * W, C) - mu
    d = torch.sqrt(torch.einsum("pc,pcd,pd->p", e, icov, e)).reshape(H, W)
    d = F.interpolate(d[None, None], size=(S, S), mode="bilinear", align_corners=False)[0, 0].numpy()
    return im, gaussian_filter(d, 4) * ROI

items = []
for label, paths in [("good", test_good), ("bad", bad), ("train", train_good[::6])]:
    for p in paths:
        im, amap = score(p)
        items.append(dict(path=p, label=label, img=im, map=amap, score=float(amap.max())))

test = [i for i in items if i["label"] != "train"]
y = [1 if i["label"] == "bad" else 0 for i in test]; s = [i["score"] for i in test]
auroc = roc_auc_score(y, s)
lo = float(np.percentile(np.concatenate([i["map"].ravel() for i in test if i["label"] == "good"]), 50))
hi = float(np.percentile(np.concatenate([i["map"].ravel() for i in test if i["label"] == "bad"]), 99.7))
gmax = max(i["score"] for i in test if i["label"] == "good"); bmin = min(i["score"] for i in test if i["label"] == "bad")
print("image AUROC", round(auroc, 4), "| max good", round(gmax, 2), "| min bad", round(bmin, 2), "| map range", round(lo, 2), round(hi, 2))

import matplotlib.cm as cm
rec = []
for k, it in enumerate(items):
    name = f"{it['label']}_{k:02d}"
    it["img"].save(f"{OUT}/{name}.jpg", quality=82)
    t = np.clip((it["map"] - lo) / (hi - lo), 0, 1)
    rgba = (cm.inferno(t) * 255).astype(np.uint8); rgba[..., 3] = (np.clip(t * 1.4, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(rgba).resize((128, 128), Image.BILINEAR).save(f"{OUT}/{name}_map.png", optimize=True)
    slice_no = os.path.basename(it["path"]).split("_")[0].split()[-1]
    rec.append(dict(id=name, label=it["label"], slice=slice_no, score=round(it["score"], 3)))
json.dump(dict(auroc=round(auroc, 4), trainGood=len(train_good), testGood=len(test_good), bad=len(bad),
               maxGood=round(gmax, 3), minBad=round(bmin, 3), items=rec), open(f"{OUT}/battery.json", "w"), indent=1)
print("wrote", len(rec), "items")
