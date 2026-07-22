import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { postWander } from '../api'
import { getAnonId } from '../anon'
import HoldButton from '../components/HoldButton'
import { ROOM_ART, ROOM_ART_RIGHT } from '../artworks'

// 策展过场文案，每 6s 轮换
const CURATING_LINES = ['正在接住你的思绪…', '正在丈量每一次跳跃的距离…', '策展人正在写展签…']

export default function WanderRoom() {
  const [text, setText] = useState('')
  const [curating, setCurating] = useState(false)
  const [lineIdx, setLineIdx] = useState(0)
  const [error, setError] = useState('')
  const [companion, setCompanion] = useState(null) // crisis 陪伴卡
  const navigate = useNavigate()
  // 策展等待期离开出神室后，响应返回不再强拉导航（展品已入库，回大厅可见）
  // effect 体内复位：StrictMode 双跑 mount→cleanup→mount 时不被清理钉死在 false
  const aliveRef = useRef(true)
  useEffect(() => {
    aliveRef.current = true
    return () => { aliveRef.current = false }
  }, [])

  useEffect(() => {
    if (!curating) return
    setLineIdx(0)
    const t = setInterval(() => setLineIdx((i) => (i + 1) % CURATING_LINES.length), 6000)
    return () => clearInterval(t)
  }, [curating])

  async function submit() {
    setError('')
    setCompanion(null)
    setCurating(true)
    try {
      const resp = await postWander(getAnonId(), text)
      if (!aliveRef.current) return
      if (resp.risk === 'crisis') {
        setCompanion(resp.companion) // 不跳转，输入内容保留
      } else {
        navigate('/exhibit/' + resp.exhibit.id, {
          state: { exhibit: resp.exhibit },
          viewTransition: true, // 暗转：出神室的灯熄了，展品的灯亮起来
        })
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setCurating(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col px-6">
      {/* 全站最暗：出神室加深一档 */}
      <div
        aria-hidden
        className="fixed inset-0 -z-10"
        style={{ background: 'radial-gradient(ellipse at center, #14100D 0%, #0C0A08 100%)' }}
      />

      <div className="rise pt-16 text-center">
        <p className="font-latin text-[11px] tracking-[0.42em] text-brass-bright uppercase">The Reverie Room</p>
        <h1 className="font-museum mt-2 text-2xl font-semibold tracking-widest text-plaster-bright">出神室</h1>
        <p className="font-curator mt-3 text-[14px] text-plaster-dim">接下来的三分钟，属于任何地方。</p>
      </div>

      {/* 策展中：房间的灯为策展人调暗 */}
      <div className={`relative transition-opacity duration-[600ms] ${curating ? 'opacity-30' : 'opacity-100'}`}>
        {/* 房间墙上那幅小画：闭上眼睛的人正在别处（multiply 幽灵稿，纸溶进墙） */}
        <figure
          aria-hidden
          className="rise pointer-events-none absolute top-20 -left-48 hidden w-36 lg:block"
          style={{ animationDelay: '600ms' }}
        >
          <div className="art-frame">
            <div className="art-frame-inner">
              <img src={ROOM_ART.src} alt="" className="art-ghost block w-full" />
            </div>
          </div>
          <figcaption className="mt-2.5">
            <p className="font-museum -indent-[0.5em] text-[11px] tracking-wide text-plaster-dim">
              《{ROOM_ART.title}》
              <span className="font-latin ml-1 text-[12px] font-medium italic">{ROOM_ART.latin}</span>
            </p>
            <p className="font-hall mt-0.5 text-[10px] tracking-[0.08em] text-plaster-dim/70">
              {ROOM_ART.artist} · {ROOM_ART.year} · {ROOM_ART.medium}
            </p>
            <p className="font-curator mt-1.5 text-[12px] leading-[1.9] text-plaster-dim/80">{ROOM_ART.caption}</p>
          </figcaption>
        </figure>

        {/* 右墙：躺着望月的人，与左墙《闭眼》对望——闭眼在左，去处在右 */}
        <figure
          aria-hidden
          className="rise pointer-events-none absolute top-80 -right-48 hidden w-40 lg:block"
          style={{ animationDelay: '750ms' }}
        >
          <div className="art-frame">
            <div className="art-frame-inner">
              <img src={ROOM_ART_RIGHT.src} alt="" className="art-ghost block w-full" loading="lazy" />
            </div>
          </div>
          <figcaption className="mt-2.5">
            <p className="font-museum -indent-[0.5em] text-[11px] tracking-wide text-plaster-dim">
              《{ROOM_ART_RIGHT.title}》
              <span className="font-latin ml-1 text-[12px] font-medium italic">{ROOM_ART_RIGHT.latin}</span>
            </p>
            <p className="font-hall mt-0.5 text-[10px] tracking-[0.08em] text-plaster-dim/70">
              {ROOM_ART_RIGHT.artist} · {ROOM_ART_RIGHT.year} · {ROOM_ART_RIGHT.medium}
            </p>
            <p className="font-curator mt-1.5 text-[12px] leading-[1.9] text-plaster-dim/80">{ROOM_ART_RIGHT.caption}</p>
          </figcaption>
        </figure>

        <div className="rise relative mt-12 flex justify-center" style={{ animationDelay: '150ms' }}>
          {/* 圆灯上方的浮尘：这间房的空气很久没人搅动 */}
          <div
            aria-hidden
            className="dust-field"
            style={{
              maskImage: 'radial-gradient(circle at 50% 52%, black 26%, transparent 62%)',
              WebkitMaskImage: 'radial-gradient(circle at 50% 52%, black 26%, transparent 62%)',
            }}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <span
                key={i}
                className="dust"
                style={{ left: `${34 + i * 8}%`, animationDuration: `${30 + (i % 3) * 9}s`, animationDelay: `${-i * 9}s` }}
              >
                <i style={{ animationDuration: `${8 + (i % 3) * 2.4}s`, animationDelay: `${-i * 2.1}s` }} />
              </span>
            ))}
          </div>
          <HoldButton />
        </div>

        {/* 稿纸桌面（嫁接）：唯一被书写灯照亮的桌面 */}
        <div className="desk rise mt-10 px-5 py-4" style={{ animationDelay: '300ms' }}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={curating}
            rows={7}
            placeholder="想让它进馆，写下来。想到哪写到哪，不用完整，不用有逻辑——没有人批改走神。"
            className="manuscript font-museum w-full resize-none bg-transparent text-[16px] tracking-wide outline-none placeholder:text-plaster-dim/60"
          />
        </div>
      </div>
      {error && <p className="font-hall mt-2 text-xs text-plaster-dim">{error}</p>}

      <div className="mt-8 pb-6 text-center">
        {curating ? (
          <div>
            {/* 策展人的脚步：三光点踱步 */}
            <div className="flex items-center justify-center gap-3" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="kf-pace h-1 w-1 rounded-full bg-brass-bright"
                  style={{ animationDelay: `${i * 0.3}s` }}
                />
              ))}
            </div>
            <p
              key={lineIdx}
              className="rise font-museum mt-4 text-sm tracking-[0.2em] text-plaster-dim"
              style={{ animationDuration: '500ms' }}
            >
              {CURATING_LINES[lineIdx]}
            </p>
          </div>
        ) : (
          <button onClick={submit} className="cta-lamp px-8 py-2.5 text-sm tracking-widest">
            收进博物馆
          </button>
        )}
      </div>

      {companion && (
        /* 危机值夜室：顶部台灯光晕的暖亮房间，全站最暖最亮表面 */
        <div
          className="rise relative border border-brass/50 px-7 py-6"
          style={{
            background:
              'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(227,194,125,.13), transparent 70%), linear-gradient(180deg,#2B2216,#1E1913)',
          }}
        >
          <p className="font-museum text-[16px] leading-[2] text-plaster">{companion.text}</p>
          <p className="font-museum mt-5 text-[24px] text-plaster-bright">
            {/* 危机时刻的号码必须可拨：tel 链接，视觉与原下划线一致 */}
            <a href={`tel:${companion.hotline_number}`} className="inline-block border-b border-lamp/70 pb-1">
              {companion.hotline}
            </a>
          </p>
          <Link
            to="/"
            viewTransition
            className="font-hall mt-5 -mx-2 -my-3 inline-block px-2 py-3 text-xs text-plaster-dim transition-colors hover:text-plaster"
          >
            <span className="border-b border-plaster-dim/50 pb-0.5">回到大厅</span>
          </Link>
        </div>
      )}

      <div className="mt-auto pb-10 text-center">
        <Link
          to="/"
          viewTransition
          className="font-hall inline-block px-4 py-3 text-xs text-plaster-dim transition-colors hover:text-plaster"
        >
          回到大厅
        </Link>
      </div>
    </div>
  )
}
