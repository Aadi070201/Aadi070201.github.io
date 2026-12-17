import { useState, type CSSProperties } from 'react'
import { projects, readme, type Project } from '../data/profile'
import kb from '../data/kb.json'
import { CLASSES } from '../data/skin'
import './Projects.css'

const ROT = [-1, .8, -.5, 1.1, -.8, .5]
const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`

/** What goes on a film that has no scan: real content from the project itself. */
function Art({ id }: { id: string }) {
  if (id === 'rag') return (
    <span className="art rag">
      {(kb as [string, string][]).slice(8, 13).map(([t, x], i) => <span key={i} className={i === 2 ? 'hit' : ''}><b>{t}</b> {x}</span>)}
    </span>
  )
  if (id === 'skin') return (
    <span className="art skin">{CLASSES.map(([n], i) => <span key={n} className={i % 5 === 2 ? 'hit' : ''}>{n}</span>)}</span>
  )
  return <span className="blank" />
}

function Film({ p, i, onTry }: { p: Project; i: number; onTry: (demo: string) => void }) {
  const [flip, setFlip] = useState(false)
  return (
    <div className="pin" data-tilt style={{ '--rot': `${ROT[i % ROT.length]}deg` } as CSSProperties}>
      <article className={`film${flip ? ' flipped' : ''}`}>
        <div className="face front dark">
          <button className="shot" onClick={() => setFlip(true)} aria-label={`How I built the ${p.title}`}>
            {p.img ? <img src={asset(p.img)} alt="" loading="lazy" /> : <Art id={p.id} />}
            {p.map && <img className="map" src={asset(p.map)} alt="" loading="lazy" />}
            <span className="mark hand">{p.mark}</span>
          </button>
          <span className="kind">{p.kind}</span>
          <h3>{p.title}</h3>
          <p>{p.problem}</p>
          <div className="row">
            <button className="btn small" onClick={() => setFlip(true)}>How I built it</button>
            {p.demo && <button className="btn small primary" onClick={() => onTry(p.demo!)}>Try it</button>}
          </div>
        </div>
        <div className="face back dark">
          <h3>{p.title}</h3>
          <h4>How</h4>
          <p>{p.approach}</p>
          <h4>What came out</h4>
          <p className="result">{p.result}</p>
          <p className="stack">{p.stack.join(', ')}</p>
          <div className="row">
            <button className="btn small" onClick={() => setFlip(false)}>Flip back</button>
            {p.repo && <a className="btn small" href={readme(p.repo)}>README</a>}
            {p.demo && <button className="btn small primary" onClick={() => onTry(p.demo!)}>Try it</button>}
          </div>
        </div>
      </article>
    </div>
  )
}

export default function Projects({ onTry }: { onTry: (demo: string) => void }) {
  return (
    <section className="section" id="projects">
      <div className="wrap">
        <div className="head">
          <h2 data-node>Things I built</h2>
          <p className="lede">Each one goes from raw data to something you can use. Click a film to flip it and read how I built it.</p>
        </div>
        <div className="films">
          {projects.map((p, i) => <Film key={p.id} p={p} i={i} onTry={onTry} />)}
          <div className="pin scrap-pin" data-tilt style={{ '--rot': '1deg' } as CSSProperties}>
            <aside className="scrap">
              <p>Also from TU/e courses.</p>
              <p>A <a href={readme('pokerbot')}>Kuhn poker bot</a> that reads its cards with a CNN and adapts to the other player (group project).</p>
              <p>A <a href={readme('Mushroom_predit')}>mushroom classifier</a> with proper pipelines, tuning and tests.</p>
              <div className="row">
                <button className="btn small primary" onClick={() => onTry('poker')}>Play the poker bot</button>
                <button className="btn small" onClick={() => onTry('mushroom')}>Try the mushroom check</button>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}
