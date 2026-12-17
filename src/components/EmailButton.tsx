import { useEffect, useRef, useState } from 'react'
import { profile } from '../data/profile'
import './EmailButton.css'

/**
 * A button that opens a small panel with three ways to reach me. A plain mailto link does
 * nothing on computers without a mail app, which is common with webmail.
 */
export default function EmailButton({ label, subject, primary }: { label: string; subject?: string; primary?: boolean }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const q = subject ? encodeURIComponent(subject) : ''
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${profile.email}${q ? `&su=${q}` : ''}`
  const mailto = `mailto:${profile.email}${q ? `?subject=${q}` : ''}`

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close) }
  }, [open])

  const copy = async () => {
    try { await navigator.clipboard.writeText(profile.email) } catch {
      const t = document.createElement('textarea'); t.value = profile.email; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove()
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="email-btn" ref={box}>
      <button className={`btn${primary ? ' primary' : ''}`} aria-expanded={open} onClick={() => setOpen(o => !o)}>{label}</button>
      {open && (
        <div className="email-pop" role="dialog" aria-label="Ways to email Aditya">
          <p>{profile.email}</p>
          <button className="btn small primary" onClick={copy}>{copied ? 'Copied' : 'Copy email'}</button>
          <a className="btn small" href={gmail} target="_blank" rel="noopener">Write in Gmail</a>
          <a className="btn small" href={mailto}>Open mail app</a>
        </div>
      )}
    </div>
  )
}
