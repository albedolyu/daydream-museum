import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router-dom'
import { getGallery, getExhibits } from '../api'
import { getAnonId } from '../anon'
import ExhibitCard from '../components/ExhibitCard'
import HungArt from '../components/HungArt'
import {
  HERO_ART, PERMANENT, MOTH_ART, NOCTURNE_ANCHOR, NOCTURNES, NOCTURNE_FINALE, LAST_LAMP,
  RAINSNOW_OPENER, RAINSNOW_STORMS, RAINSNOW_DUSK, RAINSNOW_NIGHTWALK,
  LAMPLIGHT_OPENERS, LAMPLIGHT_CANDLE, LAMPLIGHT_FINALE,
  EMPTYROOMS_OPENER, EMPTYROOMS_TRIO, EMPTYROOMS_FINALE,
} from '../artworks'

// 展厅竖排窄签
function HallSign({ children }) {
  return (
    <span className="font-hall border border-brass/40 px-[3px] py-2 text-[10px] tracking-[0.3em] text-brass-bright [writing-mode:vertical-rl]">
      {children}
    </span>
  )
}

// 厅名行：竖签 + 中文厅名 + 拉丁小字
function HallHeading({ sign, title, latin, note, delay }) {
  return (
    <div className="rise flex items-baseline gap-4" style={{ animationDelay: delay }}>
      <span className="self-center"><HallSign>{sign}</HallSign></span>
      <h2 className="font-museum text-xl font-semibold tracking-wide text-plaster">{title}</h2>
      {latin && (
        <span className="font-latin hidden text-[12px] tracking-[0.22em] text-brass-bright uppercase sm:inline">
          {latin}
        </span>
      )}
      {note && <span className="font-hall text-xs text-plaster-dim">{note}</span>}
    </div>
  )
}

// 黄铜方位标分隔线（与轨迹图远跳标同语言）
function BrassRule({ delay }) {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <span className="kf-line-grow h-px flex-1 bg-brass/60" style={{ animationDelay: delay }} />
      <span className="kf-fade-in h-[5px] w-[5px] rotate-45 bg-brass" style={{ animationDelay: delay }} />
      <span className="kf-line-grow h-px flex-1 bg-brass/60" style={{ animationDelay: delay }} />
    </div>
  )
}

// ── 特展轮值制度：四厅每夜只开一间，其余闭馆休整 ──
// 厅内 delay 从 100ms 起排（换厅时暗转已盖过入场，长 delay 会显得迟钝）
function NocturneHall() {
  return (
    <>
      <HallHeading sign="夜曲厅" title="入夜的三个刻度" latin="Nocturnes" note="夜不是一下子来的" delay="100ms" />
      <p className="rise font-hall mt-3 text-xs leading-relaxed text-plaster-dim" style={{ animationDelay: '150ms' }}>
        惠斯勒把这类画叫夜曲：夜雾一起，仓库变成宫殿，整座城挂在半空。先是蓝，再是轮廓，最后只剩墙。
      </p>
      <div className="rise mx-auto mt-8 max-w-2xl" style={{ animationDelay: '220ms' }}>
        <HungArt art={NOCTURNE_ANCHOR} />
      </div>
      <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2">
        {NOCTURNES.map((art, i) => (
          <div key={art.src} className="rise" style={{ animationDelay: `${320 + i * 100}ms` }}>
            <HungArt art={art} />
          </div>
        ))}
      </div>
      <div className="rise mx-auto mt-10 max-w-xs" style={{ animationDelay: '540ms' }}>
        <HungArt art={NOCTURNE_FINALE} />
      </div>
    </>
  )
}

function RainSnowHall() {
  return (
    <>
      <HallHeading sign="雨雪厅" title="留在原地" latin="Weatherbound" note="天气是最古老的挽留" delay="100ms" />
      <p className="rise font-hall mt-3 text-xs leading-relaxed text-plaster-dim" style={{ animationDelay: '150ms' }}>
        雨下起来，路就断了。被天气扣住的人，只好先出一会儿神。
      </p>
      <div className="rise mx-auto mt-8 max-w-sm" style={{ animationDelay: '220ms' }}>
        <HungArt art={RAINSNOW_OPENER} />
      </div>
      <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2">
        {RAINSNOW_STORMS.map((art, i) => (
          <div key={art.src} className="rise" style={{ animationDelay: `${320 + i * 100}ms` }}>
            <HungArt art={art} />
          </div>
        ))}
      </div>
      <div className="rise mx-auto mt-10 max-w-md" style={{ animationDelay: '540ms' }}>
        <HungArt art={RAINSNOW_DUSK} />
      </div>
      <div className="rise mx-auto mt-10 max-w-xs" style={{ animationDelay: '620ms' }}>
        <HungArt art={RAINSNOW_NIGHTWALK} />
      </div>
    </>
  )
}

function LamplightHall() {
  return (
    <>
      <HallHeading sign="灯火厅" title="夜里的注意力" latin="By Lamplight" note="火越收越小" delay="100ms" />
      <p className="rise font-hall mt-3 text-xs leading-relaxed text-plaster-dim" style={{ animationDelay: '150ms' }}>
        人看火的时候，最容易不在。巡夜的提灯经过时，这些火会亮一点。
      </p>
      <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2">
        {LAMPLIGHT_OPENERS.map((art, i) => (
          <div key={art.src} className="rise" style={{ animationDelay: `${220 + i * 100}ms` }}>
            <HungArt art={art} />
          </div>
        ))}
      </div>
      <div className="rise mx-auto mt-10 max-w-sm" style={{ animationDelay: '440ms' }}>
        <HungArt art={LAMPLIGHT_CANDLE} />
      </div>
      <div className="rise mx-auto mt-10 max-w-sm" style={{ animationDelay: '540ms' }}>
        <HungArt art={LAMPLIGHT_FINALE} />
      </div>
    </>
  )
}

function EmptyRoomsHall() {
  return (
    <>
      <HallHeading sign="空房间" title="走神的容器" latin="Empty Rooms" note="连人都不必有" delay="100ms" />
      <p className="rise font-hall mt-3 text-xs leading-relaxed text-plaster-dim" style={{ animationDelay: '150ms' }}>
        身体留在房间里，替心看家。走神走到最深处，画里连人都不必有。
      </p>
      <div className="rise mx-auto mt-8 max-w-2xl" style={{ animationDelay: '220ms' }}>
        <HungArt art={EMPTYROOMS_OPENER} />
      </div>
      <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-3">
        {EMPTYROOMS_TRIO.map((art, i) => (
          <div key={art.src} className="rise" style={{ animationDelay: `${320 + i * 100}ms` }}>
            <HungArt art={art} />
          </div>
        ))}
      </div>
      <div className="rise mx-auto mt-10 max-w-xs" style={{ animationDelay: '620ms' }}>
        <HungArt art={EMPTYROOMS_FINALE} />
      </div>
    </>
  )
}

const NIGHT_HALLS = [
  { key: 'nocturnes', label: '夜曲厅', Hall: NocturneHall },
  { key: 'rainsnow', label: '雨雪厅', Hall: RainSnowHall },
  { key: 'lamplight', label: '灯火厅', Hall: LamplightHall },
  { key: 'emptyrooms', label: '空房间', Hall: EmptyRoomsHall },
]

export default function MuseumHome() {
  const [gallery, setGallery] = useState([])
  const [mine, setMine] = useState([])
  const [error, setError] = useState('')
  // 回馆守卫：开幕式一个会话只演一遍
  const [entered] = useState(() => sessionStorage.getItem('hall_seen') === '1')
  // 特展轮值：默认按夜轮开一厅（日期取模），访客手动换过则本会话记住
  const [hallIdx, setHallIdx] = useState(() => {
    const saved = sessionStorage.getItem('night_hall')
    if (saved != null) return Number(saved) % NIGHT_HALLS.length
    return Math.floor(Date.now() / 86400000) % NIGHT_HALLS.length
  })
  const hallSectionRef = useRef(null)
  function switchHall(i) {
    if (i === hallIdx) return
    sessionStorage.setItem('night_hall', String(i))
    // 换厅走暗转：熄这间的灯，黑一瞬，从下一间的门口进（回到厅顶）
    const apply = () => {
      flushSync(() => setHallIdx(i))
      hallSectionRef.current && hallSectionRef.current.scrollIntoView({ block: 'start' })
    }
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(apply)
    } else {
      apply()
    }
  }
  // 蛾的起飞：一晚只演一次——页脚进入视野后停 4 秒，起飞绕灯一圈落回
  const mothRef = useRef(null)
  const [mothFly, setMothFly] = useState(false)
  useEffect(() => {
    if (sessionStorage.getItem('moth_flew') === '1' || !mothRef.current) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        setTimeout(() => {
          setMothFly(true)
          sessionStorage.setItem('moth_flew', '1')
        }, 4000)
      },
      { threshold: 0.6 }
    )
    io.observe(mothRef.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    sessionStorage.setItem('hall_seen', '1')
    // 并行取馆藏示范与我的展品墙
    Promise.all([getGallery(), getExhibits(getAnonId())])
      .then(([g, m]) => {
        setGallery(g.exhibits)
        setMine(m.exhibits)
      })
      .catch((e) => setError(e.message))
  }, [])

  // 馆藏示范是完整 Exhibit，归一成图录条目数据
  const galleryCards = gallery.map((ex) => ({
    id: ex.id,
    created_at: ex.created_at,
    title: ex.plaque.title,
    topics: ex.stops.slice(0, 3).map((s) => s.topic),
    stop_count: ex.stops.length,
    obsession: ex.obsession,
  }))

  return (
    <div className="mx-auto max-w-4xl px-6 pb-20" data-entered={entered || undefined}>
      {/* ── 门厅：左题字右挂画 ── */}
      <header className="relative grid items-center gap-x-10 gap-y-8 pt-16 pb-14 md:grid-cols-[1.05fr_0.95fr] md:pt-20">
        {/* 开灯仪式：守夜人打开了题字墙的射灯（光柱里有刚被惊起的浮尘） */}
        <div
          aria-hidden
          className="kf-cone-rise pointer-events-none absolute top-0 left-[26%] -z-10 h-72 w-[360px] -translate-x-1/2"
          style={{
            background: 'radial-gradient(ellipse 55% 100% at 50% 0%, rgba(227,194,125,.10), transparent 72%)',
            animationDelay: '500ms',
          }}
        >
          <div
            className="dust-field"
            style={{
              maskImage: 'radial-gradient(ellipse 55% 100% at 50% 0%, black 40%, transparent 72%)',
              WebkitMaskImage: 'radial-gradient(ellipse 55% 100% at 50% 0%, black 40%, transparent 72%)',
            }}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <span
                key={i}
                className="dust"
                style={{ left: `${10 + i * 9.5}%`, animationDuration: `${26 + (i % 5) * 8}s`, animationDelay: `${-i * 7}s` }}
              >
                <i style={{ animationDuration: `${7 + (i % 4) * 2.2}s`, animationDelay: `${-i * 1.7}s` }} />
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="rise font-latin text-[13px] tracking-[0.42em] text-brass-bright uppercase">
            Museum of Reverie
          </p>
          {/* 题字逐字拓亮：守夜人的灯一盏一盏扫过铅字 */}
          <h1
            aria-label="出神博物馆"
            className="font-museum mt-4 text-[clamp(2.6rem,6vw,3.9rem)] font-semibold tracking-[0.14em] text-plaster-bright"
          >
            {'出神博物馆'.split('').map((ch, i) => (
              <span key={i} aria-hidden className="char-rise inline-block" style={{ animationDelay: `${260 + i * 95}ms` }}>
                {ch}
              </span>
            ))}
          </h1>
          <p
            className="rise font-curator mt-6 max-w-md text-[16px] leading-[2.1] text-plaster-dim"
            style={{ animationDelay: '200ms' }}
          >
            AI 从不走神，它的每一个字都在完成任务。
            <br />
            这里只收藏人类的<em className="kw-emphasis">心不在焉</em>。
          </p>
          <div className="rise mt-9 flex items-baseline gap-6" style={{ animationDelay: '450ms' }}>
            <Link to="/wander" viewTransition className="cta-lamp inline-block px-8 py-2.5 text-sm tracking-widest">
              进入出神室
            </Link>
            <span className="font-hall hidden text-[11px] tracking-[0.14em] text-plaster-dim/70 sm:inline">
              常年开放 · 免票
            </span>
          </div>
        </div>

        {/* 主视觉挂画：从黑暗里浮现的堤道 */}
        <figure className="kf-lamp-reveal relative" style={{ animationDelay: '350ms', animationDuration: '1400ms' }}>
          <div className="art-dissolve">
            <img
              src={HERO_ART.src}
              alt={`${HERO_ART.artist}《${HERO_ART.title}》`}
              className="art-plate hero-art-mask block max-h-[440px] w-full object-cover object-[50%_18%]"
            />
          </div>
          <figcaption className="mt-1 pr-1 text-right">
            <p className="font-curator text-[13px] leading-relaxed text-plaster-dim">{HERO_ART.caption}</p>
            {/* 墙签三层制：题名声部（宋体+拉丁斜体）与著录行分层，同出神室标牌 */}
            <p className="font-museum mt-1 text-[12px] tracking-wide text-plaster-dim">
              《{HERO_ART.title}》
              <span className="font-latin ml-1 text-[13px] font-medium italic">{HERO_ART.latin}</span>
            </p>
            <p className="font-hall mt-0.5 text-[10px] tracking-[0.1em] text-plaster-dim/80">
              {HERO_ART.artist} · {HERO_ART.year} · {HERO_ART.medium}
            </p>
          </figcaption>
        </figure>
      </header>

      <BrassRule delay="350ms" />

      {error && (
        <p className="font-hall mt-6 text-center text-xs text-plaster-dim">{error}</p>
      )}

      {/* ── 第一厅 · 馆藏示范（图录条目） ── */}
      <section className="mt-14">
        <HallHeading sign="第一厅" title="馆藏示范" latin="Specimen Reveries" note="虚构展品 · 仅供参观" delay="550ms" />
        <div className="mt-6 border-t border-brass/40">
          {galleryCards.map((it, i) => (
            <div key={it.id} className="rise" style={{ animationDelay: `${640 + i * 90}ms` }}>
              <ExhibitCard item={it} no={i + 1} sample />
            </div>
          ))}
        </div>
      </section>

      {/* ── 常设展 · 历代的出神 ── */}
      <section className="mt-16">
        <HallHeading sign="常设展" title="历代的出神" latin="The Permanent Collection" delay="650ms" />
        <p className="rise font-hall mt-3 text-xs leading-relaxed text-plaster-dim" style={{ animationDelay: '700ms' }}>
          在人类学会记录走神之前，画家们已经替我们保存了几个世纪的心不在焉。
        </p>
        <div className="mt-7 grid gap-x-6 gap-y-10 sm:grid-cols-3">
          {PERMANENT.map((art, i) => (
            <div key={art.src} className="rise" style={{ animationDelay: `${760 + i * 120}ms` }}>
              <HungArt art={art} />
            </div>
          ))}
        </div>
      </section>

      {/* ── 第二厅 · 我的展品墙 ── */}
      <section className="mt-16">
        <HallHeading
          sign="第二厅"
          title="我的展品墙"
          latin="Your Wing"
          note={mine.some((it) => it.mock) ? '演示模式 · 预置样例' : undefined}
          delay="750ms"
        />
        {mine.length === 0 ? (
          <div className="rise mt-6 py-10 text-center" style={{ animationDelay: '820ms' }}>
            {/* 亮着射灯的空画框 */}
            <div className="relative mx-auto w-56">
              <div
                aria-hidden
                className="pointer-events-none absolute -top-12 left-1/2 h-24 w-44 -translate-x-1/2"
                style={{ background: 'radial-gradient(ellipse 55% 100% at 50% 0%, rgba(227,194,125,.11), transparent 72%)' }}
              />
              <div className="relative aspect-[4/3] border border-brass/70">
                <div className="absolute inset-1 border border-brass/30" />
                <span aria-hidden className="absolute -top-px -left-px h-1.5 w-1.5 border-t border-l border-brass" />
                <span aria-hidden className="absolute -top-px -right-px h-1.5 w-1.5 border-t border-r border-brass" />
                <span aria-hidden className="absolute -bottom-px -left-px h-1.5 w-1.5 border-b border-l border-brass" />
                <span aria-hidden className="absolute -right-px -bottom-px h-1.5 w-1.5 border-r border-b border-brass" />
              </div>
            </div>
            <p className="font-curator mt-8 text-[14px] leading-[2.1] text-plaster-dim">
              展品墙还空着。
              <br />
              人的第一次走神不需要理由，第二次也不需要。
            </p>
            <Link
              to="/wander"
              viewTransition
              className="font-hall mt-6 inline-block border-b border-plaster-dim/60 pb-0.5 text-sm text-plaster-dim transition-colors hover:text-plaster"
            >
              进入出神室
            </Link>
          </div>
        ) : (
          <div className="mt-6 border-t border-brass/40">
            {/* created_at 倒序返回：登记号 = 总数 - 下标，最老一件永远是 001，新增不改旧号 */}
            {mine.map((it, i) => (
              <div key={it.id} className="rise" style={{ animationDelay: `${820 + i * 90}ms` }}>
                <ExhibitCard item={it} no={mine.length - i} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── 特展轮值：每夜只开一厅；厅与厅之间用馆内既有的黄铜方位标过渡 ── */}
      <div className="mt-16">
        <BrassRule delay="800ms" />
      </div>
      <section ref={hallSectionRef} className="mt-14 scroll-mt-8">
        {/* key 驱动重挂：换厅即重新开灯 */}
        <div key={NIGHT_HALLS[hallIdx].key}>
          {(() => {
            const Hall = NIGHT_HALLS[hallIdx].Hall
            return <Hall />
          })()}
        </div>
        {/* 闭厅牌：走出这间厅，才看见其余厅的门 */}
        <div className="rise mt-16 text-center" style={{ animationDelay: '750ms' }}>
          <p className="font-hall text-xs tracking-[0.06em] text-plaster-dim">
            特展每夜轮开一厅，今夜是{NIGHT_HALLS[hallIdx].label}。其余展厅闭馆休整——也可以请值夜人破例开门：
          </p>
          <nav className="mt-4 flex items-baseline justify-center gap-8" aria-label="闭馆中的特展厅">
            {NIGHT_HALLS.map((h, i) =>
              i === hallIdx ? null : (
                <button
                  key={h.key}
                  type="button"
                  onClick={() => switchHall(i)}
                  className="font-museum border-b border-brass/40 pb-0.5 text-sm tracking-widest text-plaster-dim transition-colors duration-300 hover:border-brass hover:text-plaster"
                >
                  {h.label}
                </button>
              )
            )}
          </nav>
        </div>
      </section>

      {/* ── 闭馆页脚：先是最后一盏灯，然后是关灯前最后一只蛾 ── */}
      <footer className="mt-24">
        {/* 最后一盏灯：她看她的梅，蛾看她的灯（小签制式，w-52 配 11px 题名） */}
        <figure className="rise mx-auto mb-12 w-52" style={{ animationDelay: '200ms' }}>
          <div className="art-frame">
            <div className="art-frame-inner">
              <img
                src={LAST_LAMP.src}
                alt={`${LAST_LAMP.artist}《${LAST_LAMP.title}》`}
                className="art-plate block w-full"
                style={{ aspectRatio: LAST_LAMP.ratio, objectFit: 'cover' }}
                loading="lazy"
              />
            </div>
          </div>
          <figcaption className="mt-2.5">
            <p className="font-museum -indent-[0.5em] text-[11px] tracking-wide text-plaster-dim">
              《{LAST_LAMP.title}》
              <span className="font-latin ml-1 text-[12px] font-medium italic">{LAST_LAMP.latin}</span>
            </p>
            <p className="font-hall mt-0.5 text-[10px] tracking-[0.08em] text-plaster-dim/70">
              {LAST_LAMP.artist} · {LAST_LAMP.year} · {LAST_LAMP.medium}
            </p>
            <p className="font-curator mt-1.5 text-[12px] leading-[1.9] text-plaster-dim/80">{LAST_LAMP.caption}</p>
          </figcaption>
        </figure>
        <div className="flex justify-center" aria-hidden>
          <img
            ref={mothRef}
            src={MOTH_ART.src}
            alt=""
            className={`art-ember w-36 opacity-80 ${mothFly ? 'moth-flight' : ''}`}
            loading="lazy"
          />
        </div>
        <div className="mt-2 flex items-center gap-3" aria-hidden>
          <span className="h-px flex-1 bg-brass/40" />
          <span className="h-[5px] w-[5px] rotate-45 bg-brass/70" />
          <span className="h-px flex-1 bg-brass/40" />
        </div>
        <div className="mt-6 text-center">
          <p className="font-museum text-[13px] tracking-[0.3em] text-plaster-dim">
            出神博物馆
            <span className="font-latin ml-3 text-[12px] tracking-[0.3em] uppercase">Museum of Reverie</span>
          </p>
          <p className="font-hall mt-3 text-[11px] leading-[2] tracking-[0.06em] text-plaster-dim/70">
            开放时间：所有不设防的时刻 · 门票：三分钟心不在焉
            <br />
            常设馆藏来自克利夫兰艺术博物馆、芝加哥艺术博物馆、大都会艺术博物馆与维基共享资源的公有领域收藏
            <br />
            留声机曲目为公有领域录音 · 《月光》Laurens Goedhart 演奏 · CC BY 3.0
          </p>
        </div>
      </footer>
    </div>
  )
}
