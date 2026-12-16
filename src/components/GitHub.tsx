import { useEffect, useState } from 'react'
import { profile, repoFallback } from '../data/profile'
import './GitHub.css'

type Repo = { name: string; description: string | null; language: string | null; stargazers_count?: number; pushed_at?: string; size?: number; fork?: boolean; html_url?: string }

const PINNED = ['virtual_stenting', 'Drift-monitor', 'Battery_app', 'Skin-disease', 'Nutrition_chatbot', 'Chatbot_frontend']
const DESC: Record<string, string> = Object.fromEntries(repoFallback.map(r => [r.name, r.description]))
const MORE: Record<string, string> = { pokerbot: 'Kuhn poker agent with a Keras card reader', Mushroom_predit: 'Edible or not, with scikit-learn pipelines and tests', 'Aadi070201': 'My GitHub profile page' }
const LANG_COLOR: Record<string, string> = { Python: '#3572A5', TypeScript: '#3178c6', 'Jupyter Notebook': '#DA5B0B', JavaScript: '#f1e05a' }

export default function GitHub() {
  const [repos, setRepos] = useState<Repo[]>(repoFallback)
  const [live, setLive] = useState(false)
  const [user, setUser] = useState<{ public_repos: number; followers: number } | null>(null)

  useEffect(() => {
    const base = `https://api.github.com/users/${profile.githubUser}`
    Promise.all([fetch(`${base}/repos?per_page=100&sort=pushed`).then(r => r.json()), fetch(base).then(r => r.json())])
      .then(([rs, u]: [Repo[], { public_repos: number; followers: number }]) => {
        if (!Array.isArray(rs)) return
        const real = rs.filter(r => !r.fork && (r.size ?? 1) > 0)
        real.sort((a, b) => (PINNED.indexOf(a.name) + 1 || 99) - (PINNED.indexOf(b.name) + 1 || 99))
        setRepos(real.slice(0, 9)); setUser(u); setLive(true)
      })
      .catch(() => { /* sandboxed preview or rate limit: keep the static list */ })
  }, [])

  return (
    <section className="section" id="github">
      <div className="wrap">
        <div className="head gh-head">
          <div>
            <h2 data-node>On GitHub</h2>
            <p className="lede">Documented code, with tests and GitHub Actions where it matters. Every README says what the problem is, what came out and how to run it.</p>
          </div>
          <a className="btn" href={profile.github}>@{profile.githubUser}{user ? `, ${user.public_repos} repos` : ''}</a>
        </div>
        <ul className="repos">
          {repos.map(r => (
            <li key={r.name}>
              <a className="repo" href={r.html_url ?? `${profile.github}/${r.name}`}>
                <b>{r.name.replace(/_/g, ' ')}</b>
                <span className="desc">{r.description || DESC[r.name] || MORE[r.name] || 'Code and notes'}</span>
                <span className="meta">
                  {r.language && <span><i style={{ background: LANG_COLOR[r.language] ?? 'var(--soft)' }} />{r.language}</span>}
                  {r.pushed_at && <span>{new Date(r.pushed_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="small muted gh-note">{live ? 'Live from the GitHub API.' : 'My main repositories.'} GitHub Actions run the tests on Drift-monitor, deploy Battery_app, and test and deploy this website.</p>
      </div>
    </section>
  )
}
