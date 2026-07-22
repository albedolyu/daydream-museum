// 展签卡：标题 → 展评 → care_note（有则附）→ 标签底栏（目录号/媒介/入藏日期）
const CN_NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const cn = (n) => (n <= 10 ? CN_NUM[n] : String(n))

export default function Plaque({ plaque, exhibit }) {
  // 入藏日期按访客本地时区呈现（库存 UTC，直切字符串会在凌晨错一天）
  const d = new Date(exhibit.created_at)
  const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
  const stops = exhibit.stops?.length || 0
  return (
    <div className="rise mt-6 border border-brass/70 bg-night-lift px-8 py-7" style={{ animationDelay: '300ms' }}>
      <h2
        className={`font-museum text-[22px] font-semibold leading-relaxed tracking-wide text-plaster-bright ${
          plaque.title.startsWith('《') ? '-indent-[0.5em]' : ''
        }`}
      >
        {plaque.title}
      </h2>
      <p className="font-museum mt-4 text-[15px] leading-[2] tracking-wide text-plaster">{plaque.essay}</p>
      {plaque.care_note && (
        <p className="font-curator mt-4 text-[15px] text-plaster-dim">附：{plaque.care_note}</p>
      )}
      {/* 标签底栏：真实博物馆的标签制度——馆藏号按性质切换，媒介与入藏两段登记共用 */}
      <div className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-1 border-t border-brass/30 pt-4">
        {exhibit.is_sample ? (
          <span className="font-hall text-[11px] tracking-[0.08em] text-plaster-dim">
            出神博物馆 馆藏示范 · 虚构
          </span>
        ) : (
          <span className="font-latin text-[13px] tracking-[0.12em] text-brass-bright">
            EX-{exhibit.id.slice(0, 6).toUpperCase()}
          </span>
        )}
        <span className="font-hall text-[11px] tracking-[0.08em] text-plaster-dim">
          媒介：清醒时的思绪{stops ? ` · 共${cn(stops)}站` : ''}
        </span>
        <span className="font-hall text-[11px] tracking-[0.08em] text-plaster-dim">
          入藏 <span className="font-latin text-[13px] tracking-[0.06em]">{date}</span>
        </span>
        {exhibit.mock && (
          <span className="font-hall text-[11px] tracking-[0.08em] text-plaster-dim">演示样例 · 预置</span>
        )}
        <span className="font-latin ml-auto text-[10px] tracking-[0.26em] text-plaster-dim/60 uppercase">
          Museum of Reverie
        </span>
      </div>
    </div>
  )
}
