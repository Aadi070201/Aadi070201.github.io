# Mushroom Edibility Prediction

> **The source code is private.** I wrote all of the code in this project myself. If you would like to see it, email me at aadi070201@gmail.com and I will walk you through it or give you access.
>
> Try the model live on my portfolio, [aadi070201.github.io](https://aadi070201.github.io/#lab).

A proof of concept for a foraging app. You enter the features of a mushroom you found (cap shape, colour, gill spacing, stem size and so on) and get an indication of whether it is edible or poisonous.

## What I built

- **Data pipeline** (`pipelines.py`). Numeric features go through median imputation and scaling. Categorical features get a "missing" category and one-hot encoding. Everything is wrapped in a scikit-learn `ColumnTransformer`.
- **Model** (`models.py`). A Random Forest classifier with cross-validation and hyperparameter fine-tuning, plus helpers to save, load and evaluate it.
- **Notebooks**. `training_and_evaluation.ipynb` trains and evaluates the model. `interface_and_prediction.ipynb` is a simple interface for entering a mushroom and getting a prediction.
- **Tests** (`test/`). Unit tests with pytest and behaviour scenarios (`.feature` files) for the prediction flow and user interface.

Data: the Secondary Mushroom dataset.

## Stack

Python, scikit-learn, pandas, Jupyter, pytest
