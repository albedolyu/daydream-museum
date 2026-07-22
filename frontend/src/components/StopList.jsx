// tone → 情绪色（与 index.css @theme 一致，五种夜里的光）
const TONE_COLOR = {
  平静: '#A9B892',
  焦灼: '#D97757',
  怀念: '#D3A24E',
  跳脱: '#8FB3CC',
  低落: '#9C93B8',
}

// 夜巡登记簿：序号 + topic + tone 色点 + dwell 圆点数 + 原文；hover 与轨迹图手电筒双向联动
export default function StopList({ stops, focusIndex, onFocusStop }) {
  return (
    <div className="mt-8 border-t border-brass/50" onMouseLeave={() => onFocusStop && onFocusStop(null)}>
      {stops.map((s, i) => {
        const color = TONE_COLOR[s.tone] || TONE_COLOR['平静']
        return (
          <div
            key={i}
            onMouseEnter={() => onFocusStop && onFocusStop(i)}
            className={`rise flex items-baseline gap-4 border-b border-brass/30 px-2 py-3 transition-[background-color,box-shadow] duration-300 ${
              focusIndex === i ? 'bg-night-desk shadow-[inset_2px_0_0_#E3C27D]' : ''
            }`}
            style={{ animationDelay: `${550 + i * 60}ms` }}
          >
            {/* 铜版数字声部：与首页图录号同一套 */}
            <span className="font-latin w-6 shrink-0 text-[13px] tracking-[0.08em] text-plaster-dim">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="font-museum shrink-0 text-[15px] tracking-wide text-plaster">{s.topic}</span>
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 self-baseline rounded-full"
              style={{ backgroundColor: color, boxShadow: '0 0 8px ' + color + '66' }}
            />
            <span aria-hidden className="font-hall shrink-0 text-[11px] tracking-widest">
              <span className="text-brass-bright">{'●'.repeat(s.dwell)}</span>
              <span className="text-brass/30">{'○'.repeat(5 - s.dwell)}</span>
            </span>
            {/* 情绪与停留的文本形态：全站唯一，供屏幕阅读器与色觉障碍访客 */}
            <span className="sr-only">{`${s.tone}，停留 ${s.dwell}/5`}</span>
            <span className="font-hall text-xs leading-relaxed text-plaster-dim">{s.text}</span>
          </div>
        )
      })}
    </div>
  )
}
