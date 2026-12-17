# Battery Defect Detection (PaDiM)

> **The source code is private.** I wrote all of the code in this project myself. If you would like to see it, email me at aadi070201@gmail.com and I will walk you through it or give you access.
>
> Try it live on my portfolio, [aadi070201.github.io](https://aadi070201.github.io/#lab).

A small web app that finds defects in CT images of EV battery cells. You upload a scan, and it returns an anomaly score, a verdict (normal or anomalous) and a heatmap showing *where* the model thinks the problem is.

Live demo on Hugging Face: [Aadi070201/battery_detect](https://huggingface.co/spaces/Aadi070201/battery_detect)

## Why anomaly detection

Real defects are rare and each one looks different, so there are never enough labelled examples to train a normal classifier. PaDiM learns only what a **good** cell looks like. Anything that does not fit that picture shows up as a hot spot.

1. A pretrained CNN extracts features at every location of the image.
2. For each location, PaDiM fits a Gaussian to the features of defect-free cells.
3. At inference, every patch gets a Mahalanobis distance to its Gaussian. Together these form the anomaly map. The image score is the highest value in the map.
4. The app smooths the map, overlays it on the scan and draws the predicted defect outline.

This app was part of my internship at Inner (Innertech.ai). There I also trained CNN classifiers for specific fault types, which reached 97% accuracy on cylindrical cells. The CT data belongs to Inner, so no scans are shared.

## Deployment

Every push to `main` runs a GitHub Actions workflow that syncs the code to the Hugging Face Space.

## Stack

Python, PyTorch, Anomalib (PaDiM), OpenCV, Gradio, Hugging Face Spaces, GitHub Actions
