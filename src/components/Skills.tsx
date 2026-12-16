import { useState, type CSSProperties } from 'react'
import { pipeline, skills } from '../data/profile'
import './Skills.css'

const LEVEL = ['', 'I know my way around it', 'used it in projects', 'shipped it or ran it in production']

/** Skills as a wall of type. The bigger and wider the word, the more real the experience behind it. */
function Group({ g }: { g: (typeof skills)[number] }) {
  const [hot, setHot] = useState<number | null>(null)
  const item = hot === null ? null : g.items[hot]
  return (
    <div className="group">
      <h3>{g.title}</h3>
      <p className="words">
        {g.items.map((it, i) => (
          <button
            key={it.name} className={`w l${it.level}${hot === i ? ' on' : ''}`}
            onMouseEnter={() => setHot(i)} onFocus={() => setHot(i)} onClick={() => setHot(i)}
            aria-describedby={`where-${g.title}`}
          >{it.name}</button>
        ))}
      </p>
      <p className="where" id={`where-${g.title}`} aria-live="polite">
        {item ? <><b>{item.name}</b>, {LEVEL[item.level]}. {item.where[0].toUpperCase() + item.where.slice(1)}.</> : g.blurb}
      </p>
    </div>
  )
}

export default function Skills() {
  return (
    <section className="section" id="skills">
      <div className="wrap">
        <div className="head">
          <h2 data-node>What I'm good at</h2>
          <p className="lede">Bolder means I shipped it or ran it in production. Point at a skill, or tap it, to see where I used it.</p>
        </div>
        <div className="wall">
          {skills.map(g => <Group key={g.title} g={g} />)}
        </div>

        <div className="head ship-head">
          <h2 data-node>How I ship a model</h2>
          <p className="lede">The loop I follow every time, and where I have done each step for real.</p>
        </div>
        <ol className="pipe" data-progress>
          {pipeline.map((p, i) => (
            <li key={p.step} style={{ '--i': i } as CSSProperties}>
              <span className="dot" aria-hidden="true" />
              <h4>{p.step}</h4>
              <p>{p.what}</p>
              <small>{p.proof}</small>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
