import { useRef, useState } from 'react'
import type { GraphModel } from '@tensorflow/tfjs'
import { CLASSES } from '../data/skin'

// Class order and descriptions from github.com/Aadi070201/Skin-disease (models/class_indices.json, webapp/app.py)

// Real held-out test results (1,546 images): [top-5 accuracy, F1]
const RESULTS: [number, number][] = [
  [0.938, 0.35], [0.783, 0.29], [0.826, 0.37], [0.418, 0.2], [0.296, 0.19], [0.508, 0.28], [0.973, 0.3], [0.433, 0.09], [0.59, 0.12], [0.5, 0], [0.75, 0.21],
  [0.852, 0.35], [0.964, 0.42], [0.745, 0.36], [0.649, 0.17], [0.529, 0.1], [0.853, 0.3], [0.767, 0.78], [0.367, 0.11], [0.5, 0.33], [0.707, 0.59], [0.719, 0.34],
]

type Pred = { i: number; p: number }
let modelPromise: Promise<GraphModel> | null = null
async function getModel() {
  const tf = await import('@tensorflow/tfjs')
  modelPromise ??= tf.loadGraphModel(`${import.meta.env.BASE_URL}skin/model/model.json`)
  return { tf, model: await modelPromise }
}

export default function SkinResults() {
  const [preview, setPreview] = useState<string | null>(null)
  const [preds, setPreds] = useState<Pred[] | null>(null)
  const [status, setStatus] = useState('')
  const [drag, setDrag] = useState(false)
  const [metric, setMetric] = useState<0 | 1>(0)
  const canvas = useRef<HTMLCanvasElement>(null)

  async function classify(file: File) {
    if (!file.type.startsWith('image/')) { setStatus('Please choose an image file.'); return }
    setPreds(null); setStatus('Loading the model (5 MB, first time only)…')
    const src = URL.createObjectURL(file)
    setPreview(src)
    const img = new Image()
    img.src = src
    await img.decode()
    // resize the whole photo to 224×224 and scale to [0, 1], as in training and the Flask app
    const cv = canvas.current!, ctx = cv.getContext('2d')!
    ctx.drawImage(img, 0, 0, 224, 224)
    try {
      const { tf, model } = await getModel()
      setStatus('Running the model in your browser…')
      const probs = tf.tidy(() => {
        const x = tf.browser.fromPixels(cv).toFloat().div(255).expandDims(0)
        return (model.predict(x) as import('@tensorflow/tfjs').Tensor).dataSync()
      })
      setPreds(Array.from(probs).map((p, i) => ({ i, p })).sort((a, b) => b.p - a.p).slice(0, 5))
      setStatus('')
    } catch {
      setStatus('The model could not run in this browser.')
    }
  }

  const rows = RESULTS.map((v, i) => ({ i, v: v[metric] })).sort((a, b) => b.v - a.v)
  return (
    <div className="demo">
      <div>
        <h3>Skin disease classifier</h3>
        <p>This is my trained MobileNetV2, converted to TensorFlow.js and running entirely in your browser. Your photo is never uploaded anywhere. Drop in a close-up of a skin condition and it returns the five most likely of 22 conditions, just like my Flask app.</p>
        <div className="readout"><div>Top-1 accuracy<b>35%</b></div><div>Mean top-5<b className="ok">67%</b></div><div>Chance<b>4.5%</b></div></div>
        <p className="note">Trained on 13,898 photos and tested on 1,546 held-out photos. The browser version gives the same top predictions as the original Keras model, with probabilities within 0.005. Not a diagnosis: see a doctor about anything that worries you. <a href="https://github.com/Aadi070201/Aadi070201.github.io/tree/main/projects/Skin-disease">Project README</a></p>
        <details className="perclass">
          <summary>Test-set accuracy per condition</summary>
          <label className="field" style={{ margin: '10px 0' }}>Show
            <select value={metric} onChange={e => setMetric(+e.target.value as 0 | 1)}><option value={0}>Right answer in the top 5</option><option value={1}>F1 score (top 1)</option></select>
          </label>
          {rows.map(({ i, v }) => (
            <div key={i} className="bar"><span>{CLASSES[i][0]}</span><i><s style={{ width: `${v * 100}%`, background: v >= 0.7 ? 'var(--teal)' : v >= 0.45 ? 'var(--soft)' : 'var(--red)' }} /></i><b>{Math.round(v * 100)}%</b></div>
          ))}
        </details>
      </div>
      <div className="card">
        <label className={`drop${drag ? ' over' : ''}`}
          onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) classify(f) }}>
          {preview ? <img src={preview} alt="your photo" /> : <span>Drop a skin photo here, or click to choose one</span>}
          <input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) classify(f) }} />
        </label>
        <canvas ref={canvas} width={224} height={224} hidden />
        {status && <p className="muted">{status}</p>}
        {preds && (
          <div className="preds">
            {preds.map((p, k) => (
              <div key={p.i} className={k === 0 ? 'top' : ''}>
                <div className="bar"><span>{CLASSES[p.i][0]}</span><i><s style={{ width: `${p.p * 100}%` }} /></i><b>{(p.p * 100).toFixed(1)}%</b></div>
                {k === 0 && <p className="small muted">{CLASSES[p.i][1]}</p>}
              </div>
            ))}
            <p className="small muted">For this condition the right answer was in the top 5 on {Math.round(RESULTS[preds[0].i][0] * 100)}% of test photos.</p>
          </div>
        )}
      </div>
    </div>
  )
}
