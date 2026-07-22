// 挂在墙上的真迹：黄铜细框 + 暗调处理 + 墙签
// 墙签制度：《题名》原题斜体 / 艺术家 · 年代 · 媒介 / 策展人手迹一句
export default function HungArt({ art, className = '' }) {
  return (
    <figure className={className}>
      <div className="art-frame">
        <div className="art-frame-inner">
          {/* 玻璃窗：画在框内随步行微微漂移（框内视差），窗负责裁掉溢出 */}
          <div className="art-window">
            <img
              src={art.src}
              alt={`${art.artist}《${art.title}》`}
              className={`${art.plate || 'art-plate'} block w-full`}
              style={art.ratio ? { aspectRatio: art.ratio, objectFit: 'cover' } : undefined}
              loading="lazy"
            />
          </div>
        </div>
      </div>
      <figcaption className="mt-3 px-0.5">
        <p className="font-museum -indent-[0.5em] text-[13px] tracking-wide text-plaster">
          《{art.title}》
          <span className="font-latin ml-2 text-[14px] font-medium italic tracking-wider text-plaster-dim">
            {art.latin}
          </span>
        </p>
        <p className="font-hall mt-1 text-[11px] tracking-[0.08em] text-plaster-dim">
          {art.artist} · {art.year}
          {art.medium ? ` · ${art.medium}` : ''}
        </p>
        {art.caption && (
          <p className="font-curator mt-2 text-[13px] leading-[1.9] text-plaster-dim">
            {art.caption}
          </p>
        )}
      </figcaption>
    </figure>
  )
}
