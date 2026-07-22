import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom'
import Lenis from 'lenis'
import MuseumHome from './pages/MuseumHome'
import WanderRoom from './pages/WanderRoom'
import ExhibitPage from './pages/ExhibitPage'
import Gramophone from './components/Gramophone'
import NightCursor from './components/NightCursor'
import { initFromStorage } from './audio/gramophone'

// 前进导航回到页顶（暗转把跳变盖在黑里）；返回键交给浏览器恢复原位
function ScrollToTop() {
  const { pathname } = useLocation()
  const navType = useNavigationType()
  useEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

export default function App() {
  // 回访且上次开着留声机：首次触碰页面任意处时落针（合法用户手势）
  useEffect(() => {
    initFromStorage()
  }, [])
  // 夜巡的步速：Lenis 平滑滚动（基于原生滚动，scroll-timeline 与锚点照常工作）
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 3) })
    let raf = requestAnimationFrame(function loop(time) {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    })
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
    }
  }, [])
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<MuseumHome />} />
        <Route path="/wander" element={<WanderRoom />} />
        <Route path="/exhibit/:id" element={<ExhibitPage />} />
        {/* 走错展厅的访客直接引回大厅 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {/* 留声机与访客光标环跨页存续，挂在 Routes 之外 */}
      <Gramophone />
      <NightCursor />
    </BrowserRouter>
  )
}
