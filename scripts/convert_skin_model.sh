#!/usr/bin/env bash
# Convert the trained Keras skin model to a TensorFlow.js graph model with float16 weights.
# Needs: pip install "tensorflow-cpu==2.17.*" "tensorflowjs==4.22.*" "setuptools<70"
set -euo pipefail
MODEL=${1:-"../SKIN Diseases/models/best_model.keras"}
python -c "import tensorflow as tf; tf.keras.models.load_model('$MODEL').export('/tmp/skin_savedmodel')"
tensorflowjs_converter --input_format=tf_saved_model --output_format=tfjs_graph_model \
  --quantize_float16 '*' /tmp/skin_savedmodel public/skin/model
