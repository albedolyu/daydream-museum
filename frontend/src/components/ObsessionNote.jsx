// 执念横幅：文案由后端拼好，博物馆只负责记得
// 「第 N 次」纯呈现层高亮：split 无匹配则整段原样，零解析风险
export default function ObsessionNote({ obsession }) {
  const parts = obsession.text.split(/(第\s*\d+\s*次)/)
  return (
    <div className="rise mt-6 flex gap-4 border border-brass/60 bg-night-lift px-5 py-4" style={{ animationDelay: '500ms' }}>
      <span className="font-hall self-start border border-brass/50 px-[3px] py-2 text-[10px] tracking-[0.25em] text-brass-bright [writing-mode:vertical-rl]">
        执念登记
      </span>
      <div>
        <p className="font-curator text-[16px] leading-relaxed text-plaster">
          {parts.map((seg, i) =>
            /^第\s*\d+\s*次$/.test(seg) ? (
              <span key={i} className="font-museum border-b border-lamp/60 pb-0.5">
                {seg}
              </span>
            ) : (
              seg
            )
          )}
        </p>
        <p className="font-hall mt-1 text-xs text-plaster-dim">博物馆只负责记得。</p>
      </div>
    </div>
  )
}
