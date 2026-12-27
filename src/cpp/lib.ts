import { INT, type T } from './ast'
import type { ClassSpec, FnSpec, Lib, MethSpec } from './compiler'
import { FONT } from './font5x7'
import { cstr, JsonRef, Ptr, toStr, TC, type VM } from './vm'

const V: T = { k: 'void' }, B: T = { k: 'bool' }, F: T = { k: 'float' }, D: T = { k: 'double' }, STR: T = { k: 'str' }, ANYT: T = { k: 'any' }
const U32 = INT(32, false), I32 = INT(32, true), U8 = INT(8, false)
const OBJ = (cls: string): T => ({ k: 'obj', cls })

export function sprintf(fmt: string, args: any[]): string {
  let k = 0
  return fmt.replace(/%([-+ 0#]*)(\d+|\*)?(?:\.(\d+))?(?:hh|h|ll|l|z)?([diufFeEgGxXcsSpob%])/g, (_, fl: string, w: string, pr: string, c: string) => {
    if (c === '%') return '%'
    let v = args[k++]
    if (v instanceof JsonRef) v = v.get()
    let s: string
    switch (c) {
      case 'd': case 'i': s = String(Math.trunc(Number(v) || 0)); break
      case 'u': { const n = Math.trunc(Number(v) || 0); s = String(n < 0 ? n >>> 0 : n); break }
      case 'f': case 'F': s = Number(v).toFixed(pr === undefined ? 6 : +pr); break
      case 'e': case 'E': s = Number(v).toExponential(pr === undefined ? 6 : +pr); break
      case 'g': case 'G': s = String(Number(v)); break
      case 'x': s = (Number(v) >>> 0).toString(16); break
      case 'X': s = (Number(v) >>> 0).toString(16).toUpperCase(); break
      case 'c': s = String.fromCharCode(Number(v)); break
      case 's': s = cstr(v); if (pr !== undefined) s = s.slice(0, +pr); break
      default: s = String(v)
    }
    if (fl.includes('+') && 'dif'.includes(c) && !s.startsWith('-')) s = '+' + s
    const width = +w || 0
    if (s.length < width) s = fl.includes('-') ? s.padEnd(width) : fl.includes('0') ? (s[0] === '-' ? '-' + s.slice(1).padStart(width - 1, '0') : s.padStart(width, '0')) : s.padStart(width)
    return s
  })
}
const writeBuf = (dst: any, s: string, max = Infinity) => {
  const p = dst instanceof Ptr ? dst : new Ptr(dst, 0)
  const n = Math.min(s.length, max - 1, p.a.length - p.i - 1)
  for (let i = 0; i < n; i++) p.a[p.i + i] = s.charCodeAt(i)
  p.a[p.i + n] = 0
  return n
}
/** Serial.print / display.print / String 共用的格式化：支持第二个参数（进制或小数位） */
export function fmtArg(a: any[], ty: number[]): string {
  if (!a.length) return ''
  const [v, x] = a
  if (a.length > 1 && x !== undefined && typeof x === 'number') {
    const t = ty[0]
    if (t === TC.f32 || t === TC.f64) return toStr(v, t, x)
    if (typeof v === 'number' && [2, 8, 16].includes(x)) return (v < 0 ? v >>> 0 : v).toString(x).toUpperCase()
  }
  return toStr(v, ty[0])
}
const common = (a: T[]): T => {
  if (a.some(t => t.k === 'double')) return D
  if (a.some(t => t.k === 'float')) return F
  const ints = a.filter((t): t is Extract<T, { k: 'int' }> => t.k === 'int')
  return ints.sort((x, y) => y.bits - x.bits)[0] ?? I32
}

const f = (ret: FnSpec['ret'], fn: FnSpec['fn'], min?: number, max = min, extra: Partial<FnSpec> = {}): FnSpec => ({ ret, fn, min, max, ...extra })
const math = (fn: (x: number) => number): FnSpec => f(D, (_, [x]) => fn(x), 1)
const esp = { boards: 'esp32' }, cam = { boards: 'esp32', header: 'esp_camera.h' }
/** camera_config_t 的成员，顺序和官方头文件一致 */
const CAM_CFG = ['pin_pwdn', 'pin_reset', 'pin_xclk', 'pin_sccb_sda', 'pin_sccb_scl', 'pin_d7', 'pin_d6', 'pin_d5', 'pin_d4', 'pin_d3', 'pin_d2', 'pin_d1', 'pin_d0', 'pin_vsync', 'pin_href', 'pin_pclk', 'xclk_freq_hz', 'ledc_timer', 'ledc_channel', 'pixel_format', 'frame_size', 'jpeg_quality', 'fb_count', 'fb_location', 'grab_mode', 'sccb_i2c_port', 'jpeg_buffer_size']
const CAM_SIZES: [string, number, number][] = [['96X96', 96, 96], ['QQVGA', 160, 120], ['128X128', 128, 128], ['QCIF', 176, 144], ['HQVGA', 240, 176], ['240X240', 240, 240], ['QVGA', 320, 240], ['320X320', 320, 320], ['CIF', 400, 296], ['HVGA', 480, 320], ['VGA', 640, 480], ['SVGA', 800, 600], ['XGA', 1024, 768], ['HD', 1280, 720], ['SXGA', 1280, 1024], ['UXGA', 1600, 1200]]
const CAM_SIZE = CAM_SIZES.map(([, w, h]) => [w, h] as [number, number])

const fns: Record<string, FnSpec> = {
  pinMode: f(V, (vm, [p, m]) => vm.hal.pinMode(p, m), 2, 2, { tip: '写成 pinMode(引脚, OUTPUT);' }),
  digitalWrite: f(V, (vm, [p, v]) => { vm.charge(vm.bits === 16 ? 4 : 0.2); vm.hal.digitalWrite(p, v) }, 2, 2, { tip: '写成 digitalWrite(引脚, HIGH);' }),
  digitalRead: f(I32, (vm, [p]) => { vm.charge(vm.bits === 16 ? 4 : 0.2); return vm.hal.digitalRead(p) }, 1),
  analogRead: f(I32, (vm, [p]) => { vm.charge(vm.bits === 16 ? 112 : 60); return vm.hal.analogRead(p) }, 1),
  analogReadMilliVolts: f(U32, (vm, [p]) => { vm.charge(60); return Math.round(vm.hal.analogVolts(p) * 1000) }, 1, 1, esp),
  analogWrite: f(V, (vm, [p, d]) => { vm.charge(6); vm.hal.analogWrite(p, d) }, 2),
  analogReadResolution: f(V, (vm, [b]) => { vm.hal.adcBits = b }, 1, 1, esp),
  analogWriteResolution: f(V, (vm, [p, b]) => { vm.hal.pwmBits = b ?? p }, 1, 2, esp),
  analogSetAttenuation: f(V, () => 0, 1, 1, esp),
  analogReference: f(V, () => 0, 1),
  touchRead: f(I32, () => 60, 1, 1, esp),
  delay: f(V, (vm, [ms]) => { vm.hal.onDelay?.(ms); vm.sleep(ms * 1000) }, 1),
  delayMicroseconds: f(V, (vm, [us]) => vm.sleep(us), 1),
  millis: f(U32, vm => Math.floor((vm.now - vm.boot) / 1000), 0),
  micros: f(U32, vm => Math.floor(vm.now - vm.boot), 0),
  yield: f(V, vm => vm.charge(2), 0),
  map: f(I32, (vm, [x, a, b, c, d]) => { if (a === b) { vm.hint('map0', 'map() 的输入范围是 0', '第 2 和第 3 个参数相同，会除以 0。'); return -1 } return Math.trunc(((x - a) * (d - c)) / (b - a)) + c }, 5, 5, { tip: 'map(数值, 原最小, 原最大, 新最小, 新最大)' }),
  constrain: f(common, (_, [x, a, b]) => Math.min(Math.max(x, a), b), 3),
  min: f(common, (_, [a, b]) => Math.min(a, b), 2),
  max: f(common, (_, [a, b]) => Math.max(a, b), 2),
  abs: f(a => common(a), (_, [x]) => Math.abs(x), 1),
  random: f(I32, (_, [a, b]) => (b === undefined ? Math.floor(Math.random() * a) : a + Math.floor(Math.random() * (b - a))), 1, 2),
  randomSeed: f(V, () => 0, 1),
  esp_random: f(U32, () => Math.floor(Math.random() * 4294967296), 0, 0, esp),
  tone: f(V, (vm, [p, hz, ms]) => vm.hal.tone(p, hz, ms), 2, 3),
  noTone: f(V, (vm, [p]) => vm.hal.tone(p, 0), 1),
  pulseIn: f(U32, (vm, [p, lv, to]) => vm.hal.pulseIn(vm, p, lv, to ?? 1000000), 2, 3),
  attachInterrupt: f(V, (vm, [p, fn, m]) => vm.hal.attach(p, fn, m), 3, 3, { tip: 'attachInterrupt(digitalPinToInterrupt(引脚), 函数名, FALLING)' }),
  detachInterrupt: f(V, (vm, [p]) => vm.hal.attach(p, null, 0), 1),
  digitalPinToInterrupt: f(I32, (vm, [p]) => { if (vm.bits === 16 && p !== 2 && p !== 3) { vm.hint('int-pin', 'UNO 只有 2 号和 3 号引脚支持外部中断', `代码里用了 ${p} 号脚，中断不会触发。把线换到 2 或 3。`); return -1 } return p }, 1),
  noInterrupts: f(V, () => 0, 0), interrupts: f(V, () => 0, 0), cli: f(V, () => 0, 0), sei: f(V, () => 0, 0),
  sqrt: math(Math.sqrt), sin: math(Math.sin), cos: math(Math.cos), tan: math(Math.tan), atan: math(Math.atan), exp: math(Math.exp), log: math(Math.log), log10: math(Math.log10), asin: math(Math.asin), acos: math(Math.acos),
  floor: math(Math.floor), ceil: math(Math.ceil), round: f(I32, (_, [x]) => Math.round(x), 1), fabs: math(Math.abs),
  atan2: f(D, (_, [a, b]) => Math.atan2(a, b), 2), pow: f(D, (_, [a, b]) => a ** b, 2), fmod: f(D, (_, [a, b]) => a % b, 2),
  sq: f(common, (_, [x]) => x * x, 1), radians: math(x => (x * Math.PI) / 180), degrees: math(x => (x * 180) / Math.PI),
  isnan: f(B, (_, [x]) => (Number.isNaN(x) ? 1 : 0), 1), isinf: f(B, (_, [x]) => (Math.abs(x) === Infinity ? 1 : 0), 1),
  bitRead: f(I32, (_, [x, b]) => (x >> b) & 1, 2), bit: f(U32, (_, [b]) => 2 ** b, 1),
  highByte: f(U8, (_, [x]) => (x >> 8) & 255, 1), lowByte: f(U8, (_, [x]) => x & 255, 1),
  F: f({ k: 'cstr' }, (_, [s]) => s, 1), PSTR: f({ k: 'cstr' }, (_, [s]) => s, 1),
  strlen: f(I32, (_, [s]) => cstr(s).length, 1), strcmp: f(I32, (_, [a, b]) => (cstr(a) === cstr(b) ? 0 : cstr(a) < cstr(b) ? -1 : 1), 2),
  strncmp: f(I32, (_, [a, b, n]) => (cstr(a).slice(0, n) === cstr(b).slice(0, n) ? 0 : 1), 3), strstr: f(I32, (_, [a, b]) => (cstr(a).includes(cstr(b)) ? 1 : 0), 2),
  strcpy: f(V, (_, [d, s]) => writeBuf(d, cstr(s)), 2), strcat: f(V, (_, [d, s]) => writeBuf(d, cstr(d) + cstr(s)), 2), strncpy: f(V, (_, [d, s, n]) => writeBuf(d, cstr(s), n + 1), 3),
  atoi: f(I32, (_, [s]) => parseInt(cstr(s)) || 0, 1), atof: f(D, (_, [s]) => parseFloat(cstr(s)) || 0, 1), atol: f(I32, (_, [s]) => parseInt(cstr(s)) || 0, 1),
  snprintf: f(I32, (_, [d, n, fm, ...r]) => writeBuf(d, sprintf(cstr(fm), r), n), 3, 20), sprintf: f(I32, (_, [d, fm, ...r]) => writeBuf(d, sprintf(cstr(fm), r)), 2, 20),
  printf: f(V, (vm, [fm, ...r]) => vm.hal.serialPrint(vm, sprintf(cstr(fm), r)), 1, 20, esp),
  isDigit: f(B, (_, [c]) => (c >= 48 && c <= 57 ? 1 : 0), 1), isAlpha: f(B, (_, [c]) => (/[a-z]/i.test(String.fromCharCode(c)) ? 1 : 0), 1), isSpace: f(B, (_, [c]) => (c <= 32 ? 1 : 0), 1),
  toupper: f(INT(8, true, true), (_, [c]) => String.fromCharCode(c).toUpperCase().charCodeAt(0), 1), tolower: f(INT(8, true, true), (_, [c]) => String.fromCharCode(c).toLowerCase().charCodeAt(0), 1),
  memset: f(V, (_, [d, v, n]) => { const p = d instanceof Ptr ? d : new Ptr(d, 0); for (let i = 0; i < n && p.i + i < p.a.length; i++) p.a[p.i + i] = v }, 3),
  shiftOut: f(V, () => 0, 4),
  __strfmt: f(STR, (_, a, ty) => fmtArg(a, ty)),

  /* —— ESP32 —— */
  ledcAttach: f(B, (vm, [p, hz, bits]) => { vm.hal.ledc(p, hz, bits); return 1 }, 3, 3, { ...esp, tip: 'ledcAttach(引脚, 频率, 分辨率位数)，这是 3.x 版核心库的新写法' }),
  ledcWrite: f(B, (vm, [p, d]) => { vm.hal.ledcWrite(p, d); return 1 }, 2, 2, esp),
  ledcWriteTone: f(U32, (vm, [p, hz]) => { vm.hal.tone(p, hz); return hz }, 2, 2, esp),
  ledcDetach: f(B, (vm, [p]) => { vm.hal.digitalWrite(p, 0); return 1 }, 1, 1, esp),
  psramFound: f(B, vm => (vm.hal.partsOf('camera').length ? 1 : 0), 0, 0, esp),
  esp_camera_init: f(I32, (vm, [p]) => {
    const c = Object.fromEntries(CAM_CFG.map((k, i) => [k, p.a[p.i][i]])), r = vm.hal.eyeOpen(c, CAM_SIZE[c.frame_size] ?? [320, 240])
    vm.sleep(r ? 120000 : 300000)
    return r
  }, 1, 1, { ...cam, tip: '写成 esp_camera_init(&config)，前面的 & 不能少' }),
  esp_camera_deinit: f(I32, vm => { vm.hal.eye = null; return 0 }, 0, 0, cam),
  esp_camera_fb_get: f({ k: 'ptr', of: { k: 'struct', name: 'camera_fb_t' } }, vm => {
    const e = vm.hal.eye
    if (!e) { vm.hint('cam-init', '摄像头还没有打开', '先调用 esp_camera_init(&config)，返回 ESP_OK 才能拍照。'); return 0 }
    if (e.out >= e.count) { vm.hint('cam-return', '照片没有还回去，拿不到下一张', '每次 esp_camera_fb_get() 用完，都要 esp_camera_fb_return(fb);。内存里只放得下几张，不还就满了。'); vm.sleep(4e6); return 0 }
    const b = vm.hal.eyeShot(vm.now)
    return typeof b === 'number' ? vm.retry(b) : new Ptr([[new Ptr(b as any, 0), b.length, e.w, e.h, e.fmt]], 0)
  }, 0, 0, cam),
  esp_camera_fb_return: f(V, (vm, [p]) => { const e = vm.hal.eye; if (e && p) { e.out = Math.max(0, e.out - 1); e.free = vm.now } }, 1, 1, cam),
  esp_sleep_enable_timer_wakeup: f(I32, (vm, [us]) => { vm.hal.wakeTimer = us; return 0 }, 1, 1, esp),
  esp_sleep_enable_ext0_wakeup: f(I32, (vm, [p, l]) => { vm.hal.wakePin = { pin: p, level: l }; return 0 }, 2, 2, esp),
  esp_deep_sleep_start: f(V, vm => { vm.hal.deepSleep(vm); vm.sleep(1) }, 0, 0, esp),
  esp_deep_sleep: f(V, (vm, [us]) => { vm.hal.wakeTimer = us; vm.hal.deepSleep(vm); vm.sleep(1) }, 1, 1, esp),
  esp_sleep_get_wakeup_cause: f(I32, vm => vm.hal.wakeCause, 0, 0, esp),
  xTaskCreatePinnedToCore: f(I32, (vm, [fn, name, , arg, , h, core]) => mkTask(vm, fn, name, arg, h, core), 7, 7, { ...esp, tip: 'xTaskCreatePinnedToCore(函数, "名字", 栈大小, NULL, 优先级, NULL, 核心编号)' }),
  xTaskCreate: f(I32, (vm, [fn, name, , arg, , h]) => mkTask(vm, fn, name, arg, h, 1), 6, 6, esp),
  vTaskDelay: f(V, (vm, [t]) => vm.sleep(t * 1000), 1, 1, esp),
  vTaskDelete: f(V, vm => { vm.th.done = true; vm.sleep(0) }, 1, 1, esp),
  pdMS_TO_TICKS: f(U32, (_, [x]) => x, 1, 1, esp), xTaskGetTickCount: f(U32, vm => Math.floor((vm.now - vm.boot) / 1000), 0, 0, esp),
  xPortGetCoreID: f(I32, vm => vm.th.core, 0, 0, esp),
  xQueueCreate: f(ANYT, (_, [n]) => ({ q: [], n }), 2, 2, esp),
  xQueueSend: f(B, (vm, [q, p, to]) => { if (q.q.length >= q.n) { if (!to) return 0; return vm.retry(1000) } q.q.push(p instanceof Ptr ? p.a[p.i] : p); return 1 }, 3, 3, esp),
  xQueueReceive: f(B, (vm, [q, p, to]) => { if (!q.q.length) { if (!to) return 0; const d = (vm.th as any).deadline ??= vm.now + to * 1000; if (vm.now >= d) { (vm.th as any).deadline = undefined; return 0 } return vm.retry(1000) } (vm.th as any).deadline = undefined; p.a[p.i] = q.q.shift(); return 1 }, 3, 3, esp),
  xSemaphoreCreateMutex: f(ANYT, () => ({ taken: false }), 0, 0, esp),
  xSemaphoreTake: f(B, (vm, [s]) => { if (s.taken) return vm.retry(500); s.taken = true; return 1 }, 2, 2, esp),
  xSemaphoreGive: f(B, (_, [s]) => { s.taken = false; return 1 }, 1, 1, esp),
  setCpuFrequencyMhz: f(B, (vm, [m]) => { vm.hal.cpuMhz = m; return 1 }, 1, 1, esp),
  getCpuFrequencyMhz: f(U32, vm => vm.hal.cpuMhz, 0, 0, esp),
  deserializeJson: f(OBJ('DeserializationError'), (_, [doc, s]) => { try { doc.json = JSON.parse(cstr(s)); return 0 } catch { return { err: cstr(s).trim() ? 'InvalidInput' : 'EmptyInput' } } }, 2, 2, { header: 'ArduinoJson.h' }),
  serializeJson: f(I32, (vm, [doc, out]) => { const s = JSON.stringify(doc instanceof JsonRef ? doc.get() : doc.json); if (out instanceof Ptr) { if (Array.isArray(out.a[out.i])) writeBuf(out.a[out.i], s); else out.a[out.i] = s } else if (out?.serial) vm.hal.serialPrint(vm, s); return s.length }, 2, 3, { header: 'ArduinoJson.h', refs: [1] }),
}
function mkTask(vm: VM, fn: any, name: any, arg: any, h: any, core: number) {
  const t = vm.spawn(cstr(name), fn.fn, [arg], core, vm.now)
  if (h instanceof Ptr) h.a[h.i] = t
  return 1
}

/* —— 类 —— */
const m = (ret: MethSpec['ret'], fn: MethSpec['fn'], extra: Partial<MethSpec> = {}): MethSpec => ({ ret, fn, ...extra })

const String_: ClassSpec = {
  make: (_: any, a: any[], ty: any) => fmtArg(a, ty),
  methods: {
    length: m(I32, (_, s) => cstr(s).length), charAt: m(INT(8, true, true), (_, s, [i]) => s.charCodeAt(i) || 0),
    substring: m(STR, (_, s, [a, b]) => cstr(s).slice(a, b)), indexOf: m(I32, (_, s, [x, from]) => cstr(s).indexOf(typeof x === 'number' ? String.fromCharCode(x) : cstr(x), from ?? 0)),
    lastIndexOf: m(I32, (_, s, [x]) => cstr(s).lastIndexOf(typeof x === 'number' ? String.fromCharCode(x) : cstr(x))),
    toInt: m(I32, (_, s) => parseInt(cstr(s)) || 0), toFloat: m(F, (_, s) => parseFloat(cstr(s)) || 0), toDouble: m(D, (_, s) => parseFloat(cstr(s)) || 0),
    equals: m(B, (_, s, [x]) => (cstr(s) === cstr(x) ? 1 : 0)), equalsIgnoreCase: m(B, (_, s, [x]) => (cstr(s).toLowerCase() === cstr(x).toLowerCase() ? 1 : 0)),
    startsWith: m(B, (_, s, [x]) => (cstr(s).startsWith(cstr(x)) ? 1 : 0)), endsWith: m(B, (_, s, [x]) => (cstr(s).endsWith(cstr(x)) ? 1 : 0)),
    c_str: m({ k: 'cstr' }, (_, s) => s), isEmpty: m(B, (_, s) => (cstr(s) ? 0 : 1)), reserve: m(B, () => 1),
    trim: m(STR, (_, s) => s.trim()), toUpperCase: m(STR, (_, s) => s.toUpperCase()), toLowerCase: m(STR, (_, s) => s.toLowerCase()), clear: m(STR, () => ''),
    replace: m(STR, (_, s, [a, b]) => s.split(typeof a === 'number' ? String.fromCharCode(a) : cstr(a)).join(typeof b === 'number' ? String.fromCharCode(b) : cstr(b))),
    remove: m(STR, (_, s, [i, n]) => s.slice(0, i) + (n === undefined ? '' : s.slice(i + n))),
    concat: m(STR, (_, s, a, ty) => s + fmtArg(a, ty)), setCharAt: m(STR, (_, s, [i, c]) => s.slice(0, i) + String.fromCharCode(c) + s.slice(i + 1)),
  },
}
const printers = (out: (vm: VM, self: any, s: string) => any): Record<string, MethSpec> => ({
  print: m(I32, (vm, o, a, ty) => { out(vm, o, fmtArg(a, ty)); return 1 }),
  println: m(I32, (vm, o, a, ty) => { out(vm, o, fmtArg(a, ty) + '\r\n'); return 1 }),
  printf: m(I32, (vm, o, [fm, ...r]) => { out(vm, o, sprintf(cstr(fm), r)); return 1 }, { boards: 'esp32', tip: 'UNO 的 Serial 没有 printf。分几次 print，或者先用 snprintf 拼好字符串。' }),
})
const rx = (vm: VM) => vm.hal.serialIn as number[]
const Serial_: ClassSpec = {
  make: () => ({ serial: true }),
  methods: {
    begin: m(V, (vm, _, [baud]) => vm.hal.serialBegin(baud)), end: m(V, () => 0), setTimeout: m(V, () => 0), flush: m(V, () => 0), setDebugOutput: m(V, () => 0),
    ...printers((vm, _, s) => vm.hal.serialPrint(vm, s)),
    write: m(I32, (vm, _, [c]) => { vm.hal.serialPrint(vm, typeof c === 'number' ? String.fromCharCode(c & 255) : cstr(c)); return 1 }),
    available: m(I32, vm => rx(vm).length), read: m(I32, vm => rx(vm).shift() ?? -1), peek: m(I32, vm => rx(vm)[0] ?? -1),
    readString: m(STR, vm => { vm.sleep(50000); const s = String.fromCharCode(...rx(vm)); rx(vm).length = 0; return s }),
    readStringUntil: m(STR, (vm, _, [c]) => { const q = rx(vm); let i = q.indexOf(c); if (i < 0) i = q.length; const s = String.fromCharCode(...q.splice(0, i)); q.shift(); return s }),
    parseInt: m(I32, vm => { const s = String.fromCharCode(...rx(vm)); const r = /-?\d+/.exec(s); rx(vm).splice(0, r ? r.index + r[0].length : s.length); return r ? parseInt(r[0]) : 0 }),
    parseFloat: m(F, vm => { const s = String.fromCharCode(...rx(vm)); const r = /-?\d+(\.\d+)?/.exec(s); rx(vm).splice(0, r ? r.index + r[0].length : s.length); return r ? parseFloat(r[0]) : 0 }),
  },
}
const Wire_: ClassSpec = {
  make: () => ({ addr: 0, buf: [], rx: [] }),
  methods: {
    begin: m(V, (vm, _, [sda, scl]) => { if (sda !== undefined && vm.bits === 32) { vm.hal.i2c.sda = sda; vm.hal.i2c.scl = scl } vm.hal.i2c.on = true }), end: m(V, () => 0), setClock: m(V, () => 0),
    beginTransmission: m(V, (_, w, [a]) => { w.addr = a; w.buf = [] }), write: m(I32, (_, w, [x]) => { w.buf.push(x); return 1 }),
    endTransmission: m(U8, (vm, w) => { vm.charge(120); return vm.hal.i2cFind(w.addr) ? 0 : 2 }),
    requestFrom: m(I32, () => 0), available: m(I32, (_, w) => w.rx.length), read: m(I32, (_, w) => w.rx.shift() ?? -1),
  },
}
const Servo_: ClassSpec = {
  header: 'Servo.h|ESP32Servo.h', make: () => ({ pin: -1, deg: 90 }),
  methods: {
    attach: m(I32, (vm, s, [p]) => { s.pin = p; vm.hal.servo(p, 1500); return 1 }), detach: m(V, (vm, s) => { vm.hal.servo(s.pin, 0); s.pin = -1 }), attached: m(B, (_, s) => (s.pin >= 0 ? 1 : 0)),
    write: m(V, (vm, s, [d]) => { if (s.pin < 0) return vm.hint('servo-attach', '舵机还没有 attach', '先在 setup() 里写 myServo.attach(引脚);，再 write 角度。'); s.deg = Math.max(0, Math.min(180, d)); vm.hal.servo(s.pin, 544 + (s.deg / 180) * (2400 - 544)) }),
    writeMicroseconds: m(V, (vm, s, [us]) => vm.hal.servo(s.pin, us)), read: m(I32, (_, s) => s.deg), setPeriodHertz: m(V, () => 0),
  },
}
const Stepper_: ClassSpec = {
  header: 'Stepper.h', make: (vm: any, [turn, ...pins]: any[]) => { for (const p of pins) vm.hal.pinMode(p, 1); return { turn, pins, n: 0, gap: 0, last: -1e9 } },
  methods: {
    setSpeed: m(V, (_, s, [rpm]) => { s.gap = rpm > 0 ? 6e7 / s.turn / rpm : 0 }), version: m(I32, () => 5),
    step: m(V, (vm, s, [k]) => {
      const left = Math.abs(Math.trunc(k)), dir = k < 0 ? -1 : 1
      if (!left) return
      if (!s.gap) vm.hint('stepper-speed', '还没告诉步进电机转多快', '先在 setup() 里写 motor.setSpeed(12);，单位是每分钟多少圈。没有这句，线圈换得太快，它只会原地发抖。')
      const gap = Math.max(100, s.gap), from = Math.max(vm.now, s.last + gap)
      vm.hal.stepTrain(s.pins, s.n, dir, left, from, gap)
      s.n += dir * left; s.last = from + (left - 1) * gap
      vm.sleep(s.last - vm.now)
    }),
  },
}
/** ESP_I2S：先攒够一小段再交货。太久没来取，只留最近的 90 毫秒 */
const i2sTake = (vm: VM, s: any, n: number): any => {
  if (!s.on) { vm.hint('i2s-begin', 'I²S 还没有开始', '先 setPins(...)，再 begin(...)，然后才能读声音。'); return null }
  if (!s.due) { s.from = Math.max(s.next, vm.now - 90000); s.due = s.from + (n / s.rate) * 1e6 }
  if (vm.now < s.due) return vm.retry(s.due - vm.now)
  const d = vm.hal.micRead(s, s.from / 1e6, n)
  s.next = s.due; s.due = 0
  return d.map((v: number) => (s.bits === 32 ? Math.round(Math.max(-32768, Math.min(32767.9, v)) * 256) * 256 : Math.round(Math.max(-32768, Math.min(32767, v)))))
}
const I2S_: ClassSpec = {
  header: 'ESP_I2S.h', boards: 'esp32', make: () => ({ bclk: -1, ws: -1, dout: -1, din: -1, rate: 16000, bits: 16, slot: 1, ch: 1, on: false, next: 0, due: 0, from: 0, q: [] as number[] }),
  methods: {
    setPins: m(V, (_, s, [k, w, o, i]) => { s.bclk = k; s.ws = w; s.dout = o; s.din = i ?? -1 }), end: m(B, (_, s) => { s.on = false; return 1 }), lastError: m(I32, () => 0), available: m(I32, (_, s) => (s.on && s.din >= 0 ? 1920 : -1)),
    begin: m(B, (vm, s, [, rate, bits, ch, slot]) => {
      if (s.bclk < 0 || s.ws < 0) { vm.hint('i2s-pins', 'I²S 还不知道线接在哪', '先写 setPins(SCK, WS, 喇叭, SD);，没有喇叭就填 -1。'); return 0 }
      s.rate = rate; s.bits = bits; s.ch = ch; s.slot = slot === undefined || slot < 0 ? (ch === 2 ? 3 : 1) : slot; s.on = true; s.next = vm.now; s.due = 0; s.q = []
      if (bits !== 32) vm.hint('mic-bits', 'INMP441 要用 32 位来读', '它的手册规定每个声道走满 32 个时钟。写成 16 位，时钟不够，声音可能残缺。改成 I2S_DATA_BIT_WIDTH_32BIT，读出来再 >> 16。')
      vm.hal.clock(s.bclk); vm.hal.clock(s.ws); if (s.din >= 0) vm.hal.pinMode(s.din, 0)
      return 1
    }),
    readBytes: m(U32, (vm, s, [dst, size]) => {
      const p = dst instanceof Ptr ? dst : new Ptr(dst, 0), n = Math.min(Math.floor(size / (s.bits / 8)), p.a.length - p.i), k = s.ch === 2 ? 2 : 1, d = i2sTake(vm, s, Math.floor(n / k))
      if (!Array.isArray(d)) return d ?? 0
      for (let i = 0; i < d.length; i++) for (let j = 0; j < k; j++) p.a[p.i + i * k + j] = j ? 0 : d[i]
      return d.length * k * (s.bits / 8)
    }),
    read: m(I32, (vm, s) => { if (!s.q.length) { const d = i2sTake(vm, s, 240); if (!Array.isArray(d)) return d ?? -1; s.q = d } vm.charge(2); return s.q.shift() }),
  },
}
const DHT_: ClassSpec = {
  header: 'DHT.h', make: (_: any, [p]: any[]) => ({ pin: p, on: false }),
  methods: {
    begin: m(V, (vm, d) => { d.on = true; d.t0 = vm.now }),
    readTemperature: m(F, (vm, d, [fh]) => { vm.charge(4000); const r = vm.hal.dhtRead(d.pin); return !d.on || !r ? NaN : fh ? r.temp * 1.8 + 32 : Math.round(r.temp * 10) / 10 }),
    readHumidity: m(F, (vm, d) => { vm.charge(4000); const r = vm.hal.dhtRead(d.pin); return !d.on || !r ? NaN : r.hum }),
    computeHeatIndex: m(F, (_, __, [t, h]) => t + 0.05 * (h - 40)),
  },
}

const px = (d: any, x: number, y: number, c: number) => {
  x = Math.trunc(x); y = Math.trunc(y)
  if (x < 0 || y < 0 || x >= d.w || y >= d.h) return
  const i = y * d.w + x
  d.fb[i] = c === 2 ? d.fb[i] ^ 1 : c ? 1 : 0
}
const line = (d: any, x0: number, y0: number, x1: number, y1: number, c: number) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= n; i++) px(d, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c)
}
const OLED_: ClassSpec = {
  header: 'Adafruit_SSD1306.h',
  make: (_: any, [w, h]: any[]) => ({ w: w ?? 128, h: h ?? 64, fb: new Uint8Array((w ?? 128) * (h ?? 64)), x: 0, y: 0, size: 1, col: 1, bg: null as number | null, ok: false, addr: 0x3c }),
  methods: {
    begin: m(B, (vm, d, [, addr]) => { d.addr = addr ?? 0x3c; vm.hal.i2c.on = true; vm.sleep(30000); d.ok = true; d.fb.fill(0); return 1 }),
    clearDisplay: m(V, (_, d) => { d.fb.fill(0) }),
    display: m(V, (vm, d) => { vm.sleep(vm.bits === 16 ? 25000 : 23000); if (!d.ok) return vm.hint('oled-begin', '屏幕还没初始化', '在 setup() 里先调用 display.begin(SSD1306_SWITCHCAPVCC, 0x3C);'); vm.hal.oledShow(d) }),
    setTextSize: m(V, (_, d, [s]) => { d.size = Math.max(1, s) }), setTextColor: m(V, (_, d, [c, b]) => { d.col = c; d.bg = b ?? null }), setCursor: m(V, (_, d, [x, y]) => { d.x = x; d.y = y }), setTextWrap: m(V, () => 0), setRotation: m(V, () => 0), cp437: m(V, () => 0), dim: m(V, () => 0),
    invertDisplay: m(V, (vm, d, [i]) => { d.inv = !!i; vm.hal.oledShow(d) }),
    width: m(I32, (_, d) => d.w), height: m(I32, (_, d) => d.h), getCursorX: m(I32, (_, d) => d.x), getCursorY: m(I32, (_, d) => d.y),
    drawPixel: m(V, (_, d, [x, y, c]) => px(d, x, y, c)), drawLine: m(V, (_, d, [a, b, x, y, c]) => line(d, a, b, x, y, c)),
    drawFastHLine: m(V, (_, d, [x, y, w, c]) => line(d, x, y, x + w - 1, y, c)), drawFastVLine: m(V, (_, d, [x, y, h, c]) => line(d, x, y, x, y + h - 1, c)),
    drawRect: m(V, (_, d, [x, y, w, h, c]) => { line(d, x, y, x + w - 1, y, c); line(d, x, y + h - 1, x + w - 1, y + h - 1, c); line(d, x, y, x, y + h - 1, c); line(d, x + w - 1, y, x + w - 1, y + h - 1, c) }),
    fillRect: m(V, (_, d, [x, y, w, h, c]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(d, x + i, y + j, c) }),
    drawRoundRect: m(V, (_, d, [x, y, w, h, r, c]) => { line(d, x + r, y, x + w - 1 - r, y, c); line(d, x + r, y + h - 1, x + w - 1 - r, y + h - 1, c); line(d, x, y + r, x, y + h - 1 - r, c); line(d, x + w - 1, y + r, x + w - 1, y + h - 1 - r, c) }),
    fillRoundRect: m(V, (_, d, [x, y, w, h, r, c]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = Math.max(r - i, i - (w - 1 - r), 0), dy = Math.max(r - j, j - (h - 1 - r), 0); if (dx * dx + dy * dy <= r * r + 1) px(d, x + i, y + j, c) } }),
    drawCircle: m(V, (_, d, [x, y, r, c]) => { const n = Math.ceil(r * 7) + 8; const seen = new Set<number>(); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, X = Math.round(x + r * Math.cos(a)), Y = Math.round(y + r * Math.sin(a)), key = Y * 999 + X; if (!seen.has(key)) { seen.add(key); px(d, X, Y, c) } } }),
    fillCircle: m(V, (_, d, [x, y, r, c]) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) px(d, x + i, y + j, c) }),
    ...printers((vm, d, s) => {
      for (const ch of s) {
        const cc = ch.charCodeAt(0)
        if (ch === '\r') { d.x = 0; continue }
        if (ch === '\n') { d.x = 0; d.y += 8 * d.size; continue }
        if (cc > 126) { vm.hint('oled-cn', 'OLED 默认字库没有中文', 'Adafruit_GFX 自带的字体只有英文、数字和符号。要显示中文，真机上可以改用 U8g2 库的中文字体。'); }
        if (d.x + 6 * d.size > d.w) { d.x = 0; d.y += 8 * d.size }
        const o = (cc >= 32 && cc < 127 ? cc - 32 : 31) * 5
        for (let i = 0; i < 6; i++) { const col = i < 5 ? FONT[o + i] : 0; for (let j = 0; j < 8; j++) { const on = (col >> j) & 1; if (on || d.bg !== null) for (let a = 0; a < d.size; a++) for (let b = 0; b < d.size; b++) px(d, d.x + i * d.size + a, d.y + j * d.size + b, on ? d.col : d.bg!) } }
        d.x += 6 * d.size
      }
    }),
  },
}
OLED_.methods.printf = { ...OLED_.methods.printf, tip: 'UNO 上没有 display.printf，分几次 print 就行。' }

const hsv = (h: number, s: number, v: number) => { const H = ((h % 65536) / 65536) * 6, C = (v * s) / 255, X = C * (1 - Math.abs((H % 2) - 1)), M = v - C; const [r, g, b] = H < 1 ? [C, X, 0] : H < 2 ? [X, C, 0] : H < 3 ? [0, C, X] : H < 4 ? [0, X, C] : H < 5 ? [X, 0, C] : [C, 0, X]; return (Math.round(r + M) << 16) | (Math.round(g + M) << 8) | Math.round(b + M) }
const Neo_: ClassSpec = {
  header: 'Adafruit_NeoPixel.h', make: (_: any, [n, p]: any[]) => ({ n, pin: p, px: new Array(n).fill(0), br: 255, on: false }),
  methods: {
    begin: m(V, (_, o) => { o.on = true }), numPixels: m(I32, (_, o) => o.n), setBrightness: m(V, (_, o, [b]) => { o.br = b }), clear: m(V, (_, o) => { o.px.fill(0) }),
    setPixelColor: m(V, (_, o, [i, r, g, b]) => { if (i >= 0 && i < o.n) o.px[i] = g === undefined ? r : ((r & 255) << 16) | ((g & 255) << 8) | (b & 255) }),
    fill: m(V, (_, o, [c, a, n]) => { for (let i = a ?? 0; i < (n ? (a ?? 0) + n : o.n); i++) o.px[i] = c ?? 0 }),
    show: m(V, (vm, o) => { vm.charge(o.n * 30 + 80); if (!o.on) vm.hint('neo-begin', '彩灯还没有 begin()', '在 setup() 里先写 strip.begin();'); vm.hal.neoShow(o) }),
    Color: m(U32, (_, __, [r, g, b]) => ((r & 255) << 16) | ((g & 255) << 8) | (b & 255)), ColorHSV: m(U32, (_, __, [h, s, v]) => hsv(((h % 65536) + 65536) % 65536, s ?? 255, v ?? 255)), gamma32: m(U32, (_, __, [c]) => c),
    getPixelColor: m(U32, (_, o, [i]) => o.px[i] ?? 0),
  },
}

/* —— 网络 —— */
const IP: ClassSpec = { make: (_: any, a: any[]) => ({ toString: () => a.join('.') }), methods: { toString: m(STR, (_, o) => o.toString()) } }
const ip = (s: string) => ({ toString: () => s })
const WiFi_: ClassSpec = {
  header: 'WiFi.h', boards: 'esp32', make: () => ({}),
  methods: {
    mode: m(B, () => 1), setSleep: m(B, () => 1), setHostname: m(B, () => 1), setAutoReconnect: m(B, () => 1), begin: m(I32, (vm, _, [s, p]) => { vm.hal.net.join(cstr(s), cstr(p), vm.now); return 6 }),
    status: m(I32, vm => { vm.charge(2); return vm.hal.net.status(vm.now) }), isConnected: m(B, vm => (vm.hal.net.status(vm.now) === 3 ? 1 : 0)), waitForConnectResult: m(I32, vm => { const s = vm.hal.net.status(vm.now); return s === 6 ? vm.retry(50000) : s }),
    localIP: m(OBJ('IPAddress'), vm => ip(vm.hal.net.status(vm.now) === 3 ? '192.168.4.23' : '0.0.0.0')), SSID: m(STR, (vm, _, [i]) => (i === undefined ? vm.hal.net.ssid : vm.hal.net.scan()[i]?.ssid ?? '')), RSSI: m(I32, (vm, _, [i]) => (i === undefined ? -52 - Math.floor(Math.random() * 5) : vm.hal.net.scan()[i]?.rssi ?? 0)),
    macAddress: m(STR, () => '24:6F:28:A1:B2:C3'), disconnect: m(B, vm => { vm.hal.net.leave(); return 1 }), reconnect: m(B, vm => { vm.hal.net.join(vm.hal.net.ssid, vm.hal.net.pass, vm.now); return 1 }),
    scanNetworks: m(I32, vm => { vm.sleep(2200000); return vm.hal.net.scan().length }), softAP: m(B, (vm, _, [s]) => { vm.hal.net.ap = cstr(s); return 1 }), softAPIP: m(OBJ('IPAddress'), () => ip('192.168.4.1')), gatewayIP: m(OBJ('IPAddress'), () => ip('192.168.4.1')),
  },
}
const Client_: ClassSpec = { header: 'WiFi.h', boards: 'esp32', make: () => ({}), methods: { setInsecure: m(V, () => 0), stop: m(V, () => 0), connected: m(B, () => 1), setCACert: m(V, () => 0) } }
const Web_: ClassSpec = {
  header: 'WebServer.h', boards: 'esp32', make: (_: any, [port]: any[]) => ({ port: port ?? 80, routes: [] as any[], nf: null, up: false, cur: null as any }),
  methods: {
    on: m(V, (_, s, a) => { const fn = a.at(-1); s.routes.push({ path: cstr(a[0]), method: a.length > 2 ? a[1] : 0, fn }) }), onNotFound: m(V, (_, s, [fn]) => { s.nf = fn }),
    begin: m(V, (vm, s) => { s.up = true; vm.hal.net.server = s }), stop: m(V, (_, s) => { s.up = false }), close: m(V, (_, s) => { s.up = false }), enableCORS: m(V, () => 0),
    handleClient: m(V, (vm, s) => {
      vm.charge(20)
      vm.hal.net.lastPoll = vm.now
      const r = s.up ? vm.hal.net.take(vm.now) : null
      if (!r) return
      s.cur = r
      const rt = s.routes.find((x: any) => x.path === r.path && (!x.method || x.method === (r.method === 'POST' ? 3 : 1)))
      if (rt) vm.invoke(rt.fn, []); else if (s.nf) vm.invoke(s.nf, []); else r.done(404, 'text/plain', 'Not found: ' + r.path)
    }),
    send: m(V, (vm, s, [code, type, body]) => { vm.charge(3000); s.cur?.done(code, cstr(type ?? ''), cstr(body ?? '')) }), sendHeader: m(V, (_, s, [k, v]) => { if (s.cur) s.cur.headers[cstr(k).toLowerCase()] = cstr(v) }),
    send_P: m(V, (vm, s, [code, type, body, n]) => {
      const img = body instanceof Ptr ? (body.a as any).frame : null, len = n ?? (img ? 0 : cstr(body ?? '').length)
      vm.sleep(3000 + len / 0.6) // WiFi 大约每毫秒送 600 字节
      if (!img) return s.cur?.done(code, cstr(type ?? ''), cstr(body ?? ''))
      if (img.fmt !== 4) vm.hint('cam-raw', '送出去的不是 JPEG，手机打不开', '网页只认得压缩过的照片。把 pixel_format 改成 PIXFORMAT_JPEG。')
      const m = vm.hal.partsOf('camera')[0]; if (m) { m.st.sent = (m.st.sent ?? 0) + 1; m.st.sentW = img.w; m.st.sentLen = len }
      s.cur?.done(code, cstr(type ?? ''), '', img)
    }),
    arg: m(STR, (_, s, [k]) => (cstr(k) === 'plain' ? s.cur?.body ?? '' : s.cur?.args[cstr(k)] ?? '')), hasArg: m(B, (_, s, [k]) => (s.cur && cstr(k) in s.cur.args ? 1 : 0)), uri: m(STR, (_, s) => s.cur?.path ?? ''), method: m(I32, (_, s) => (s.cur?.method === 'POST' ? 3 : 1)), args: m(I32, (_, s) => Object.keys(s.cur?.args ?? {}).length),
  },
}
const Http_: ClassSpec = {
  header: 'HTTPClient.h', boards: 'esp32', make: () => ({ url: '', body: '', headers: {} }),
  methods: {
    begin: m(B, (_, h, a) => { h.url = cstr(a.at(-1)); return 1 }), addHeader: m(V, (_, h, [k, v]) => { h.headers[cstr(k)] = cstr(v) }), setTimeout: m(V, () => 0), end: m(V, () => 0),
    GET: m(I32, (vm, h) => { const r = vm.hal.net.fetch('GET', h.url, '', h.headers, vm.now); vm.sleep(r.ms * 1000); h.body = r.body; return r.code }), POST: m(I32, (vm, h, [b]) => { const r = vm.hal.net.fetch('POST', h.url, cstr(b), h.headers, vm.now); vm.sleep(r.ms * 1000); h.body = r.body; return r.code }),
    getString: m(STR, (_, h) => h.body), getSize: m(I32, (_, h) => h.body.length), errorToString: m(STR, (_, __, [c]) => (c === -1 ? 'connection refused' : c === -11 ? 'read Timeout' : 'error ' + c)),
  },
}
const Mqtt_: ClassSpec = {
  header: 'PubSubClient.h', boards: 'esp32', make: () => ({ host: '', cb: null, up: false, subs: [] as string[], st: -1 }),
  methods: {
    setServer: m(V, (_, c, [h, p]) => { c.host = h?.toString() ?? ''; c.port = p }), setCallback: m(V, (_, c, [fn]) => { c.cb = fn }), setBufferSize: m(B, () => 1), setKeepAlive: m(V, () => 0),
    connect: m(B, (vm, c, [id]) => { vm.sleep(120000); const ok = vm.hal.net.mqttJoin(c, cstr(id), vm.now); c.up = ok; c.st = ok ? 0 : -2; return ok ? 1 : 0 }),
    connected: m(B, (vm, c) => (c.up && vm.hal.net.status(vm.now) === 3 ? 1 : 0)), state: m(I32, (_, c) => c.st), disconnect: m(V, (_, c) => { c.up = false }),
    subscribe: m(B, (vm, c, [t]) => { if (!c.up) return 0; c.subs.push(cstr(t)); vm.hal.net.mqttSub(c, cstr(t)); return 1 }), unsubscribe: m(B, (_, c, [t]) => { c.subs = c.subs.filter((x: string) => x !== cstr(t)); return 1 }),
    publish: m(B, (vm, c, [t, p, r]) => { vm.charge(400); if (!c.up) return 0; vm.hal.net.mqttPub(cstr(t), typeof p === 'number' ? String(p) : cstr(p), 'device', !!r); return 1 }),
    loop: m(B, (vm, c) => { vm.charge(10); const q = c.inbox?.shift(); if (q && c.cb) { const bytes = [...new TextEncoder().encode(q.payload)]; vm.invoke(c.cb, [q.topic, bytes, bytes.length]) } return c.up ? 1 : 0 }),
  },
}

const jget = (s: any) => (s instanceof JsonRef ? s.get() : s?.json)
const Json_: ClassSpec = {
  header: 'ArduinoJson.h', make: () => ({ json: {} as any, toString() { return JSON.stringify(this.json) } }),
  methods: {
    containsKey: m(B, (_, s, [k]) => { const o = jget(s); return o && cstr(k) in o ? 1 : 0 }), size: m(I32, (_, s) => { const o = jget(s); return o ? (Array.isArray(o) ? o.length : Object.keys(o).length) : 0 }), isNull: m(B, (_, s) => (jget(s) == null ? 1 : 0)),
    as: m(ANYT, (_, s) => jget(s)), to: m(ANYT, (_, s) => { if (s instanceof JsonRef) s.set([]); else s.json = []; return new JsonRef(s, null) }), is: m(ANYT, (_, s) => (jget(s) != null ? 1 : 0)), clear: m(V, (_, s) => { s.json = {} }),
    add: m(B, (_, s, [v]) => { let o = jget(s); if (!Array.isArray(o)) { o = []; if (s instanceof JsonRef) s.set(o); else s.json = o } o.push(v instanceof JsonRef ? v.get() : v); return 1 }),
    createNestedArray: m(ANYT, (_, s, [k]) => { const r = new JsonRef(s, cstr(k)); r.set([]); return r }), createNestedObject: m(ANYT, (_, s, [k]) => { const r = new JsonRef(s, cstr(k)); r.set({}); return r }),
  },
}
const pget = (vm: VM, p: any, k: any, d: any) => { const v = vm.hal.nvs[p.ns + '/' + cstr(k)]; return v === undefined ? d : v }
const pput = (vm: VM, p: any, k: any, v: any) => { vm.hal.nvs[p.ns + '/' + cstr(k)] = v; return 4 }
const Prefs_: ClassSpec = {
  header: 'Preferences.h', boards: 'esp32', make: () => ({ ns: '' }),
  methods: {
    begin: m(B, (_, p, [n]) => { p.ns = cstr(n); return 1 }), end: m(V, () => 0), clear: m(B, (vm, p) => { for (const k of Object.keys(vm.hal.nvs)) if (k.startsWith(p.ns + '/')) delete vm.hal.nvs[k]; return 1 }), remove: m(B, (vm, p, [k]) => { delete vm.hal.nvs[p.ns + '/' + cstr(k)]; return 1 }), isKey: m(B, (vm, p, [k]) => (p.ns + '/' + cstr(k) in vm.hal.nvs ? 1 : 0)),
    ...Object.fromEntries((['Int', 'UInt', 'Long', 'Bool', 'Float'] as const).flatMap(t => { const ty: T = t === 'Bool' ? B : t === 'Float' ? F : I32; return [['get' + t, m(ty, (vm, p, [k, d]) => pget(vm, p, k, d ?? 0))], ['put' + t, m(I32, (vm, p, [k, v]) => pput(vm, p, k, v))]] })),
    getString: m(STR, (vm, p, [k, d]) => pget(vm, p, k, d ?? '')), putString: m(I32, (vm, p, [k, v]) => pput(vm, p, k, cstr(v))),
  },
}
const Esp_: ClassSpec = {
  boards: 'esp32', make: () => ({}),
  methods: { restart: m(V, vm => { vm.hal.reboot('SW_CPU_RESET'); vm.sleep(1) }), getFreeHeap: m(U32, () => 268000 + Math.floor(Math.random() * 900)), getChipModel: m({ k: 'cstr' }, () => 'ESP32-D0WD-V3'), getChipCores: m(I32, () => 2), getCpuFreqMHz: m(I32, vm => vm.hal.cpuMhz), getFlashChipSize: m(U32, () => 4194304), deepSleep: m(V, (vm, _, [us]) => { vm.hal.wakeTimer = us; vm.hal.deepSleep(vm); vm.sleep(1) }) },
}
const DErr: ClassSpec = { make: () => 0, methods: { c_str: m({ k: 'cstr' }, (_, e) => e?.err ?? 'Ok'), f_str: m({ k: 'cstr' }, (_, e) => e?.err ?? 'Ok') } }

const I = (v: number, ty: T = I32) => ({ v, ty })
export function makeLib(board: 'uno' | 'esp32'): Lib {
  const IN = INT(board === 'uno' ? 16 : 32, true)
  const c = (v: number) => I(v, IN)
  const consts: Lib['consts'] = {
    HIGH: c(1), LOW: c(0), INPUT: c(0), OUTPUT: c(1), INPUT_PULLUP: c(2), INPUT_PULLDOWN: c(3), LED_BUILTIN: c(board === 'uno' ? 13 : 2),
    CHANGE: c(1), RISING: c(2), FALLING: c(3), DEC: c(10), HEX: c(16), BIN: c(2), OCT: c(8), PI: I(Math.PI, D), TWO_PI: I(Math.PI * 2, D), HALF_PI: I(Math.PI / 2, D), NAN: I(NaN, F), DEFAULT: c(0), INTERNAL: c(1),
    SSD1306_SWITCHCAPVCC: c(2), SSD1306_WHITE: c(1), SSD1306_BLACK: c(0), SSD1306_INVERSE: c(2), WHITE: c(1), BLACK: c(0),
    NEO_GRB: c(82), NEO_KHZ800: c(0), DHT22: c(22), DHT11: c(11), AM2301: c(21), SDA: c(board === 'uno' ? 18 : 21), SCL: c(board === 'uno' ? 19 : 22),
    ...Object.fromEntries((board === 'uno' ? [14, 15, 16, 17, 18, 19] : [36, 37, 38, 39, 32, 33, 34, 35]).map((p, i) => ['A' + i, c(p)])),
  }
  if (board === 'esp32') Object.assign(consts, {
    WL_CONNECTED: c(3), WL_IDLE_STATUS: c(0), WL_NO_SSID_AVAIL: c(1), WL_CONNECT_FAILED: c(4), WL_DISCONNECTED: c(6), WIFI_STA: c(1), WIFI_AP: c(2), WIFI_AP_STA: c(3), WIFI_OFF: c(0),
    HTTP_GET: c(1), HTTP_POST: c(3), HTTP_ANY: c(0), HTTP_CODE_OK: c(200), portMAX_DELAY: I(4294967295, U32), portTICK_PERIOD_MS: c(1), pdTRUE: c(1), pdFALSE: c(0), pdPASS: c(1),
    ESP_SLEEP_WAKEUP_TIMER: c(4), ESP_SLEEP_WAKEUP_EXT0: c(2), ESP_SLEEP_WAKEUP_UNDEFINED: c(0), ADC_11db: c(3), SERIAL_8N1: c(0),
    ESP_OK: c(0), ESP_FAIL: c(-1), I2S_MODE_STD: c(0), I2S_DATA_BIT_WIDTH_16BIT: c(16), I2S_DATA_BIT_WIDTH_24BIT: c(24), I2S_DATA_BIT_WIDTH_32BIT: c(32), I2S_SLOT_MODE_MONO: c(1), I2S_SLOT_MODE_STEREO: c(2), I2S_STD_SLOT_LEFT: c(1), I2S_STD_SLOT_RIGHT: c(2), I2S_STD_SLOT_BOTH: c(3),
    PIXFORMAT_RGB565: c(0), PIXFORMAT_YUV422: c(1), PIXFORMAT_GRAYSCALE: c(3), PIXFORMAT_JPEG: c(4), CAMERA_GRAB_WHEN_EMPTY: c(0), CAMERA_GRAB_LATEST: c(1), CAMERA_FB_IN_PSRAM: c(0), CAMERA_FB_IN_DRAM: c(1), LEDC_TIMER_0: c(0), LEDC_CHANNEL_0: c(0),
    ...Object.fromEntries(CAM_SIZES.map(([n], i) => ['FRAMESIZE_' + n, c(i)])),
    ...Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['GPIO_NUM_' + i, c(i)])),
  })
  return {
    fns, consts,
    classes: {
      String: String_, HardwareSerial: Serial_, TwoWire: Wire_, Servo: Servo_, Stepper: Stepper_, I2SClass: I2S_, DHT: DHT_, Adafruit_SSD1306: OLED_, Adafruit_NeoPixel: Neo_, IPAddress: IP, WiFiClass: WiFi_, WiFiClient: Client_, WiFiClientSecure: Client_, NetworkClient: Client_,
      WebServer: Web_, HTTPClient: Http_, PubSubClient: Mqtt_, JsonDocument: Json_, DynamicJsonDocument: Json_, StaticJsonDocument: Json_, JsonObject: Json_, JsonArray: Json_, JsonVariant: Json_, DeserializationError: DErr, Preferences: Prefs_, EspClass: Esp_,
    },
    instances: {
      Serial: { cls: 'HardwareSerial', make: () => ({ serial: true }) }, Wire: { cls: 'TwoWire', header: 'Wire.h|Adafruit_SSD1306.h', make: () => ({ addr: 0, buf: [], rx: [] }) },
      WiFi: { cls: 'WiFiClass', header: 'WiFi.h', boards: 'esp32', make: () => ({}) }, ESP: { cls: 'EspClass', boards: 'esp32', make: () => ({}) },
    },
    headers: {
      'Arduino.h': '', 'Wire.h': '', 'SPI.h': '', 'Servo.h': 'uno', 'ESP32Servo.h': 'esp32', 'Stepper.h': '', 'DHT.h': '', 'Adafruit_Sensor.h': '', 'Adafruit_GFX.h': '', 'Adafruit_SSD1306.h': '', 'Adafruit_NeoPixel.h': '', 'ArduinoJson.h': '', 'math.h': '', 'string.h': '', 'stdio.h': '', 'stdlib.h': '', 'stdint.h': '',
      'WiFi.h': 'esp32', 'WiFiClient.h': 'esp32', 'WiFiClientSecure.h': 'esp32', 'WebServer.h': 'esp32', 'HTTPClient.h': 'esp32', 'PubSubClient.h': 'esp32', 'Preferences.h': 'esp32', 'esp_sleep.h': 'esp32', 'ESP_I2S.h': 'esp32', 'esp_camera.h': 'esp32', 'driver/gpio.h': 'esp32', 'esp_wifi.h': 'esp32', 'freertos/FreeRTOS.h': 'esp32', 'freertos/task.h': 'esp32', 'freertos/queue.h': 'esp32', 'freertos/semphr.h': 'esp32',
    },
    prelude: board === 'esp32' ? { 'esp_camera.h': `typedef int esp_err_t; typedef int pixformat_t; typedef int framesize_t; struct camera_config_t { ${CAM_CFG.map(k => 'int ' + k + ';').join(' ')} }; struct camera_fb_t { uint8_t *buf; size_t len; size_t width; size_t height; int format; };` } : undefined,
    defines: board === 'uno' ? { __AVR__: '1', ARDUINO_AVR_UNO: '1', ARDUINO: '10819' } : { ESP32: '1', ARDUINO_ARCH_ESP32: '1', ARDUINO: '10819' },
  }
}
