"""Train the PokerBot card reader with the project's own generator and CNN, then export for the browser."""
import os, sys, json, random
os.environ['MPLBACKEND'] = 'Agg'; os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'
from PIL import ImageDraw
def _textsize(self, text, font=None, **kw):  # removed in Pillow 10, used by the project's generator
    l, t, r, b = self.textbbox((0, 0), text, font=font); return r - l, b - t
ImageDraw.ImageDraw.textsize = _textsize
SRC = sys.argv[1]; OUT = sys.argv[2]
sys.path.insert(0, SRC); os.chdir(SRC)
import numpy as np, tensorflow as tf
random.seed(7); np.random.seed(7); tf.random.set_seed(7)
import data_sets as ds, model as m
import keras
m.ModelCheckpoint = lambda *a, **k: keras.callbacks.Callback()  # h5 checkpointing breaks on this Keras/NumPy pair; not needed here
ds.generate_data_set(500, ds.TRAINING_IMAGE_DIR); ds.generate_data_set(100, ds.TEST_IMAGE_DIR)
net = m.build_model()
net, hist = m.train_model(net, n_validation=100)
test_acc = m.evaluate_model(net)
# accuracy per noise level, on fresh images from the same generator
per = {}
for nl in [0.0, 0.2, 0.4, 0.6, 0.8]:
    X, y = [], []
    for i in range(300):
        r = random.choice(['J', 'Q', 'K']); X.append(ds.normalize_image(ds.generate_noisy_image(r, nl))); y.append(ds.LABELS.index(r))
    p = net.predict(np.array(X).reshape(-1, 32, 32, 1), verbose=0).argmax(1)
    per[str(nl)] = float((p == np.array(y)).mean())
print('test accuracy', test_acc, 'per noise', per)
# sprite of real generator images for the game: rows = rank x noise level, 8 columns
from PIL import Image
ranks, levels, cols = ['J', 'Q', 'K'], [0.0, 0.15, 0.3, 0.45, 0.6, 0.75], 8
sheet = Image.new('L', (32 * cols, 32 * len(ranks) * len(levels)), 255)
imgs = []
for ri, r in enumerate(ranks):
    for li, nl in enumerate(levels):
        for c in range(cols):
            im = ds.generate_noisy_image(r, nl); sheet.paste(im, (c * 32, (ri * len(levels) + li) * 32)); imgs.append(ds.normalize_image(im))
probs = net.predict(np.array(imgs).reshape(-1, 32, 32, 1), verbose=0)
sheet.save(os.path.join(OUT, 'cards.png'))
json.dump({'ranks': ranks, 'levels': levels, 'cols': cols, 'labels': ds.LABELS, 'testAccuracy': float(test_acc),
           'perNoise': per, 'keras': [[round(float(v), 5) for v in p] for p in probs]}, open(os.path.join(OUT, 'cards.json'), 'w'))
net.export('/tmp/card_saved')
