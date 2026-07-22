import { useEffect, useRef, useState } from 'react'
import { liftForRecording, resumeAfterRecording } from '../audio/gramophone'

// 按住录音：MediaRecorder，blob 仅留组件内存不上传、刷新即失（v1 无转写 provider）
export default function HoldButton({ onFinish }) {
  const [phase, setPhase] = useState('idle') // idle | recording | done | denied | early
  const [seconds, setSeconds] = useState(0)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const startedAtRef = useRef(0)
  const blobRef = useRef(null)
  const heldRef = useRef(false) // 手指是否仍按着：getUserMedia 授权期间松手则不得开录
  const genRef = useRef(0) // 请求代号：只认最新一次按住，过期的 getUserMedia 立即归还麦克风

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  function stop() {
    heldRef.current = false
    clearInterval(timerRef.current)
    const rec = recorderRef.current
    if (rec && rec.state !== 'inactive') rec.stop()
  }

  async function start(e) {
    e.preventDefault()
    if (recorderRef.current && recorderRef.current.state === 'recording') return
    heldRef.current = true
    const gen = ++genRef.current
    // 有人开口说话，值夜人抬起唱针（先于 getUserMedia，防外放录进麦克风）
    liftForRecording()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // 过期请求（授权期间又按了一次）或手已松开：立即归还麦克风，不许孤儿录音
      if (gen !== genRef.current || !heldRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        if (!heldRef.current) setPhase('early')
        return
      }
      const rec = new MediaRecorder(stream)
      chunksRef.current = []
      rec.ondataavailable = (ev) => chunksRef.current.push(ev.data)
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunksRef.current, { type: rec.mimeType })
        blobRef.current = blob // 留在内存里等转写 provider，v1 不上传
        const secs = Math.min(180, Math.round((Date.now() - startedAtRef.current) / 1000))
        setSeconds(secs)
        setPhase('done')
        resumeAfterRecording() // 说完了，唱针落回去
        if (onFinish) onFinish(blob, secs)
      }
      recorderRef.current = rec
      startedAtRef.current = Date.now()
      setSeconds(0)
      setPhase('recording')
      rec.start()
      timerRef.current = setInterval(() => {
        const s = Math.round((Date.now() - startedAtRef.current) / 1000)
        setSeconds(s)
        if (s >= 180) stop() // 满三分钟自动收起
      }, 250)
    } catch {
      setPhase('denied') // 权限被拒不阻断文字通道
    }
  }

  useEffect(
    () => () => {
      heldRef.current = false // 卸载后挂起中的 getUserMedia resolve 时直接归还
      clearInterval(timerRef.current)
      const rec = recorderRef.current
      if (rec && rec.state !== 'inactive') rec.stop()
      resumeAfterRecording() // 离开出神室时若唱针还抬着，落回去
    },
    []
  )

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative">
        {/* 嫁接：录音涟漪，两环交错扩散 */}
        {phase === 'recording' && (
          <>
            <span aria-hidden className="kf-ripple pointer-events-none absolute inset-0 rounded-full border border-lamp/25" />
            <span
              aria-hidden
              className="kf-ripple pointer-events-none absolute inset-0 rounded-full border border-lamp/25"
              style={{ animationDelay: '1s' }}
            />
          </>
        )}
        {/* 嫁接：松手收拢，一只光环收进圆灯 */}
        {phase === 'done' && (
          <span aria-hidden className="kf-gather pointer-events-none absolute inset-0 rounded-full border border-lamp/40" />
        )}
        <button
          type="button"
          onPointerDown={start}
          onPointerUp={stop}
          onPointerLeave={stop}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e)
          }}
          onKeyUp={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault()
              stop()
            }
          }}
          onBlur={stop}
          aria-pressed={phase === 'recording'}
          aria-label="按住说话，键盘可按住空格键"
          className={`hold-lamp font-museum relative h-44 w-44 touch-none rounded-full border border-brass bg-night-lift text-[17px] text-plaster select-none ${
            phase === 'recording' ? 'kf-breathe-ring' : ''
          }`}
        >
          {phase === 'recording' ? (
            <span className="font-latin text-[20px] tracking-[0.06em] text-plaster-bright">{fmt(seconds)}</span>
          ) : (
            '按住说话'
          )}
        </button>
      </div>
      {/* 状态提示一次只显一条，polite 播报给屏幕阅读器 */}
      <div aria-live="polite">
        {phase === 'idle' && (
          <p className="font-hall text-xs text-plaster-dim">松开即收 · 最长三分钟 · 声音只留在这间房</p>
        )}
        {phase === 'recording' && <p className="font-hall text-xs text-plaster-dim">松开手，思绪就收好了</p>}
        {phase === 'done' && (
          <p className="font-hall max-w-xs text-center text-xs leading-relaxed text-plaster-dim">
            这段 {fmt(seconds)} 的声音只留在这个房间，博物馆不收存——想让这次出神进馆，用下面的文字框写下来。
          </p>
        )}
        {phase === 'early' && (
          <p className="font-hall text-xs text-plaster-dim">松手早了些——再按住一次。</p>
        )}
        {phase === 'denied' && (
          <p className="font-hall text-xs text-plaster-dim">麦克风没有权限。没关系，文字也一样。</p>
        )}
      </div>
    </div>
  )
}
