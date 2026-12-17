import { useMemo, useState } from 'react'
import kb from '../data/kb.json'
import { buildIndex, search, type Chunk } from '../lib/retrieval'

const examples = ['how much protein do athletes need', 'is vitamin D from sunlight enough', 'what is the DASH diet', 'how much water during exercise']

export default function NutritionSearch() {
  const index = useMemo(() => buildIndex(kb as Chunk[]), [])
  const [q, setQ] = useState(examples[0])
  const hits = useMemo(() => search(index, q), [index, q])

  return (
    <div className="demo">
      <div>
        <h3>Nutrition chatbot, retrieval step</h3>
        <p>My RAG chatbot only answers from a knowledge base I put together from the USDA guidelines, NIH fact sheets and WHO guidance. This is the part that decides what the language model gets to read. Ask anything.</p>
        <div className="controls">
          <label className="field">Your question<input type="text" value={q} onChange={e => setQ(e.target.value)} /></label>
        </div>
        <div className="row">{examples.map(e => <button key={e} className="btn small" onClick={() => setQ(e)}>{e}</button>)}</div>
        <p className="note">Here TF-IDF and maximal marginal relevance (λ = 0.65) over {kb.length} passages. The real app uses MiniLM embeddings in FAISS, then Llama 3.1 8B via Groq writes the answer from these passages only. <a href="https://github.com/Aadi070201/Aadi070201.github.io/tree/main/projects/Nutrition_chatbot">Project README</a></p>
      </div>
      <div className="card">
        {hits.length ? <>
          <p className="small muted">Passages the model would answer from</p>
          {hits.map(h => (
            <div key={h.text} style={{ borderTop: '1px solid var(--line)', padding: '12px 0' }}>
              <div className="small ok" style={{ fontWeight: 600 }}>{h.topic} · match {h.score.toFixed(2)}</div>
              <div>{h.text}</div>
            </div>
          ))}
        </> : <p>Nothing in the knowledge base covers that, so the bot would say so instead of guessing.</p>}
      </div>
    </div>
  )
}
