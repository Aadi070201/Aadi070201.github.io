"""Rebuild the mushroom Random Forest with the project's own code and export it for the browser."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.getcwd())
from data_loader import load_data, split_train_test, FEATURES, NUMERICAL, TARGET
from pipelines import build_pipeline, train_pipeline, apply_pipeline
from models import build_model, train_model

OUT = sys.argv[1]
data = load_data()
train_set, test_set = split_train_test(data)
pipe = train_pipeline(build_pipeline(), train_set)
X_train, y_train = apply_pipeline(pipe, train_set)
X_test, y_test = apply_pipeline(pipe, test_set)
model = train_model(build_model({'max_depth': 10, 'min_samples_split': 2, 'n_estimators': 15}), X_train, y_train)
pred = model.predict(X_test)
y = np.asarray(y_test)
tp=int(((pred==1)&(y==1)).sum()); tn=int(((pred==0)&(y==0)).sum()); fp=int(((pred==1)&(y==0)).sum()); fn=int(((pred==0)&(y==1)).sum())
acc=(tp+tn)/len(y); print('accuracy', acc, 'TP',tp,'TN',tn,'FP',fp,'FN',fn)

num_pipe, cat_pipe = pipe.named_transformers_['pipeline-1'], pipe.named_transformers_['pipeline-2']
num_feats = list(pipe.transformers_[0][2]); cat_feats = list(pipe.transformers_[1][2])
imp, sc = num_pipe.steps[0][1], num_pipe.steps[1][1]
ohe = cat_pipe.steps[1][1]
X_dense = lambda X: X.toarray() if hasattr(X, 'toarray') else X
trees = []
for est in model.estimators_:
    t = est.tree_
    v = t.value[:, 0, :]; v = v / v.sum(1, keepdims=True)
    cls = list(model.classes_); k = cls.index(1)
    trees.append({'f': t.feature.tolist(), 't': [round(float(x), 6) for x in t.threshold], 'l': t.children_left.tolist(), 'r': t.children_right.tolist(), 'p': [round(float(x), 5) for x in v[:, k]]})
# importances summed back to the original features
names = num_feats + [f for f, cats in zip(cat_feats, ohe.categories_) for _ in cats]
imp_by = {}
for n, w in zip(names, model.feature_importances_): imp_by[n] = imp_by.get(n, 0) + float(w)
# examples from the held-out test set
rng = np.random.default_rng(3)
ex = []
for lab in (1, 0, 1, 0):
    rows = test_set[test_set[TARGET] == lab]
    r = rows.iloc[int(rng.integers(len(rows)))]
    ex.append({'edible': int(lab), 'x': {f: (None if (isinstance(r[f], float) and np.isnan(r[f])) else (float(r[f]) if f in NUMERICAL else str(r[f]))) for f in FEATURES}})
model_json = {
    'num': [{'name': f, 'median': float(m), 'mean': float(mu), 'scale': float(s)} for f, m, mu, s in zip(num_feats, imp.statistics_, sc.mean_, sc.scale_)],
    'cat': [{'name': f, 'cats': [str(c) for c in cats]} for f, cats in zip(cat_feats, ohe.categories_)],
    'trees': trees, 'importance': imp_by, 'examples': ex, 'labels': FEATURES,
    'test': {'n': int(len(y)), 'accuracy': acc, 'tp': tp, 'tn': tn, 'fp': fp, 'fn': fn},
}
json.dump(model_json, open(os.path.join(OUT, 'mushroom_model.json'), 'w'), separators=(',', ':'))
# fixture: raw rows and sklearn probabilities, to test the TypeScript port
sample = test_set.sample(40, random_state=1)
Xs = apply_pipeline(pipe, sample)[0]
probs = model.predict_proba(Xs)[:, list(model.classes_).index(1)]
fx = [{'x': {f: (None if (isinstance(row[f], float) and np.isnan(row[f])) else (float(row[f]) if f in NUMERICAL else str(row[f]))) for f in FEATURES}, 'p': round(float(p), 6)} for (_, row), p in zip(sample.iterrows(), probs)]
json.dump(fx, open(os.path.join(OUT, 'mushroom_fixture.json'), 'w'), indent=0)
print('nodes', sum(len(t['f']) for t in trees), 'size', os.path.getsize(os.path.join(OUT, 'mushroom_model.json')))
