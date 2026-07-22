import { useMemo } from 'react'

// ── 《出神漫游图志》：依出神者口述测绘、铜版蚀刻、手工敷彩的馆藏图版 ──
// 材质纪律：纸上只有四种物质——墨三档（一切刻线/符号/文字）、水彩五色（只用于数据）、
// 铜（仅铜印）、灯光（仅终点灯/提灯/focus 三处光语义，禁数据编码）。
// 色值硬编码为组件内常量（导出不依赖 CSS 变量解析）
const PAPER = '#D6C8A2'         // 陈纸基底
const PAPER_LIGHT = '#E0D6B4'   // 纸心受光 / 题匾底 / 比例尺亮格
const PAPER_SHADE = '#C2B38A'   // 纸缘老化
const PAPER_BRIGHT = '#E9DFBE'  // 起点留白地块 / 版痕高光
const INK = '#3E3123'           // 主刻线/符号/站名/图廓
const INK_MID = '#66543A'       // 墨路/批注/编号/次级字
const INK_FAINT = '#8F7D5B'     // 划痕构稿线
const FOX = '#B99F6B'           // 纸斑
const BRASS = '#7E6B4A'         // 仅铜印
const LAMP = '#E3C27D'          // 仅终点灯/提灯/focus
// 情绪五色：与 index.css @theme / StopList 色点同源，只用于数据（敷彩与彩例）
const TONE_COLOR = {
  平静: '#A9B892',
  焦灼: '#D97757',
  怀念: '#D3A24E',
  跳脱: '#8FB3CC',
  低落: '#9C93B8',
}
const KEY_CHAR = { 平静: '静', 焦灼: '焦', 怀念: '念', 跳脱: '跳', 低落: '低' }
const CN_NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八']
// 字体三声部（硬编码栈，html-to-image 导出安全）
const SERIF = '"Noto Serif SC", Georgia, "Songti SC", "STSong", "SimSun", serif'
const HAND = '"LXGW WenKai Screen", "Kaiti SC", "STKaiti", "KaiTi", serif'
const LATIN = '"Cormorant Garamond", Georgia, "Times New Roman", serif'

const W = 820
const H = 520
// 四向边距：上带让题匾、下带让比例尺/彩例/罗盘、右带让铜印
const PADL = 76
const PADR = 76
const PADT = 96
const PADB = 96

// 聚落符号外圈半径 = 停留时长（5..11）
const radiusOfStop = (s) => 3.5 + Math.min(5, Math.max(1, s.dwell || 1)) * 1.5

// mulberry32：确定性伪随机（种子来自展品 id），同一展品每次形态一致
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// 蜿蜒行走布局：步长∝语义距离，转角左右交替，最后等比 fit 进图廓内侧
function computeLayout(id, stops, distances) {
  const n = stops.length
  if (n === 1) return { pts: [{ x: 410, y: 260 }], norm: [], scale: 1 }

  const min = Math.min(...distances)
  const max = Math.max(...distances)
  const norm = distances.map((d) => (max === min || n < 3 ? 0.5 : (d - min) / (max - min)))

  const seed = [...(id || 'exhibit')].reduce((s, c) => s + c.charCodeAt(0), 0)
  const rng = mulberry32(seed)

  const pts = [{ x: 0, y: 0 }]
  let angle = -10 + (rng() - 0.5) * 20 // 度
  for (let i = 1; i < n; i++) {
    const step = 70 + norm[i - 1] * 110
    const turn = (32 + norm[i - 1] * 36) * (i % 2 ? -1 : 1) + (rng() - 0.5) * 16
    angle += turn
    const rad = (angle * Math.PI) / 180
    pts.push({ x: pts[i - 1].x + step * Math.cos(rad), y: pts[i - 1].y + step * Math.sin(rad) })
  }

  // 包围盒等比缩放平移进画布
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const scale = Math.min(
    (W - PADL - PADR) / Math.max(maxX - minX, 1e-6),
    (H - PADT - PADB) / Math.max(maxY - minY, 1e-6)
  )
  const ox = PADL + (W - PADL - PADR - (maxX - minX) * scale) / 2
  const oy = PADT + (H - PADT - PADB - (maxY - minY) * scale) / 2
  return {
    pts: pts.map((p) => ({ x: ox + (p.x - minX) * scale, y: oy + (p.y - minY) * scale })),
    norm,
    scale,
  }
}

// 图版家具保留盒：站名标签永不压题匾/比例尺/彩例/罗盘/铜印
const FURNITURE = [
  { x1: 292, y1: 16, x2: 528, y2: 86 },   // 题匾
  { x1: 40, y1: 440, x2: 282, y2: 488 },  // 比例尺+微图例
  { x1: 326, y1: 450, x2: 502, y2: 478 }, // 彩例
  { x1: 726, y1: 428, x2: 782, y2: 482 }, // 罗盘
  { x1: 752, y1: 46, x2: 794, y2: 148 },  // 铜印
]

// 标签放位：上下交替为基调，与已放标签/家具撞框时依次试另一侧/更远档，全撞则用最后一档
function placeLabels(pts, stops, radiusOf) {
  const boxes = FURNITURE.map((b) => ({ ...b }))
  return pts.map((p, i) => {
    const r = radiusOf(stops[i])
    // 重名站带互见小注，包围盒加宽；字宽因子按移动端 CSS 补偿后的实效估算
    const isDup = stops.slice(0, i).some((t) => t.topic === stops[i].topic)
    const w = 18 + Math.max(stops[i].topic.length, 2) * 13.5 + (isDup ? 30 : 0)
    const candidates = [
      { x: p.x, y: p.y - (r + 10) },
      { x: p.x, y: p.y + (r + 18) },
      { x: p.x, y: p.y - (r + 26) },
      { x: p.x, y: p.y + (r + 34) },
    ]
    const order = i % 2 === 0 ? [0, 1, 2, 3] : [1, 0, 3, 2]
    const mkbox = (c) => ({ x1: c.x - w / 2, y1: c.y - 14, x2: c.x + w / 2, y2: c.y + 6 })
    const clash = (b) => boxes.some((o) => !(b.x2 < o.x1 || b.x1 > o.x2 || b.y2 < o.y1 || b.y1 > o.y2))
    let pick = candidates[order[order.length - 1]]
    for (const oi of order) {
      if (!clash(mkbox(candidates[oi]))) {
        pick = candidates[oi]
        break
      }
    }
    boxes.push(mkbox(pick))
    return pick
  })
}

// 相邻点二次贝塞尔分段：控制点沿法线交替偏移，弧度∝语义距离（弦≈弧，步距读数诚实）
function buildSegments(pts, norm) {
  const segs = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const mx = (a.x + b.x) / 2
    const my = (a.y + b.y) / 2
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.max(Math.hypot(dx, dy), 1e-6)
    const side = i % 2 ? 1 : -1
    const off = 12 + (norm[i - 1] ?? 0.5) * 14
    const c = { x: mx + (-dy / len) * off * side, y: my + (dx / len) * off * side }
    segs.push({
      d: `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${c.x.toFixed(1)} ${c.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
      a,
      b,
      c,
    })
  }
  return segs
}

// Q 曲线取点与切向
const qPoint = (s, t) => {
  const u = 1 - t
  return {
    x: u * u * s.a.x + 2 * u * t * s.c.x + t * t * s.b.x,
    y: u * u * s.a.y + 2 * u * t * s.c.y + t * t * s.b.y,
  }
}
const qTangent = (s, t) => {
  const u = 1 - t
  return {
    x: 2 * u * (s.c.x - s.a.x) + 2 * t * (s.b.x - s.c.x),
    y: 2 * u * (s.c.y - s.a.y) + 2 * t * (s.b.y - s.c.y),
  }
}
const rot = (v, deg) => {
  const a = (deg * Math.PI) / 180
  return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) }
}

// 每站累计弧长占比：入场时序用——笔尖描到哪站，哪站在其身后显影
function arcFractions(pts, segs) {
  if (pts.length <= 1) return [0]
  const lens = segs.map((s) => {
    let L = 0
    let px = s.a.x
    let py = s.a.y
    for (let k = 1; k <= 24; k++) {
      const p = qPoint(s, k / 24)
      L += Math.hypot(p.x - px, p.y - py)
      px = p.x
      py = p.y
    }
    return L
  })
  const total = lens.reduce((a, b) => a + b, 0) || 1
  const frac = [0]
  let acc = 0
  for (const L of lens) {
    acc += L
    frac.push(acc / total)
  }
  return frac
}

function toRoman(n) {
  const table = [
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ]
  let s = ''
  for (const [v, r] of table) while (n >= v) { s += r; n -= v }
  return s
}

export default function TrailMap({ exhibitId, stops, distances, estimated, focusIndex, onFocusStop }) {
  const geo = useMemo(() => {
    const seedNum = [...(exhibitId || 'exhibit')].reduce((s, c) => s + c.charCodeAt(0), 0)
    const layout = computeLayout(exhibitId, stops, distances)
    const { pts, norm, scale } = layout
    const segs = buildSegments(pts, norm)
    const frac = arcFractions(pts, segs)
    const labelPos = placeLabels(pts, stops, (s) => radiusOfStop(s) + (s.dwell >= 4 ? 6.5 : 2.5))

    // 确定性纪律：任何新增随机消费者必须开独立 xor 流（mulberry32(seed ^ 新常数)），
    // 禁止在既有流中插队消费——否则同一展品的既有形态会整体漂移。
    // rngPlate 固定 18 次消费：纸斑 4×(cx,cy,r,opacity)=16 → 铜印歪角 → 罗盘歪角
    const rngPlate = mulberry32(seedNum ^ 0x9e3779b9)
    const foxing = Array.from({ length: 4 }, () => ({
      cx: 60 + rngPlate() * 700,
      cy: 50 + rngPlate() * 420,
      r: 9 + rngPlate() * 17,
      opacity: 0.05 + rngPlate() * 0.04,
    }))
    const sealTilt = (rngPlate() - 0.5) * 4
    const compassTilt = (rngPlate() - 0.5) * 8

    // rngStipple 按站序消费：敷彩错版偏移 2 次（每站必消费）→ 该站点刻 N×(角抖,径抖)
    const rngStipple = mulberry32(seedNum ^ 0x85ebca6b)
    const wash = []
    const stipple = []
    stops.forEach((s, i) => {
      wash.push({ dx: (rngStipple() - 0.5) * 3.6, dy: (rngStipple() - 0.5) * 3.6 })
      const dots = []
      if (i > 0) {
        const r = radiusOfStop(s)
        const N = 4 + 2 * Math.min(5, Math.max(1, s.dwell || 1))
        const inner = Math.ceil(N * 0.6)
        for (let k = 0; k < N; k++) {
          const isIn = k < inner
          const count = isIn ? inner : N - inner
          const idx = isIn ? k : k - inner
          const [a0, a1] = isIn ? [20, 120] : [30, 110] // SVG y 向下，此区间=右下方，全图统一左上光源
          const base = count > 1 ? a0 + ((a1 - a0) * idx) / (count - 1) : (a0 + a1) / 2
          const ang = ((base + (rngStipple() - 0.5) * 8) * Math.PI) / 180
          const rad = (isIn ? r + 2.4 : r + 4.4) + (rngStipple() - 0.5) * 1
          dots.push({ x: pts[i].x + rad * Math.cos(ang), y: pts[i].y + rad * Math.sin(ang) })
        }
      }
      stipple.push(dots)
    })

    // 方向倒刺：每段 t=0.38 处人字，尖朝行进方向
    const barbs = segs.map((s) => {
      const P = qPoint(s, 0.38)
      const T = qTangent(s, 0.38)
      const tl = Math.hypot(T.x, T.y) || 1
      const back = { x: -T.x / tl, y: -T.y / tl }
      return [26, -26].map((deg) => {
        const d = rot(back, deg)
        return { x1: P.x, y1: P.y, x2: P.x + d.x * 3.2, y2: P.y + d.y * 3.2 }
      })
    })

    // 远跳批注：这一跳走了很远，制图师在旁手写坦白
    // 双门槛：归一化 >0.75（图内最远档）且绝对距离 ≥0.55（真的远），防止"没走远的漫游"也被批注
    const farjumps = segs.map((s, i) => {
      if (!((norm[i] ?? 0) > 0.75 && (distances[i] ?? 0) >= 0.55)) return null
      const M = { x: (s.a.x + 2 * s.c.x + s.b.x) / 4, y: (s.a.y + 2 * s.c.y + s.b.y) / 4 }
      const chord = { x: s.b.x - s.a.x, y: s.b.y - s.a.y }
      const cl = Math.hypot(chord.x, chord.y) || 1
      let nx = -chord.y / cl
      let ny = chord.x / cl
      const mid = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 }
      if (nx * (s.c.x - mid.x) + ny * (s.c.y - mid.y) < 0) {
        nx = -nx
        ny = -ny
      }
      let theta = (Math.atan2(chord.y, chord.x) * 180) / Math.PI
      if (theta > 90) theta -= 180
      if (theta < -90) theta += 180
      // 陡段批注改逐字直书（与铜印/「入口」竖排同制度），躺倒的字认不出
      const vertical = Math.abs(theta) > 60
      const off = vertical ? 13 : 10
      return { M, tx: M.x + nx * off, ty: M.y + ny * off, theta: vertical ? 0 : theta, vertical }
    })

    // 收笔尾：墨路越过末站，三段渐短渐弱虚线溶解——念头没收笔
    let tail = null
    if (segs.length) {
      const s = segs[segs.length - 1]
      let ux = s.b.x - s.c.x
      let uy = s.b.y - s.c.y
      let ul = Math.hypot(ux, uy)
      if (ul < 1e-6) {
        ux = s.b.x - s.a.x
        uy = s.b.y - s.a.y
        ul = Math.hypot(ux, uy) || 1
      }
      ux /= ul
      uy /= ul
      const E = pts[pts.length - 1]
      const rOut = radiusOfStop(stops[stops.length - 1]) + 2
      tail = [
        { f: rOut + 4, t: rOut + 10, w: 1.05, o: 0.8 },
        { f: rOut + 14, t: rOut + 17.5, w: 0.9, o: 0.5 },
        { f: rOut + 22.5, t: rOut + 24.3, w: 0.75, o: 0.3 },
      ].map((d) => ({ x1: E.x + ux * d.f, y1: E.y + uy * d.f, x2: E.x + ux * d.t, y2: E.y + uy * d.t, w: d.w, o: d.o }))
    }

    // 语义比例尺（仅 n≥3）：等格 = 等归一化语义增量，禁标绝对数值
    let bar = null
    if (stops.length >= 3) {
      const f = [1, 0.5, 0.25, 0.125, 0.0625].find((v) => 110 * scale * v <= 150) ?? 0.0625
      bar = { L: 110 * scale * f }
    }

    return { seedNum, pts, norm, scale, segs, frac, labelPos, foxing, sealTilt, compassTilt, wash, stipple, barbs, farjumps, tail, bar }
  }, [exhibitId, stops, distances])

  const { seedNum, pts, norm, segs, frac, labelPos, foxing, sealTilt, compassTilt, wash, stipple, barbs, farjumps, tail, bar } = geo

  // defs/filter id 前缀带展品 id：防多图挂载 / 导出时互相污染
  const gid = String(exhibitId || 'x').replace(/[^a-zA-Z0-9_-]/g, '') || 'x'

  const fullD = segs.length
    ? `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} ` +
      segs.map((s) => `Q ${s.c.x.toFixed(1)} ${s.c.y.toFixed(1)} ${s.b.x.toFixed(1)} ${s.b.y.toFixed(1)}`).join(' ')
    : ''

  const colorOf = (s) => TONE_COLOR[s.tone] || TONE_COLOR['平静']
  const n = stops.length
  const dWash = (i) => Math.round(500 + 1600 * frac[i])
  const dNode = (i) => Math.round(600 + 1600 * frac[i])
  const dLabel = (i) => Math.round(750 + 1600 * frac[i])

  const startR = radiusOfStop(stops[0])

  return (
    <div>
      <div className="art-frame">
        <div className="art-frame-inner">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`出神漫游图版：共 ${n} 站的走神轨迹，各站情绪与停留详见下方登记簿`}
            className={`block w-full ${focusIndex != null ? 'has-focus' : ''}`}
            onMouseLeave={() => onFocusStop && onFocusStop(null)}
          >
            <defs>
              {/* 陈纸受光 */}
              <radialGradient id={`paperlight-${gid}`} cx="50%" cy="46%" r="75%">
                <stop offset="0%" stopColor={PAPER_LIGHT} />
                <stop offset="68%" stopColor={PAPER} />
                <stop offset="100%" stopColor={PAPER_SHADE} />
              </radialGradient>
              {/* 终点灯 */}
              <radialGradient id={`endglow-${gid}`}>
                <stop offset="0%" stopColor={LAMP} stopOpacity="0.5" />
                <stop offset="100%" stopColor={LAMP} stopOpacity="0" />
              </radialGradient>
              {/* 纸纹 */}
              <filter id={`grain-${gid}`} x="0" y="0" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="11" stitchTiles="stitch" />
                <feColorMatrix type="matrix" values="0 0 0 0 0.30  0 0 0 0 0.24  0 0 0 0 0.15  0 0 0 0.07 0" />
              </filter>
              {/* 手抖：整组路线轻微扰动，刻线不再是机器的光滑 */}
              <filter id={`wobble-${gid}`}>
                <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="1" seed={seedNum % 997} result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              {/* 水彩洇边 */}
              <filter id={`wash-${gid}`} x="-60%" y="-60%" width="220%" height="220%">
                <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="23" result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="13" xChannelSelector="R" yChannelSelector="G" result="d" />
                <feGaussianBlur in="d" stdDeviation="1.6" />
              </filter>
              {/* 纸斑晕开 */}
              <filter id={`fox-${gid}`} x="-120%" y="-120%" width="340%" height="340%">
                <feGaussianBlur stdDeviation="7" />
              </filter>
              {/* dwell5 内圈影线 */}
              <pattern id={`hatch-${gid}`} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="2.4" stroke={INK_MID} strokeWidth="0.55" />
              </pattern>
            </defs>

            {/* L1 纸底 */}
            <g className="kf-fade-in" style={{ animationDuration: '400ms' }}>
              <rect x="0" y="0" width={W} height={H} fill={`url(#paperlight-${gid})`} />
              <rect x="0" y="0" width={W} height={H} fill={PAPER} filter={`url(#grain-${gid})`} />
              {foxing.map((f, i) => (
                <circle key={i} cx={f.cx} cy={f.cy} r={f.r} fill={FOX} opacity={f.opacity} filter={`url(#fox-${gid})`} />
              ))}
            </g>

            {/* L2 版痕 + 双线图廓 + 海图格纹边 */}
            <g className="kf-fade-in" style={{ animationDelay: '150ms', animationDuration: '500ms' }} pointerEvents="none">
              <rect x="11" y="11" width="798" height="498" fill="none" stroke="#C9B990" strokeWidth="1" strokeOpacity="0.55" />
              <rect x="12.2" y="12.2" width="795.6" height="495.6" fill="none" stroke={PAPER_BRIGHT} strokeWidth="0.7" strokeOpacity="0.5" />
              <rect x="27" y="27" width="766" height="466" fill="none" stroke={INK} strokeWidth="1.3" strokeOpacity="0.9" />
              <rect x="31.5" y="31.5" width="757" height="457" fill="none" stroke={INK} strokeWidth="0.45" strokeOpacity="0.8" />
              <line x1="29.5" y1="29.5" x2="790.5" y2="29.5" stroke={INK} strokeWidth="3.2" strokeOpacity="0.8" strokeDasharray="30.44 30.44" />
              <line x1="29.5" y1="490.5" x2="790.5" y2="490.5" stroke={INK} strokeWidth="3.2" strokeOpacity="0.8" strokeDasharray="30.44 30.44" />
              <line x1="29.5" y1="29.5" x2="29.5" y2="490.5" stroke={INK} strokeWidth="3.2" strokeOpacity="0.8" strokeDasharray="27.118 27.118" />
              <line x1="790.5" y1="29.5" x2="790.5" y2="490.5" stroke={INK} strokeWidth="3.2" strokeOpacity="0.8" strokeDasharray="27.118 27.118" />
            </g>

            {/* L3 路线：先刻后墨（整组手抖，组内禁无限动画） */}
            {fullD && (
              <g filter={`url(#wobble-${gid})`} pointerEvents="none">
                {/* 划痕构稿线：入场描线后永久保留为蚀刻底稿 */}
                <path
                  className="kf-trail-draw"
                  style={{ animationDelay: '250ms' }}
                  d={fullD}
                  fill="none"
                  stroke={INK_FAINT}
                  strokeWidth="0.55"
                  strokeOpacity="0.8"
                  pathLength="1"
                  strokeDasharray="1"
                />
                {/* 墨路 + 倒刺 + 远跳 + 收笔尾 */}
                <g className="kf-fade-in" style={{ animationDelay: '1250ms', animationDuration: '500ms' }}>
                  <path d={fullD} fill="none" stroke={INK_MID} strokeWidth="1.15" strokeOpacity="0.95" strokeDasharray="7 3.5" strokeLinecap="butt" />
                  {barbs.map((pair, i) => (
                    <g key={i}>
                      {pair.map((b, k) => (
                        <line key={k} x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} stroke={INK_MID} strokeWidth="0.7" strokeOpacity="0.55" />
                      ))}
                    </g>
                  ))}
                  {farjumps.map((fj, i) =>
                    fj ? (
                      <g key={i}>
                        <rect
                          x={fj.M.x - 1.5}
                          y={fj.M.y - 1.5}
                          width="3"
                          height="3"
                          fill="none"
                          stroke={INK}
                          strokeWidth="0.8"
                          transform={`rotate(45 ${fj.M.x} ${fj.M.y})`}
                        />
                        {fj.vertical ? (
                          <text className="tm-cap" x={fj.tx} y={fj.ty - 2} textAnchor="middle" fontSize="8.5" fontFamily={HAND} fill={INK_MID} fillOpacity="0.85">
                            <tspan x={fj.tx}>远</tspan>
                            <tspan x={fj.tx} dy="1.1em">
                              跳
                            </tspan>
                          </text>
                        ) : (
                          <text
                            className="tm-cap"
                            x={fj.tx}
                            y={fj.ty}
                            textAnchor="middle"
                            fontSize="8.5"
                            fontFamily={HAND}
                            fill={INK_MID}
                            fillOpacity="0.85"
                            transform={`rotate(${fj.theta.toFixed(1)} ${fj.tx} ${fj.ty})`}
                          >
                            远跳
                          </text>
                        )}
                      </g>
                    ) : null
                  )}
                  {tail &&
                    tail.map((t, i) => (
                      <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={INK_MID} strokeWidth={t.w} strokeOpacity={t.o} strokeLinecap="round" />
                    ))}
                </g>
              </g>
            )}

            {/* L4 提灯：墨不能动，动的是夜巡人扫过图面的灯（不入 wobble 组） */}
            {fullD && (
              <g className="kf-fade-in" style={{ animationDelay: '2400ms', animationDuration: '600ms' }} pointerEvents="none">
                <path
                  className="kf-lantern-drift"
                  d={fullD}
                  fill="none"
                  stroke={LAMP}
                  strokeWidth="1.7"
                  strokeOpacity="0.5"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray="2.2 97.8"
                />
              </g>
            )}

            {/* L5 图版家具 */}
            <g className="kf-fade-in" style={{ animationDelay: '450ms', animationDuration: '500ms' }} pointerEvents="none">
              {/* 题匾：贴装题签，三行制 */}
              <path d="M 306 24 H 514 L 520 30 V 72 L 514 78 H 306 L 300 72 V 30 Z" fill={PAPER_LIGHT} stroke={INK} strokeWidth="0.9" />
              <path d="M 307 26.5 H 513 L 517.5 31 V 71 L 513 75.5 H 307 L 302.5 71 V 31 Z" fill="none" stroke={INK} strokeWidth="0.4" strokeOpacity="0.8" />
              <text className="tm-title" x="410" y="42" textAnchor="middle" fontSize="13" letterSpacing="0.3em" fontFamily={SERIF} fill={INK}>
                出神漫游图
              </text>
              <line x1="380" y1="48" x2="440" y2="48" stroke={INK} strokeWidth="0.4" />
              <text x="410" y="59" textAnchor="middle" fontSize="7.5" letterSpacing="0.22em" fontFamily={LATIN} fill={INK_MID}>
                {`CHART OF A REVERIE · PL. ${toRoman((seedNum % 40) + 1)}`}
              </text>
              <text className="tm-cap" x="410" y="71" textAnchor="middle" fontSize="8" fontFamily={HAND} fill={INK_MID} fillOpacity="0.9">
                {`共${CN_NUM[n] || n}站 · 闭馆后依口述测绘`}
              </text>

              {/* 语义比例尺：只承诺序数关系（步长含 70 单位基距，禁量读） */}
              <text className="tm-cap" x="52" y="449" fontSize="9" fontFamily={HAND} fill={INK_MID}>
                {bar ? '步距愈长，思绪愈远 · 一格 ≈ 一次恍惚' : '步距愈长，思绪愈远'}
              </text>
              {bar && (
                <g>
                  {[0, 1, 2, 3].map((k) => (
                    <rect
                      key={k}
                      x={52 + (bar.L / 4) * k}
                      y="454"
                      width={bar.L / 4}
                      height="3.4"
                      fill={k % 2 === 0 ? INK : PAPER_LIGHT}
                      fillOpacity={k % 2 === 0 ? 0.85 : 1}
                      stroke={k % 2 === 0 ? 'none' : INK}
                      strokeWidth={k % 2 === 0 ? 0 : 0.6}
                    />
                  ))}
                  <line x1="52" y1="450.5" x2="52" y2="457.5" stroke={INK} strokeWidth="0.8" />
                  <line x1={52 + bar.L} y1="450.5" x2={52 + bar.L} y2="457.5" stroke={INK} strokeWidth="0.8" />
                  {[1, 2, 3].map((k) => (
                    <line key={k} x1={52 + (bar.L / 4) * k} y1="452.9" x2={52 + (bar.L / 4) * k} y2="457.4" stroke={INK} strokeWidth="0.6" />
                  ))}
                  <text className="tm-cap" x="52" y="468" textAnchor="middle" fontSize="8.5" fontFamily={SERIF} fill={INK_MID}>
                    近
                  </text>
                  <text className="tm-cap" x={52 + bar.L} y="468" textAnchor="middle" fontSize="8.5" fontFamily={SERIF} fill={INK_MID}>
                    远
                  </text>
                </g>
              )}
              {/* 图内微图例：分享出去的 PNG 三编码自含 */}
              <text className="tm-cap" x="52" y="483" fontSize="8.5" fontFamily={HAND} fill={INK_MID} fillOpacity="0.85">
                {`符号大小＝停留 · 敷色＝情绪 · 步距＝语义远近${estimated ? '（估算）' : ''}`}
              </text>

              {/* 彩例：五色试块 + 墨字 */}
              {['平静', '焦灼', '怀念', '跳脱', '低落'].map((tone, i) => (
                <g key={tone}>
                  <circle
                    cx={336 + i * 36}
                    cy="464"
                    r="4.2"
                    fill={TONE_COLOR[tone]}
                    fillOpacity="0.45"
                    stroke={TONE_COLOR[tone]}
                    strokeWidth="0.8"
                    strokeOpacity="0.45"
                  />
                  <text className="tm-cap" x={336 + i * 36 + 8} y="467" fontSize="8" fontFamily={HAND} fill={INK} fillOpacity="0.75">
                    {KEY_CHAR[tone]}
                  </text>
                </g>
              ))}

              {/* 罗盘（歪着钉的，无文字） */}
              <g transform={`rotate(${compassTilt.toFixed(2)} 754 454)`}>
                <line x1="754" y1="454" x2="754" y2="441" stroke={INK} strokeWidth="0.8" strokeOpacity="0.7" />
                <line x1="754" y1="454" x2="754" y2="467" stroke={INK} strokeWidth="0.8" strokeOpacity="0.7" />
                <line x1="754" y1="454" x2="741" y2="454" stroke={INK} strokeWidth="0.8" strokeOpacity="0.7" />
                <line x1="754" y1="454" x2="767" y2="454" stroke={INK} strokeWidth="0.8" strokeOpacity="0.7" />
                {[45, 135, 225, 315].map((a) => (
                  <line
                    key={a}
                    x1="754"
                    y1="454"
                    x2={754 + 8 * Math.cos((a * Math.PI) / 180)}
                    y2={454 + 8 * Math.sin((a * Math.PI) / 180)}
                    stroke={INK}
                    strokeWidth="0.8"
                    strokeOpacity="0.7"
                  />
                ))}
                <rect x={754 - 1.1} y={438.8 - 1.1} width="2.2" height="2.2" fill="none" stroke={INK} strokeWidth="0.6" transform="rotate(45 754 438.8)" />
                <circle cx="754" cy="454" r="1.2" fill={INK} />
              </g>

              {/* 铜印：全图唯一的铜（钉在图廓内侧，不压海图格纹边） */}
              <g className="tm-seal" transform={`rotate(${sealTilt.toFixed(2)} 773 100)`}>
                <rect x="764.5" y="62" width="17" height="76" fill="none" stroke={BRASS} strokeWidth="0.8" opacity="0.9" />
                <text x="773" y="74" textAnchor="middle" fontSize="9" fontFamily={SERIF} fill={BRASS} fillOpacity="0.85">
                  {'出神博物馆藏'.split('').map((ch, i) => (
                    <tspan key={i} x="773" dy={i === 0 ? 0 : '1.1em'}>
                      {ch}
                    </tspan>
                  ))}
                </text>
              </g>
            </g>

            {/* L6 敷彩：手工上彩，错版偏移；起点是纸上未印的空白（调光/入场/滤镜三层分离） */}
            {stops.map((s, i) => {
              if (i === 0) return null
              const p = pts[i]
              const r = radiusOfStop(s)
              const tone = colorOf(s)
              const { dx, dy } = wash[i]
              return (
                <g key={i} className={`stop-wash ${focusIndex === i ? 'focused' : ''}`} pointerEvents="none">
                  <g className="kf-fade-in" style={{ animationDelay: `${dWash(i)}ms`, animationDuration: '450ms' }}>
                    <g filter={`url(#wash-${gid})`}>
                      <circle cx={p.x + dx} cy={p.y + dy} r={2 * r + 4} fill={tone} fillOpacity="0.34" stroke={tone} strokeWidth="1.4" strokeOpacity="0.30" />
                      <circle cx={p.x + dx} cy={p.y + dy} r={(2 * r + 4) * 0.55} fill={tone} fillOpacity="0.16" />
                    </g>
                  </g>
                </g>
              )
            })}

            {/* L7 节点：聚落符号（蚀刻的墨，数据锚点零抖动） */}
            {stops.map((s, i) => {
              const p = pts[i]
              const r = radiusOfStop(s)
              const dw = Math.min(5, Math.max(1, s.dwell || 1))
              const isStart = i === 0
              const isEnd = i === n - 1 && n > 1
              const focused = focusIndex === i
              const rays = dw >= 4 ? (dw === 5 ? 12 : 8) : 0
              const rayStart = dw === 5 ? 15 : 22.5
              const rayStep = dw === 5 ? 30 : 45
              return (
                <g
                  key={i}
                  className={`stop-node ${focused ? 'focused' : ''}`}
                  onMouseEnter={() => onFocusStop && onFocusStop(i)}
                  onClick={() => onFocusStop && onFocusStop(i)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* 触控热区（不入动画组，避免缩放） */}
                  <circle cx={p.x} cy={p.y} r={Math.max(r + 15, 26)} fill="transparent" />
                  {isEnd && (
                    <g className="kf-fade-in" style={{ animationDelay: `${dNode(i)}ms` }}>
                      {/* 终点灯：最后那个念头的灯还没关（弥散光晕在纸上不可辨，靠灯圈锐边传达） */}
                      <circle className="kf-breathe-halo" cx={p.x} cy={p.y} r={r + 13} fill={`url(#endglow-${gid})`} />
                      <circle className="kf-breathe-halo" cx={p.x} cy={p.y} r={r + 9} fill="none" stroke={LAMP} strokeWidth="0.9" />
                    </g>
                  )}
                  <g className="kf-node-in" style={{ animationDelay: `${dNode(i)}ms` }}>
                    {isStart && (
                      // 起点留白地块：全图唯一方形 = 入口，纸上未印的空白
                      <rect x={p.x - (r + 4.5)} y={p.y - (r + 4.5)} width={2 * r + 9} height={2 * r + 9} fill={PAPER_BRIGHT} stroke={INK} strokeWidth="0.9" />
                    )}
                    {stipple[i].map((d, k) => (
                      <circle key={k} cx={d.x} cy={d.y} r="0.55" fill={INK} opacity="0.5" />
                    ))}
                    <circle cx={p.x} cy={p.y} r={r} fill="none" stroke={INK} strokeWidth="1" />
                    {dw >= 3 && <circle cx={p.x} cy={p.y} r={{ 3: 4.6, 4: 5.6, 5: 6.6 }[dw]} fill={dw === 5 ? `url(#hatch-${gid})` : 'none'} fillOpacity={dw === 5 ? 0.55 : undefined} stroke={INK} strokeWidth="0.6" />}
                    <circle cx={p.x} cy={p.y} r="0.9" fill={INK} />
                    {rays > 0 &&
                      Array.from({ length: rays }, (_, k) => {
                        const a = ((rayStart + k * rayStep) * Math.PI) / 180
                        return (
                          <line
                            key={k}
                            x1={p.x + (r + 1.5) * Math.cos(a)}
                            y1={p.y + (r + 1.5) * Math.sin(a)}
                            x2={p.x + (r + 6) * Math.cos(a)}
                            y2={p.y + (r + 6) * Math.sin(a)}
                            stroke={INK}
                            strokeWidth="0.7"
                          />
                        )
                      })}
                    {focused && (
                      <>
                        <circle cx={p.x} cy={p.y} r={r + 13} fill={LAMP} fillOpacity="0.10" />
                        <circle cx={p.x} cy={p.y} r={r + 7.5} fill="none" stroke={LAMP} strokeWidth="1.4" />
                      </>
                    )}
                  </g>
                </g>
              )
            })}

            {/* L8 站名：编号声部 + 微型展签 */}
            {stops.map((s, i) => {
              const lp = labelPos[i]
              // 制图师互见注：思绪绕回了同一个地方，注明初见站号
              const dupIdx = stops.findIndex((t) => t.topic === s.topic)
              return (
                <g key={i} className={`stop-label ${focusIndex === i ? 'focused' : ''}`} pointerEvents="none">
                  <g className="kf-fade-in" style={{ animationDelay: `${dLabel(i)}ms`, animationDuration: '600ms' }}>
                    <text className="tm-label" x={lp.x} y={lp.y} textAnchor="middle" fontSize="11.5" fontFamily={SERIF} fill={INK} fillOpacity="0.92">
                      <tspan className="tm-num" fontFamily={LATIN} fontSize="8.5" fill={INK_MID} letterSpacing="0.08em">
                        {String(i + 1).padStart(2, '0')}
                      </tspan>
                      <tspan dx="4">{s.topic}</tspan>
                      {dupIdx < i && (
                        <tspan className="tm-cap" dx="3" fontFamily={HAND} fontSize="8.5" fill={INK_MID} fillOpacity="0.85">
                          {`· 即〇${CN_NUM[dupIdx + 1]}`}
                        </tspan>
                      )}
                    </text>
                    <line x1={lp.x - 4} x2={lp.x + 4} y1={lp.y + 5} y2={lp.y + 5} stroke={INK} strokeWidth="0.4" strokeOpacity="0.6" />
                    {i === 0 && (
                      <text className="tm-meta" x={pts[0].x - (startR + 4.5) - 12} y={pts[0].y - 3} fontSize="10" fontFamily={HAND} fill={INK_MID}>
                        <tspan x={pts[0].x - (startR + 4.5) - 12}>入</tspan>
                        <tspan x={pts[0].x - (startR + 4.5) - 12} dy="1.1em">
                          口
                        </tspan>
                      </text>
                    )}
                  </g>
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      {/* 图例与诚实标注：HTML 常驻行，不随图版缩放、永不隐藏；窄屏上下堆叠防断词 */}
      <div className="mt-2 flex flex-col gap-0.5 px-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <span className="font-hall order-2 text-[10px] tracking-[0.04em] text-plaster-dim sm:order-1">
          {estimated ? '* 语义距离为估算值 · 依口述测绘' : ''}
        </span>
        <span className="font-hall order-1 text-[10px] tracking-[0.04em] text-plaster-dim sm:order-2 sm:text-right">
          符号大小＝停留 · 敷色＝情绪（
          {['平静', '焦灼', '怀念', '跳脱', '低落'].map((t) => (
            <span key={t} className="whitespace-nowrap">
              <span
                aria-hidden
                className="mx-0.5 inline-block h-1.5 w-1.5 rounded-full align-[1px]"
                style={{ backgroundColor: TONE_COLOR[t] }}
              />
              {KEY_CHAR[t]}
            </span>
          ))}
          ）· 步距＝语义远近
        </span>
      </div>
    </div>
  )
}
