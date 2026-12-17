# Aditya Kulkarni, Portfolio

Interactive portfolio of a deep learning engineer for medical imaging. Visitors can **use** the projects in the browser instead of just reading about them.

**Live site:** https://aadi070201.github.io/

The code of my projects is private, and I wrote it myself. Each project has a public README in [`projects/`](projects/). Email me at aadi070201@gmail.com if you'd like to see the code.

![Screenshot](docs/screenshot.png)

## What's inside

| Section | What it does |
|---|---|
| Hero | Who I am and what I do |
| Projects | Case studies with problem, approach, result and stack |
| **Lab** | Eight working demos, listed below |
| Skills | Every skill linked to where it was actually used, plus the MLOps pipeline I follow |
| The code | Links to the public README of every project in [`projects/`](projects/) |
| Experience | Medis, Inner, Philips, Ventura, TU/e |

### The lab (all on real data)

- **Stent planner**: 8 real coronary angiograms from the public ARCADE dataset (CC BY 4.0). My U-Net (ONNX) segments the vessels, QCA measures the lumen, and the reduced-order flow solver from [virtual_stenting](projects/virtual_stenting/) computes FFR. The solver and stent model are ported to TypeScript (`src/lib/ffr.ts`) and unit-tested to match the Python results on every case. The planner runs in a Web Worker.
- **2D/3D registration**: the loop from my Philips project, which aligns a 3D coronary tree from CT with a 2D X-ray. It renders a DRR at the current pose, compares it with the target and corrects the pose until they match, also with a simulated total occlusion. In the project a trained network predicts each correction. In the browser an image-similarity optimiser does it, on a generated 3D tree (`src/lib/registration.ts`, tested). Figures from the paper sit below the demo.
- **Battery defects**: real CT slices of cylindrical EV cells from Inner, scored by PaDiM (ResNet-18, layers 1–3). Heatmaps, an adjustable alarm threshold with a live confusion matrix, and a score strip for every test slice.
- **Drift monitor**: real per-day results from the [Drift-monitor](projects/Drift-monitor/) study, with a ResNet-18 on PneumoniaMNIST and six drift types, plus real X-rays with each drift applied. The CUSUM alarm logic is ported (`src/lib/drift.ts`) and tested against the Python alarms.
- **Nutrition RAG**: the retrieval step of my chatbot (TF-IDF + maximal marginal relevance) over its real knowledge base.
- **Poker bot**: play Kuhn poker against our TU/e PokerBot. Its CNN reads a noisy card image in the browser (TensorFlow.js, same predictions as Keras on all 144 test cards) and the strategy is a port of `agent.py` (`src/lib/kuhn.ts`, tested). The CNN was trained with the project's own code and card generator (`scripts/train_card_reader.py`).
- **Mushroom check**: my Random Forest (15 trees, depth 10) with its scikit-learn pipeline, exported tree by tree and evaluated in the browser (`src/lib/mushroom.ts`). It gives the same probabilities as scikit-learn and the notebook's 97.1% test accuracy (`scripts/export_mushroom.py`).
- **Skin classifier**: my trained MobileNetV2, converted to TensorFlow.js (float16, 5 MB). It runs entirely in the visitor's browser, and its predictions match the Keras model within 0.005.

## Stack

React 18 · TypeScript · Vite · Vitest · ESLint · TensorFlow.js · Web Workers · GitHub Actions · GitHub Pages. No UI framework and no chart library: the charts are plain SVG and canvas.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 40 unit tests, incl. the TS ports checked against the Python results
npm run build      # production build in dist/
```

## Project layout

```
src/
  data/profile.ts      all personal content (jobs, skills, projects): edit here
  data/kb.json         knowledge base used by the RAG demo
  components/          page sections (Hero, Projects, Lab, Skills, GitHub, ...)
  demos/               the five interactive demos
  lib/                 pure, tested logic: ffr.ts, drift.ts, retrieval.ts
public/stent/          ARCADE angiograms + real lumen profiles (cases.json)
public/drift/          real drift-study results + X-ray examples
public/skin/model/     TensorFlow.js skin model
public/battery/        CT slices, PaDiM heatmaps and scores (battery.json)
scripts/               reproducible exports: export_stent_cases.py, export_drift_runs.py,
                       convert_skin_model.sh, padim_battery.py
.github/workflows/     ci.yml (lint, test, build) and deploy.yml (GitHub Pages)
```

## Deploy

1. The two workflow files live in `.github/workflows/` (`ci.yml` and `deploy.yml`).
2. Push this folder to a GitHub repository. Name it `Aadi070201.github.io` to get the address above, or use any name to get `https://aadi070201.github.io/<repo>/`.
3. In the repository settings, go to **Pages** and set **Source: GitHub Actions**.
4. Every push to `main` runs lint, tests and the build, then deploys.

## Regenerating the battery demo

Put the scans in `data/battery/good` and `data/battery/bad` (this folder is git-ignored), then run:

```bash
pip install -r scripts/requirements.txt
python scripts/padim_battery.py
```

It trains on two thirds of the good slices with 8 rotations each and tests on the rest plus all defective slices. It writes the images, heatmaps and `battery.json` to `public/battery/`.

The battery CT scans are from Innertech.ai (Inner) and are shown with their permission. Angiograms: ARCADE dataset, CC BY 4.0. X-rays: PneumoniaMNIST (MedMNIST), CC BY 4.0.

## License

The code is MIT licensed. The CT images are not covered by the MIT license.
