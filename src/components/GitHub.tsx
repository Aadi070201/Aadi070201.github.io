import { profile, readme, repoFallback } from '../data/profile'
import './GitHub.css'

const LANG_COLOR: Record<string, string> = { Python: '#3572A5', TypeScript: '#3178c6', 'Jupyter Notebook': '#DA5B0B', JavaScript: '#f1e05a' }

export default function GitHub() {
  return (
    <section className="section" id="github">
      <div className="wrap">
        <div className="head gh-head">
          <div>
            <h2 data-node>The code</h2>
            <p className="lede">My project code is private, and I wrote it myself. Each project has a public README with the problem, the approach and the results. I'm happy to walk you through the code or give you access, just ask.</p>
          </div>
          <a className="btn" href={`mailto:${profile.email}?subject=Code%20access`}>Ask for code access</a>
        </div>
        <ul className="repos">
          {repoFallback.map(r => (
            <li key={r.name}>
              <a className="repo" href={readme(r.name)}>
                <b>{r.name.replace(/_/g, ' ')}</b>
                <span className="desc">{r.description}</span>
                <span className="meta">
                  <span><i style={{ background: LANG_COLOR[r.language] ?? 'var(--soft)' }} />{r.language}</span>
                  <span>README</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
