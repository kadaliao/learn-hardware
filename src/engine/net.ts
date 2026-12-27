import type { Frame } from './sim'

/** 沙盒里的“网络世界”：一个路由器、一个 MQTT 服务器、几个假接口、一部手机 */
export type WebReq = { method: string; path: string; args: Record<string, string>; body: string; headers: Record<string, string>; done: (code: number, type: string, body: string, img?: Frame) => void; at: number }
export type MqttMsg = { topic: string; payload: string; from: string; t: number }

export const ROUTER = { ssid: 'Synapse-Lab', pass: '12345678' }
const AIR = [
  { ssid: ROUTER.ssid, pass: ROUTER.pass, rssi: -48, ghz: 2.4 },
  { ssid: 'Synapse-Lab-5G', pass: ROUTER.pass, rssi: -55, ghz: 5 },
  { ssid: 'CoffeeShop', pass: '', rssi: -71, ghz: 2.4 },
  { ssid: 'Neighbor_2F', pass: 'nope', rssi: -83, ghz: 2.4 },
]

export class Net {
  ssid = ''; pass = ''; ap = ''
  private at = -1
  private result = 6
  server: any = null
  lastPoll = -1e12
  queue: WebReq[] = []
  weather = { city: '北京', temp: 26, humidity: 40, weather: 'sunny', rain: false }
  mqtt = { clients: new Set<any>(), log: [] as MqttMsg[], retained: new Map<string, string>() }
  apiLog: { method: string; url: string; code: number; body: string; reply: string }[] = []
  constructor(private alert: (id: string, lv: 'info' | 'warn' | 'danger', t: string, x: string) => void) {}

  scan() { return AIR.filter(a => a.ghz === 2.4) }
  join(ssid: string, pass: string, now: number) {
    this.ssid = ssid; this.pass = pass; this.at = now
    const n = AIR.find(a => a.ssid === ssid)
    if (!n) { this.result = 1; this.alert('wifi-ssid', 'warn', `找不到名叫“${ssid}”的 WiFi`, `名字区分大小写。沙盒里的路由器叫 ${ROUTER.ssid}，密码 ${ROUTER.pass}。`) }
    else if (n.ghz === 5) { this.result = 1; this.alert('wifi-5g', 'warn', 'ESP32 看不见 5 GHz 的 WiFi', '经典 ESP32 只支持 2.4 GHz 频段。这是真实世界里连不上网的头号原因，换成 2.4 GHz 的那个名字。') }
    else if (n.pass !== pass) { this.result = 4; this.alert('wifi-pass', 'warn', 'WiFi 密码不对', `检查大小写和多余的空格。沙盒路由器的密码是 ${ROUTER.pass}。`) }
    else this.result = 3
  }
  leave() { this.at = -1 }
  status(now: number) { if (this.at < 0) return 6; return now - this.at < 1_600_000 ? 6 : this.result }
  up(now: number) { return this.status(now) === 3 }

  take(now: number) { void now; return this.queue.shift() ?? null }

  /** 手机浏览器发来的请求 */
  request(method: string, url: string, now: number, body = ''): Promise<{ code: number; type: string; body: string; img?: Frame }> {
    return new Promise(res => {
      if (!this.up(now) && !this.ap) return res({ code: 0, type: 'error', body: '板子还没连上 WiFi，手机找不到它' })
      if (!this.server?.up) return res({ code: 0, type: 'error', body: '板子在线，但没有启动网页服务（server.begin()）' })
      const u = new URL(url, 'http://192.168.4.23')
      const args: Record<string, string> = Object.fromEntries(u.searchParams)
      if (method === 'POST' && body.includes('=')) Object.assign(args, Object.fromEntries(new URLSearchParams(body)))
      const r: WebReq = {
        method, path: decodeURIComponent(u.pathname), args, body, headers: {}, at: now,
        done: (code, type, b, img) => {
          if ((code === 302 || code === 303) && r.headers.location) { this.request('GET', r.headers.location, now).then(res); return }
          res({ code, type, body: b, img })
        },
      }
      this.queue.push(r)
    })
  }

  fetch(method: string, url: string, body: string, headers: Record<string, string>, now: number): { code: number; body: string; ms: number } {
    const log = (code: number, reply: string, ms = 180) => { this.apiLog.unshift({ method, url, code, body, reply }); this.apiLog.length = Math.min(this.apiLog.length, 12); return { code, body: reply, ms } }
    if (!this.up(now)) { this.alert('http-nowifi', 'warn', '还没连上 WiFi 就发起了请求', '先等 WiFi.status() == WL_CONNECTED，再使用 HTTPClient。'); return log(-1, '', 20) }
    let u: URL
    try { u = new URL(url) } catch { this.alert('http-url', 'warn', '网址格式不对', '完整的网址要以 http:// 开头。'); return log(-1, '', 5) }
    if (u.hostname === 'api.synapse.lab') {
      if (u.pathname === '/weather') return log(200, JSON.stringify(this.weather))
      if (u.pathname === '/time') return log(200, JSON.stringify({ hour: new Date().getHours(), minute: new Date().getMinutes() }))
      if (u.pathname === '/chat') {
        if (method !== 'POST') return log(405, '{"error":"use POST"}')
        if (!Object.keys(headers).some(k => k.toLowerCase() === 'content-type')) this.alert('http-ct', 'info', '记得带上 Content-Type', '发 JSON 时加一行 http.addHeader("Content-Type", "application/json");，真实的接口大多会检查它。')
        let msg = ''
        try { msg = JSON.parse(body).message ?? '' } catch { return log(400, '{"error":"invalid json"}') }
        return log(200, JSON.stringify(fakeLLM(String(msg))), 900)
      }
      return log(404, '{"error":"not found"}')
    }
    this.alert('http-host', 'info', '沙盒里没有这个网站', `模拟器不会真的访问互联网。可用的练习接口：http://api.synapse.lab/weather、/time、/chat。同样的代码在真机上可以访问 ${u.hostname}。`)
    return log(-1, '', 60)
  }

  mqttJoin(c: any, id: string, now: number) {
    void id
    if (!this.up(now)) return false
    if (c.host !== 'broker.synapse.lab') { this.alert('mqtt-host', 'warn', '连不上这个 MQTT 服务器', '沙盒里的服务器地址是 broker.synapse.lab，端口 1883。'); return false }
    c.inbox = []; this.mqtt.clients.add(c)
    return true
  }
  mqttSub(c: any, topic: string) { for (const [t, p] of this.mqtt.retained) if (topicMatch(topic, t)) c.inbox.push({ topic: t, payload: p }) }
  mqttPub(topic: string, payload: string, from: string, retain = false) {
    this.mqtt.log.push({ topic, payload, from, t: Date.now() })
    if (this.mqtt.log.length > 60) this.mqtt.log.shift()
    if (retain) this.mqtt.retained.set(topic, payload)
    for (const c of this.mqtt.clients) if (c.up && c.subs.some((s: string) => topicMatch(s, topic))) (c.inbox ??= []).push({ topic, payload })
  }
  reset() { this.at = -1; this.server = null; this.queue = []; this.mqtt.clients.clear() }
}

export function topicMatch(sub: string, topic: string) {
  const a = sub.split('/'), b = topic.split('/')
  for (let i = 0; i < a.length; i++) { if (a[i] === '#') return true; if (a[i] !== '+' && a[i] !== b[i]) return false }
  return a.length === b.length
}

/** 用几条规则假扮大模型，只为练习“发请求、收 JSON、驱动硬件”这条链路 */
function fakeLLM(msg: string) {
  const s = msg.toLowerCase()
  const has = (...w: string[]) => w.some(x => s.includes(x))
  if (has('hot', '热', '38', '35')) return { reply: 'So hot! Fan on.', mood: 'hot', color: '#ff5a1f', fan: true }
  if (has('sad', '难过', 'tired', '累')) return { reply: 'Take a break :)', mood: 'calm', color: '#3d7bff', fan: false }
  if (has('party', '开心', 'happy', 'great')) return { reply: 'Yeah! Party time!', mood: 'happy', color: '#ffc21a', fan: false }
  if (has('hello', 'hi', '你好')) return { reply: 'Hi! I am awake.', mood: 'happy', color: '#2fd06a', fan: false }
  return { reply: 'Got it.', mood: 'calm', color: '#8a5cff', fan: false }
}
