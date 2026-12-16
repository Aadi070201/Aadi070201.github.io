import { useCallback, useRef, useState } from 'react'

/** Width of an element, kept up to date with a ResizeObserver (for SVG charts drawn at real size).
 *  Uses a callback ref, so it also works for elements that only appear after data has loaded. */
export function useWidth<T extends Element>(fallback = 600) {
  const [w, setW] = useState(fallback)
  const ro = useRef<ResizeObserver | null>(null)
  const ref = useCallback((el: T | null) => {
    ro.current?.disconnect()
    if (!el) return
    ro.current = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width)))
    ro.current.observe(el)
  }, [])
  return [ref, w] as const
}
