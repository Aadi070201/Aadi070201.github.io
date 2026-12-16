import { profile } from '../data/profile'
import './Nav.css'

// "key" links stay visible on phones
const links: [string, string, boolean][] = [
  ['Projects', '#projects', false],
  ['Lab', '#lab', true],
  ['Skills', '#skills', false],
  ['GitHub', '#github', false],
  ['Experience', '#experience', false],
  ['Contact', '#contact', true],
]

export default function Nav() {
  return (
    <nav className="nav">
      <a href="#top" className="brand">{profile.name}</a>
      <div className="links">
        {links.map(([t, h, key]) => <a key={h} href={h} className={key ? 'key' : ''}>{t}</a>)}
      </div>
    </nav>
  )
}
