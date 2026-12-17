# vstent: Virtual Stenting Planner

> **The source code is private.** I wrote all of the code in this project myself. If you would like to see it, email me at aadi070201@gmail.com and I will walk you through it or give you access.
>
> Try it live on my portfolio, [aadi070201.github.io](https://aadi070201.github.io/#lab).

> **⚠ Research use only — not for clinical decisions.**
> This software is a research prototype. It is not a medical device, is not validated for
> clinical use, and must never be used to make decisions about real patients.

vstent is a research prototype that:

1. segments coronary vessels in an angiogram image,
2. measures the lumen diameter profile along a user-selected vessel path (2D QCA),
3. computes an FFR pullback curve with a reduced-order physics model and a learned
   surrogate model (ONNX Runtime),
4. lets you place a virtual stent and see the predicted post-PCI FFR,
5. suggests the shortest stent that brings distal FFR back above target.

![Synthetic mode: tandem lesions with the suggested two-stent plan](images/app_synthetic.png)

![Image mode: ARCADE angiogram (CC0), automatic path and suggested plan](images/app_image.png)

## Status

The MVP (milestones M0 to M8) is complete, with a full results report, a progress log and a record of design decisions.

**What the numbers mean:**
- The surrogate's accuracy is its agreement with the reduced-order physics model on synthetic
  vessels, not agreement with invasive FFR.
- It is not faster than that physics model. It exists to build the training → ONNX → app
  pipeline for later 3D-CFD labels.

## Using the app

The planner runs locally in the browser. The red banner is permanent: **research use only**.

1. **Pick the input** in the sidebar:
   - **Synthetic vessel:** a preset (focal, tandem) or a random synthetic vessel.
   - **Angiogram image:** upload a PNG / JPG / DICOM, or pick an ARCADE example; the vessel is
     segmented automatically.
     - Click the start (proximal) and end points on the image, or use *Auto path* or the
       manual row/col form.
     - Set the pixel size; otherwise 0.30 mm/px is assumed and flagged.
2. **Read the results:** the diameter profile (reference, lesions, MLD) and the FFR pullback
   from the solver and the surrogate, with their difference.
3. **Virtual stent** (sidebar): switch on *Place a stent*, choose a catalogue length and
   diameter, and move the start slider. Post-PCI FFR updates immediately. The app warns when a
   stent is oversized for the vessel.
4. **Suggest plan:** shows the shortest plans reaching FFR ≥ 0.90 (top 3, with the solver
   check). Pick one under *Show on plots* to draw it.
5. **Prepare case report:** download the JSON (all assumptions and model versions, no image
   pixels) and a PNG of the plots.

## Limitations

- **Physics:** steady, Newtonian, single-vessel reduced-order model without side branches.
  FFR depends strongly on the assumed microvascular resistance and hyperemic velocity.
- **Surrogate:** trained and evaluated on synthetic vessels labelled by the same model.
- **Segmentation:** trained on one public dataset (ARCADE), whose masks cover only the annotated
  SYNTAX segments.
- **QCA:**
  - a single 2D projection, so overlap and foreshortening;
  - pixel size assumed unless given;
  - crossing vessels can look like narrowings;
  - automatic paths run through branches.
- **Stent model:** it only widens the lumen. Two-stent search is heuristic, and overlapping
  stents are not modelled.
- **No clinical data:** no patient outcomes or invasive FFR were used anywhere.

