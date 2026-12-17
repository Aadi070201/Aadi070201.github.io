# Skin Disease Classifier

> **The source code is private.** I wrote all of the code in this project myself. If you would like to see it, email me at aadi070201@gmail.com and I will walk you through it or give you access.
>
> Try it live on my portfolio, [aadi070201.github.io](https://aadi070201.github.io/#lab).

Upload a photo of a skin condition and get the five most likely diagnoses out of **22 classes**, each with a confidence score and a short plain-language description.

MobileNetV2 (ImageNet) transfer learning in TensorFlow/Keras, with a Flask web app on top.

> Educational project. Not a medical device and not for diagnosis.

![Top-5 accuracy per class](images/top5_accuracy.png)

## Results (held-out test set, 1,546 images)

| Metric | Value |
|---|---|
| Classes | 22 |
| Top-1 accuracy | 35.2% (chance is 4.5%) |
| Mean top-5 accuracy | 66.7% |
| Weighted F1 | 0.34 |
| Parameters | 2.6 M (0.37 M trainable) |

With 22 classes that look alike and a lightweight backbone, top-1 accuracy is modest. That is why the app shows a top-5 list instead of a single answer.

![Training curves](images/training_history.png)

## How it works

1. **Data.** 13,898 training and 1,546 test images in 22 folders (acne, eczema, psoriasis, rosacea, skin cancer, vitiligo, warts and more). The data comes from the public [Kaggle skin disease dataset](https://www.kaggle.com/code/denvermagtibay/skin-disease-classification-with-efficientnet).
2. **Model.** MobileNetV2 pretrained on ImageNet, then global average pooling, then Dense 256 and Dense 128 layers with batch norm and dropout, then a 22-way softmax.
3. **Training.** The new head is trained first with the backbone frozen. Then the top layers are unfrozen and fine-tuned at a lower learning rate. Augmentation and balanced class weights handle the class imbalance. Early stopping and learning-rate reduction are also used.
4. **Evaluation.** The script writes the confusion matrix, per-class precision, recall and F1, top-5 accuracy, the confidence distribution and the training curves.
5. **Web app.** A Flask app loads the saved model and returns the top-5 predictions with descriptions.

## Next steps

- Try a larger backbone such as EfficientNet, at a higher resolution
- Clean the mixed `Unknown_Normal` class
- Calibrate the confidences so they can be trusted
