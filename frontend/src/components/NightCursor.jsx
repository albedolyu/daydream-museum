import { useEffect, useRef } from 'react'

// 访客的在场：一枚黄铜细环缓缓跟在光标后（不藏原生光标，只是陪着走）
// 桌面细指针限定；hover 可交互物时环放大——像在门把手上停了一下
export default function NightCursor() {
  const ref = useRef(null)
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = ref.current
    let x = -100
    let y = -100
    let cx = -100
    let cy = -100
    let hot = false
    let raf
    const move = (e) => {
      x = e.clientX
      y = e.clientY
      hot = !!(e.target.closest && e.target.closest('a, button, [role="button"]'))
    }
    const loop = () => {
      cx += (x - cx) * 0.16
      cy += (y - cy) * 0.16
      el.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%) scale(${hot ? 1.55 : 1})`
      raf = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', move, { passive: true })
    raf = requestAnimationFrame(loop)
    return () => {
      window.removeEventListener('pointermove', move)
      cancelAnimationFrame(raf)
    }
  }, [])
  return <div ref={ref} aria-hidden className="night-cursor" />
}
