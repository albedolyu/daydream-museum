import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { toPng } from 'html-to-image'
import { getExhibit } from '../api'
import { getAnonId } from '../anon'
import TrailMap from '../components/TrailMap'
import Plaque from '../components/Plaque'
import StopList from '../components/StopList'
import ObsessionNote from '../components/ObsessionNote'
import HungArt from '../components/HungArt'
import { EXIT_SCROLL } from '../artworks'

export default function ExhibitPage() {
  const { id } = useParams()
  const location = useLocation()
  // 提交后带 state 直达；刷新/直达路由时回源接口取
  const [exhibit, setExhibit] = useState(
    location.state?.exhibit && location.state.exhibit.id === id ? location.state.exhibit : null
  )
  const [error, setError] = useState('')
  const [focusIndex, setFocusIndex] = useState(null)
  const exportRef = useRef(null)
  // 回展守卫：每件展品的刻版仪式只在本次会话首看时演一遍，再看即所见
  const [entered] = useState(() => sessionStorage.getItem(`exhibit_seen_${id}`) === '1')

  useEffect(() => {
    sessionStorage.setItem(`exhibit_seen_${id}`, '1')
  }, [id])

  useEffect(() => {
    if (exhibit && exhibit.id === id) return
    getExhibit(id, getAnonId())
      .then(setExhibit)
      .catch((e) => setError(e.message))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function download() {
    // 导出分享图：清掉手电筒调暗，冻结提灯/呼吸动画，等字体与重绘就绪再取帧
    setFocusIndex(null)
    exportRef.current.setAttribute('data-exporting', '')
    try {
      await document.fonts.ready
      await new Promise((r) => setTimeout(r, 80))
      const dataUrl = await toPng(exportRef.current, {
        pixelRatio: 2,
        backgroundColor: '#171310',
      })
      const d = new Date()
      const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
        d.getDate()
      ).padStart(2, '0')}`
      const a = document.createElement('a')
      a.download = `出神博物馆_${ymd}.png`
      a.href = dataUrl
      a.click()
    } finally {
      exportRef.current.removeAttribute('data-exporting')
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-6 pt-16 text-center">
        <p className="font-hall text-[13px] text-plaster-dim">{error}</p>
        <Link
          to="/"
          viewTransition
          className="font-hall mt-6 inline-block text-xs text-plaster-dim transition-colors hover:text-plaster"
        >
          ← 回到大厅
        </Link>
      </div>
    )
  }
  if (!exhibit) {
    return (
      <div className="mx-auto max-w-3xl px-6 pt-24 text-center">
        {/* 射灯先亮起来，展品随后到 */}
        <div className="flex flex-col items-center">
          <div
            aria-hidden
            className="kf-cone-rise h-16 w-14"
            style={{
              background: 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(227,194,125,.11), transparent 72%)',
              animationDuration: '800ms',
            }}
          />
          <p className="font-museum mt-2 text-sm tracking-[0.2em] text-plaster-dim">正在取出展品…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pb-24" data-entered={entered || undefined}>
      <div className="rise flex items-center justify-between pt-8">
        <Link
          to="/"
          viewTransition
          className="font-hall -mx-2 -my-3 px-2 py-3 text-sm text-plaster-dim transition-colors hover:text-plaster"
        >
          ← 回到大厅
        </Link>
        <span className="text-right">
          <span className="font-museum block text-sm tracking-widest text-plaster-dim">出神博物馆</span>
          <span className="font-latin block text-[10px] tracking-[0.3em] text-plaster-dim/70 uppercase">
            Museum of Reverie
          </span>
        </span>
      </div>

      {exhibit.mock && (
        <p
          className="rise font-hall mt-6 flex items-center justify-center gap-3 text-xs text-plaster-dim"
          style={{ animationDelay: '100ms' }}
        >
          <span aria-hidden className="h-1 w-1 rotate-45 bg-brass" />
          演示模式 · 策展人不在馆（未配置 API Key），展品为预置样例；执念计数为真实统计
          <span aria-hidden className="h-1 w-1 rotate-45 bg-brass" />
        </p>
      )}
      {exhibit.is_sample && (
        <p
          className="rise font-hall mt-6 flex items-center justify-center gap-3 text-xs text-plaster-dim"
          style={{ animationDelay: '100ms' }}
        >
          <span aria-hidden className="h-1 w-1 rotate-45 bg-brass" />
          馆藏示范 · 虚构展品
          <span aria-hidden className="h-1 w-1 rotate-45 bg-brass" />
        </p>
      )}

      {/* 导出区：轨迹图 + 展签（落款在展签内） */}
      <div ref={exportRef} className="rise mt-6 bg-night" style={{ animationDelay: '150ms' }}>
        <TrailMap
          exhibitId={exhibit.id}
          stops={exhibit.stops}
          distances={exhibit.distances}
          estimated={exhibit.distances_estimated}
          focusIndex={focusIndex}
          onFocusStop={setFocusIndex}
        />
        <Plaque plaque={exhibit.plaque} exhibit={exhibit} />
      </div>

      {/* 细读区（导出区外） */}
      {/* 细读区：预留两行高度（移动端三行），原文换行不再推挤下方登记簿 */}
      <div className="rise mt-6 flex min-h-18 items-center justify-center text-center max-sm:min-h-28" style={{ animationDelay: '400ms' }}>
        {focusIndex == null ? (
          <p key="hint" className="kf-fade-in font-hall text-[13px] text-plaster-dim" style={{ animationDuration: '300ms' }}>
            <span className="mouse-only">把光标放到任意停靠点上，读那一刻的原文。</span>
            <span className="touch-only">点一下任意停靠点，读那一刻的原文。</span>
          </p>
        ) : (
          <p
            key={focusIndex}
            className="kf-fade-in font-museum text-lg leading-loose text-plaster"
            style={{ animationDuration: '300ms' }}
          >
            {`「${exhibit.stops[focusIndex].text}」`}
          </p>
        )}
      </div>

      {exhibit.obsession && <ObsessionNote obsession={exhibit.obsession} />}

      <StopList stops={exhibit.stops} focusIndex={focusIndex} onFocusStop={setFocusIndex} />

      <div className="rise mt-10 flex justify-center gap-8 text-sm" style={{ animationDelay: '700ms' }}>
        <button onClick={download} className="cta-lamp px-5 py-3 tracking-widest sm:py-2">
          带走这件展品
        </button>
        <Link
          to="/wander"
          viewTransition
          className="inline-block border border-brass/60 px-5 py-3 tracking-widest text-plaster-dim transition-colors duration-300 hover:bg-night-lift hover:text-plaster sm:py-2"
        >
          再出神一次
        </Link>
      </div>

      {/* 出口过廊：看完自己的走神，出门路过八百年前的同一件事 */}
      <section className="rise mt-20" style={{ animationDelay: '850ms' }}>
        <div className="flex items-center gap-3" aria-hidden>
          <span className="h-px flex-1 bg-brass/40" />
          <span className="font-hall text-[10px] tracking-[0.3em] text-plaster-dim/80">出口过廊</span>
          <span className="h-px flex-1 bg-brass/40" />
        </div>
        <div className="mx-auto mt-8 max-w-md">
          <HungArt art={EXIT_SCROLL} />
        </div>
      </section>
    </div>
  )
}
