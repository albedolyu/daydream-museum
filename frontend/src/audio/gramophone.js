// 值夜人的留声机：模块级单例（跨页存续）
// 双声部——唱片轨（audio 元素 → MediaElementSource）+ 房间声部（生成式：底噪/炒豆声/远钟），
// 共享一个 AudioContext（iOS 每页实例上限 ~4），统一进 masterGain 淡入淡出。
// 政策：默认关；开关必须发生在用户手势内（ctx.resume 同步段）；回访 on=true 时挂一次性
// pointerdown 在首次触碰时落针（合法 user activation）。录音时全停（唱针抬起），不 duck。
import { PLAYLIST } from './playlist'

const LS_KEY = 'museum.gramophone.v1'
const TRACK_VOL = 0.35 // 唱片轨音量：闭馆后的音量
const GAP_MS = () => 25000 + Math.random() * 15000 // 换面间隙：值夜人翻唱片的时间

let ctx = null
let master = null
let audioEl = null
let trackGain = null
let crackleGain = null
let bellTimer = null
let gapTimer = null
let state = { on: false, idx: 0, playing: false, liftedForRecording: false }
const listeners = new Set()

function emit() {
  listeners.forEach((cb) => cb())
}
export function subscribe(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
export function snapshot() {
  return { on: state.on, track: PLAYLIST[state.idx], playing: state.playing }
}

function save() {
  localStorage.setItem(LS_KEY, JSON.stringify({ on: state.on, idx: state.idx }))
}

// 布朗噪声底噪：8s 循环 buffer，首尾 0.2s 交叉淡化烘进 buffer 防接缝
function makeRoomTone() {
  const len = ctx.sampleRate * 8
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    d[i] = last * 3.5
  }
  const fade = Math.floor(ctx.sampleRate * 0.2)
  for (let i = 0; i < fade; i++) {
    const t = i / fade
    d[i] = d[i] * t + d[len - fade + i] * (1 - t)
  }
  const src = new AudioBufferSourceNode(ctx, { buffer: buf, loop: true })
  const lp = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 110, Q: 0.5 })
  const g = new GainNode(ctx, { gain: 0.035 })
  // 0.05Hz LFO 让房间极缓慢地呼吸
  const lfo = new OscillatorNode(ctx, { frequency: 0.05 })
  const lfoAmt = new GainNode(ctx, { gain: 0.012 })
  lfo.connect(lfoAmt).connect(g.gain)
  lfo.start()
  src.connect(lp).connect(g).connect(master)
  src.start()
}

// 黑胶炒豆声：6s 循环 buffer（常驻 hiss + 泊松脉冲），仅唱片播放时开
function makeCrackle() {
  const len = ctx.sampleRate * 6
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let pop = 0
  for (let i = 0; i < len; i++) {
    let v = (Math.random() * 2 - 1) * 0.002
    if (Math.random() < 0.00012) pop = 0.25 + Math.random() * 0.55
    if (pop > 0.001) {
      v += (Math.random() * 2 - 1) * pop
      pop *= 0.82
    }
    d[i] = v
  }
  const src = new AudioBufferSourceNode(ctx, { buffer: buf, loop: true })
  const hp = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 800 })
  const lp = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 6000 })
  crackleGain = new GainNode(ctx, { gain: 0 })
  // 78 转唱片的表面擦声：1.3Hz 微调制
  const lfo = new OscillatorNode(ctx, { frequency: 1.3 })
  const lfoAmt = new GainNode(ctx, { gain: 0.015 })
  lfo.connect(lfoAmt).connect(crackleGain.gain)
  lfo.start()
  src.connect(hp).connect(lp).connect(crackleGain).connect(master)
  src.start()
}

// 远处的钟：非谐泛音列 + 低通做距离，90-240s 一次
function distantBell() {
  if (!ctx || ctx.state !== 'running' || !state.on) return
  const when = ctx.currentTime + 0.05
  const base = 220 * (0.9 + Math.random() * 0.2)
  const far = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1200 })
  const bg = new GainNode(ctx, { gain: 0.045 })
  far.connect(bg).connect(master)
  ;[0.56, 0.92, 1.19, 1.71, 2.0, 2.74].forEach((r, i) => {
    const o = new OscillatorNode(ctx, { frequency: base * r })
    const g = new GainNode(ctx)
    g.gain.setValueAtTime(1 / (i + 1), when)
    g.gain.exponentialRampToValueAtTime(0.0001, when + 6 + Math.random() * 4)
    o.connect(g).connect(far)
    o.start(when)
    o.stop(when + 11)
  })
}
function scheduleBell() {
  clearTimeout(bellTimer)
  bellTimer = setTimeout(() => {
    distantBell()
    scheduleBell()
  }, 90000 + Math.random() * 150000)
}

// 懒建：必须在用户手势的同步段里首次调用
function ensureContext() {
  if (ctx) return
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  master = new GainNode(ctx, { gain: 1 })
  master.connect(ctx.destination)
  audioEl = new Audio()
  audioEl.preload = 'none'
  audioEl.crossOrigin = 'anonymous'
  const srcNode = ctx.createMediaElementSource(audioEl)
  trackGain = new GainNode(ctx, { gain: 0 })
  srcNode.connect(trackGain).connect(master)
  audioEl.addEventListener('ended', () => {
    // 换面间隙：房间声部仍在，值夜人翻唱片
    clearTimeout(gapTimer)
    gapTimer = setTimeout(() => {
      if (state.on && !state.liftedForRecording) {
        state.idx = (state.idx + 1) % PLAYLIST.length
        save()
        playCurrent()
      }
    }, GAP_MS())
  })
  makeRoomTone()
  makeCrackle()
}

function fadeTrack(target, tc = 0.5) {
  if (!trackGain) return
  trackGain.gain.setTargetAtTime(target, ctx.currentTime, tc)
  if (crackleGain) crackleGain.gain.setTargetAtTime(target > 0 ? 0.1 : 0, ctx.currentTime, tc)
}

function playCurrent() {
  audioEl.src = PLAYLIST[state.idx].src
  const p = audioEl.play()
  if (p) {
    p.then(() => {
      state.playing = true
      fadeTrack(TRACK_VOL, 0.8)
      emit()
    }).catch(() => {
      // 自动播放被拒：回滚到关（UI 不许谎报落针）
      state.on = false
      state.playing = false
      save()
      emit()
    })
  }
}

// 落针（必须在用户手势内调用）
export function needleDown() {
  ensureContext()
  // iOS 有 'interrupted' 第三态，一并 resume
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume()
  state.on = true
  state.liftedForRecording = false
  save()
  playCurrent()
  scheduleBell()
  emit()
}

// 抬针（手动关闭）
export function needleUp() {
  state.on = false
  state.playing = false
  save()
  if (ctx) {
    fadeTrack(0, 0.35)
    clearTimeout(bellTimer)
    clearTimeout(gapTimer)
    setTimeout(() => audioEl && audioEl.pause(), 1500)
  }
  emit()
}

export function toggle() {
  state.on ? needleUp() : needleDown()
}

// 录音互斥：有人开口说话，值夜人抬起唱针（全停不 duck）
export function liftForRecording() {
  if (!state.on || !ctx) return
  state.liftedForRecording = true
  state.playing = false
  fadeTrack(0, 0.15)
  setTimeout(() => audioEl && audioEl.pause(), 500)
  emit()
}
export function resumeAfterRecording() {
  if (!state.on || !state.liftedForRecording || !ctx) return
  state.liftedForRecording = false
  setTimeout(() => {
    if (state.on && !state.liftedForRecording) {
      const p = audioEl.play()
      if (p) p.then(() => { state.playing = true; fadeTrack(TRACK_VOL, 1.0); emit() }).catch(() => {})
    }
  }, 600)
}

// 回访恢复：不真 autoplay——记住 on=true 后，等首次触碰（合法手势）再落针
export function initFromStorage() {
  let saved = null
  try {
    saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null')
  } catch {
    saved = null
  }
  if (!saved) return
  state.idx = saved.idx || 0
  if (saved.on) {
    const once = () => {
      document.removeEventListener('pointerdown', once)
      needleDown()
    }
    document.addEventListener('pointerdown', once, { once: true })
  }
}

// 页面隐藏时省电：只停生成层调度（唱片轨交给浏览器自身策略）
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(bellTimer)
    else if (state.on) scheduleBell()
  })
}
