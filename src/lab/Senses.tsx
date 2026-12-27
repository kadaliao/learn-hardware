import { useEffect } from 'react'
import { senses } from '../engine/senses'
import { lab as L, useLab } from './store'

/** 打不开时说清楚原因，并退回到模拟的声音或画面 */
function fail(type: string, key: string, back: string, what: string, e: unknown) {
  const n = (e as DOMException)?.name
  L.say(n === 'NotAllowedError' ? `浏览器没有允许使用${what}，先换回模拟的` : n === 'NotFoundError' ? `这台电脑上没有找到${what}，先换回模拟的` : `打不开${what}，先换回模拟的`)
  for (const p of L.circuit.parts) if (p.type === type && p.props[key] === 'live') L.setProp(p.id, key, back)
}

function openEar() {
  let off = false, media: MediaStream | null = null, ac: AudioContext | null = null
  ;(async () => {
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      if (off) return media.getTracks().forEach(t => t.stop())
      ac = new AudioContext(); void ac.resume()
      const an = ac.createAnalyser(); an.fftSize = 16384
      ac.createMediaStreamSource(media).connect(an)
      const raw = new Float32Array(an.fftSize)
      senses.ear = (n, rate) => {
        an.getFloatTimeDomainData(raw)
        const out = new Float32Array(n), k = ac!.sampleRate / rate, from = raw.length - n * k
        for (let i = 0; i < n; i++) out[i] = raw[Math.max(0, Math.floor(from + i * k))]
        return out
      }
      L.say('正在用电脑的麦克风。声音只在这个页面里用，不会上传')
    } catch (e) { if (!off) fail('mic', 'src', 'quiet', '麦克风', e) }
  })()
  return () => { off = true; senses.ear = null; media?.getTracks().forEach(t => t.stop()); void ac?.close() }
}

function openEye() {
  let off = false, media: MediaStream | null = null
  const v = document.createElement('video'), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!
  v.muted = true; v.playsInline = true
  ;(async () => {
    try {
      media = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 } } })
      if (off) return media.getTracks().forEach(t => t.stop())
      v.srcObject = media; await v.play()
      if (off) return
      senses.eye = (w, h) => {
        if (!v.videoWidth) return null
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
        const k = Math.max(w / v.videoWidth, h / v.videoHeight), W = v.videoWidth * k, H = v.videoHeight * k
        x.drawImage(v, (w - W) / 2, (h - H) / 2, W, H)
        return x.getImageData(0, 0, w, h).data
      }
      L.say('正在用电脑的摄像头。画面只在这个页面里用，不会上传')
    } catch (e) { if (!off) fail('camera', 'view', 'hall', '摄像头', e) }
  })()
  return () => { off = true; senses.eye = null; media?.getTracks().forEach(t => t.stop()); v.srcObject = null }
}

/** 换页时 React 会先画完新页面再清理，新页面重的话要一两秒。所以地址一变就先关，不等它（捕获阶段，排在路由前面） */
function hold(open: () => () => void) {
  const shut = open(); let done = false
  const close = () => { if (done) return; done = true; removeEventListener('hashchange', close, true); shut() }
  addEventListener('hashchange', close, true)
  return close
}

/** 只有用户选了“电脑的麦克风 / 摄像头”，而且通着电，才会打开；断电、换选项、离开页面，马上关掉 */
export function Senses() {
  const S = useLab(), live = (type: string, key: string) => S.running && S.circuit.parts.some(p => p.type === type && p.props[key] === 'live')
  const ear = live('mic', 'src'), eye = live('camera', 'view')
  useEffect(() => (ear ? hold(openEar) : undefined), [ear])
  useEffect(() => (eye ? hold(openEye) : undefined), [eye])
  return null
}
