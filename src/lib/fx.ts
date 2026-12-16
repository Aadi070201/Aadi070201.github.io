import { useEffect } from 'react'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/**
 * One scroll loop for the whole page. It writes CSS variables, and the CSS does the rest.
 *  --s on <html>: how far the hero has scrolled away (0 to 1)
 *  --r on [data-tilt]: where the element sits in the viewport (-0.5 top, 0 centre, 0.5 bottom)
 *  --pp on [data-progress]: how far the reader has scrolled through the element (0 to 1)
 */
export function useScrollFx() {
  useEffect(() => {
    if (reduced()) return
    let raf = 0
    const run = () => {
      raf = 0
      const vh = innerHeight, root = document.documentElement
      root.style.setProperty('--s', clamp(scrollY / (vh * 0.8)).toFixed(3))
      document.querySelectorAll<HTMLElement>('[data-tilt]').forEach(el => {
        const r = el.getBoundingClientRect()
        if (r.bottom < -200 || r.top > vh + 200) return
        el.style.setProperty('--r', clamp((r.top + r.height / 2) / vh - 0.5, -0.8, 0.8).toFixed(3))
      })
      document.querySelectorAll<HTMLElement>('[data-progress]').forEach(el => {
        const r = el.getBoundingClientRect()
        el.style.setProperty('--pp', clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35)).toFixed(3))
      })
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    run()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])
}
