import { useState } from 'react'
import logos from '../data/logos.json'

/** Company or school logo. Falls back to a short name badge when no logo file is there yet. */
export default function Logo({ id, name, label }: { id: string; name: string; label: string }) {
  const file = (logos as Record<string, string>)[id]
  const [broken, setBroken] = useState(false)
  return (
    <span className="logo" title={label}>
      {file && !broken
        ? <img src={`${import.meta.env.BASE_URL}logos/${file}`} alt={`${label} logo`} loading="lazy" onError={() => setBroken(true)} />
        : <b aria-hidden="true">{name}</b>}
    </span>
  )
}
