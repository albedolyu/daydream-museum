import { useSyncExternalStore } from 'react'
import { subscribe, snapshot, toggle } from '../audio/gramophone'

// 值夜人的留声机：全站唯一常驻控件，右下角黄铜唱臂
// 关=唱针抬着 / 开=唱针落在唱片上（臂旋落 15° + 一粒 lamp 呼吸点）
// hover 展开小展签：曲名+演奏者。禁止进度条/播放器皮肤——一切科技演示感
let cached = snapshot()
function getSnapshot() {
  const next = snapshot()
  // useSyncExternalStore 需要引用稳定：仅在实际变化时换对象
  if (
    next.on !== cached.on ||
    next.playing !== cached.playing ||
    next.track !== cached.track
  ) {
    cached = next
  }
  return cached
}

export default function Gramophone() {
  const { on, track, playing } = useSyncExternalStore(subscribe, getSnapshot)
  return (
    <div className="gramophone pointer-events-none group fixed right-5 bottom-5 z-50 flex items-end gap-3">
      {/* 小展签：hover/聚焦时浮出 */}
      <div className="gramo-plaque pointer-events-none border border-brass/60 bg-night-lift px-4 py-2.5 text-right opacity-0 transition-opacity duration-300 group-focus-within:opacity-100 group-hover:opacity-100">
        {on && track ? (
          <>
            <p className="font-museum text-[12px] tracking-wide text-plaster">
              《{track.title}》
              <span className="font-latin ml-1 text-[12px] italic">{track.latin}</span>
            </p>
            <p className="font-hall mt-0.5 text-[10px] tracking-[0.08em] text-plaster-dim">
              {track.credit}
              {playing ? '' : ' · 换面中'}
            </p>
            <p className="font-curator mt-1 text-[11px] text-plaster-dim/80">值夜人今晚的唱片</p>
          </>
        ) : (
          <p className="font-curator text-[11px] leading-[1.8] text-plaster-dim">
            值夜人的留声机 · 唱针抬着
            <br />
            替他落下唱针
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        aria-label={on ? '抬起唱针，停下留声机' : '落下唱针，让留声机响起来'}
        className="pointer-events-auto relative flex h-11 w-11 items-center justify-center border border-brass/60 bg-night-lift transition-colors duration-300 hover:border-brass-bright"
      >
        {/* 唱片 + 唱臂线稿：开启时臂旋落 */}
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
          <circle cx="10" cy="13" r="7" stroke="#7E6B4A" strokeWidth="1" />
          <circle cx="10" cy="13" r="2.4" stroke="#7E6B4A" strokeWidth="0.8" />
          <circle cx="10" cy="13" r="0.7" fill="#7E6B4A" />
          <g
            className="gramo-arm"
            style={{
              transformOrigin: '20.5px 4.5px',
              transform: on ? 'rotate(24deg)' : 'rotate(0deg)',
            }}
          >
            <circle cx="20.5" cy="4.5" r="1.6" stroke="#7E6B4A" strokeWidth="1" />
            <path d="M 20.5 6.1 L 20.5 10.5 L 17.2 14.8" stroke="#7E6B4A" strokeWidth="1.1" strokeLinecap="round" />
            <path d="M 17.2 14.8 l -1.3 1.6" stroke="#A8905F" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        </svg>
        {/* 落针时的一粒灯：lamp 白名单最小许可面积 */}
        {on && (
          <span
            aria-hidden
            className="gramo-dot absolute -top-1 -right-1 h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: '#E3C27D' }}
          />
        )}
      </button>
    </div>
  )
}
