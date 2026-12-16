import { useEffect, useRef, useState } from 'react'
import './Vessel.css'

type Geo = { h: number; w: number; x0: number; trunk: string; branches: { d: string; y: number; x: number }[] }

const wiggle = (x0: number, y: number) => x0 + Math.sin(y / 170) * 9 + Math.sin(y / 47) * 3

/**
 * A vessel that runs down the left edge of the whole page and fills with contrast as you scroll,
 * branching off to every section title. Measured from the real layout, redrawn on resize.
 */
export default function Vessel() {
  const [geo, setGeo] = useState<Geo | null>(null)
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const main = document.querySelector('main')!
    const measure = () => {
      if (innerWidth < 900) { setGeo(null); return }
      const top = main.getBoundingClientRect().top + scrollY
      const nodes = [...main.querySelectorAll<HTMLElement>('[data-node]')].map(el => {
        const r = el.getBoundingClientRect()
        return { x: r.left - 16, y: r.top + scrollY - top + Math.min(r.height, 90) / 2 }
      })
      if (!nodes.length) return
      const x0 = Math.max(20, Math.min(46, nodes[0].x / 2))
      const h = main.scrollHeight
      let trunk = `M${wiggle(x0, 0).toFixed(1)} 0`
      for (let y = 24; y <= h; y += 24) trunk += `L${wiggle(x0, y).toFixed(1)} ${y}`
      const branches = nodes.map(n => {
        const ty = n.y - 70, tx = wiggle(x0, ty)
        return { y: ty, x: n.x, d: `M${tx.toFixed(1)} ${ty.toFixed(1)} C${(tx + 6).toFixed(1)} ${(n.y - 20).toFixed(1)} ${(n.x - 40).toFixed(1)} ${n.y.toFixed(1)} ${n.x.toFixed(1)} ${n.y.toFixed(1)}` }
      })
      setGeo({ h, w: Math.max(...nodes.map(n => n.x)) + 12, x0, trunk, branches })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(main)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!geo || !svg.current) return
    const el = svg.current
    const trunk = el.querySelector<SVGPathElement>('.trunk')!
    const branches = [...el.querySelectorAll<SVGPathElement>('.branch')]
    const bulbs = [...el.querySelectorAll<SVGCircleElement>('.bulb')]
    const tip = el.querySelector<SVGCircleElement>('.tip')!
    let raf = 0
    const run = () => {
      raf = 0
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4
      const reach = atEnd ? geo.h : Math.min(geo.h, scrollY + innerHeight * 0.62)
      trunk.style.strokeDashoffset = String(1 - reach / geo.h)
      tip.setAttribute('cx', wiggle(geo.x0, reach).toFixed(1))
      tip.setAttribute('cy', reach.toFixed(1))
      geo.branches.forEach((b, i) => {
        const k = Math.min(1, Math.max(0, (reach - b.y) / 110))
        branches[i].style.strokeDashoffset = String(1 - k)
        bulbs[i].style.opacity = k >= 1 ? '1' : '0'
      })
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    run()
    addEventListener('scroll', on, { passive: true })
    return () => { removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [geo])

  if (!geo) return null
  return (
    <svg ref={svg} className="vessel" style={{ height: geo.h, width: geo.w }} aria-hidden="true">
      <path className="ghost" d={geo.trunk} />
      <path className="trunk" d={geo.trunk} pathLength={1} />
      {geo.branches.map((b, i) => (
        <g key={i}>
          <path className="branch" d={b.d} pathLength={1} />
          <circle className="bulb" cx={b.x} cy={b.y + 70} r={5} />
        </g>
      ))}
      <circle className="tip" r={7} />
    </svg>
  )
}
