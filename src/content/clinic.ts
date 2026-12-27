import type { Link } from '../engine/match'
import { esp, L, M, R, uno, V } from './labs'
import type { Case, Ctx } from './types'

const lit = (x: Ctx, r: string, a = 0.0015) => (x.st(r).iAvg ?? 0) > a
const ledParts = [uno, R('r1', 8, 5, 220), L('led1', 12, 6)]
const ON13 = `void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
`
const BTN_FLOAT = `// 按下按键，灯才应该亮
void setup() {
  pinMode(2, INPUT);
  pinMode(9, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {
    digitalWrite(9, HIGH);
  } else {
    digitalWrite(9, LOW);
  }
  delay(5);
}
`
const SLOW_BTN = `// 灯在闪，同时按键应该能切换蜂鸣器
bool beep = false;

void setup() {
  pinMode(8, OUTPUT);
  pinMode(2, INPUT_PULLUP);
}

void loop() {
  digitalWrite(8, HIGH);
  delay(1000);
  digitalWrite(8, LOW);
  delay(1000);

  if (digitalRead(2) == LOW) {
    beep = !beep;
    if (beep) tone(5, 880); else noTone(5);
  }
}
`
const SLOW_FIX = `bool beep = false;
bool led = false;
int last = HIGH;
unsigned long blinkAt = 0, pressAt = 0;

void setup() {
  pinMode(8, OUTPUT);
  pinMode(2, INPUT_PULLUP);
}

void loop() {
  unsigned long now = millis();
  if (now - blinkAt >= 1000) {
    blinkAt = now;
    led = !led;
    digitalWrite(8, led);
  }
  int b = digitalRead(2);
  if (b != last && now - pressAt > 30) {
    pressAt = now;
    last = b;
    if (b == LOW) {
      beep = !beep;
      if (beep) tone(5, 880); else noTone(5);
    }
  }
}
`
const SERIAL_115 = `void setup() {
  Serial.begin(115200);
}

void loop() {
  Serial.println("Hello, I am fine.");
  delay(500);
}
`
const OLED_UNO = `#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(3);
}

void loop() {
  display.clearDisplay();
  display.setCursor(10, 20);
  display.print("HELLO");
  display.display();
  delay(500);
}
`
const FAN_WIFI = `// 联网风扇：连上 WiFi 后打开风扇
#include <WiFi.h>

void setup() {
  Serial.begin(115200);
  pinMode(26, OUTPUT);
  WiFi.begin("Synapse-Lab", "12345678");
  while (WiFi.status() != WL_CONNECTED) delay(100);
  Serial.println("online");
  delay(300);
  digitalWrite(26, HIGH);
  Serial.println("fan on");
}

void loop() {
  delay(1000);
}
`
const ESP_STRAP = `void setup() {
  Serial.begin(115200);
  pinMode(12, INPUT);
  pinMode(25, OUTPUT);
  Serial.println("boot ok");
}

void loop() {
  digitalWrite(25, digitalRead(12) == LOW);   // 按下时 12 号脚变低，灯亮
  delay(10);
}
`
const ADC2 = `// 联网光照计：连上 WiFi 后，每秒读一次亮度
#include <WiFi.h>
const int LIGHT = 26;
int light = 0;

void setup() {
  Serial.begin(115200);
  WiFi.begin("Synapse-Lab", "12345678");
}

void loop() {
  light = analogRead(LIGHT);
  Serial.println(light);
  delay(300);
}
`
const FANSW = `void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  digitalWrite(9, HIGH);
  delay(2000);
  digitalWrite(9, LOW);
  delay(2000);
}
`
const SONAR_ESP = `const int TRIG = 26, ECHO = 27;
float cm = 0;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void loop() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  cm = pulseIn(ECHO, HIGH, 30000) * 0.0343 / 2;
  Serial.println(cm);
  delay(200);
}
`
const PINMISS = `const int LED = 12;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(300);
  digitalWrite(LED, LOW);
  delay(300);
}
`
const OVF = `// 倒计时：灯先亮着，40 秒后自动熄灭
int total = 40 * 1000;      // 40 秒
int startAt = 0;

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  digitalWrite(13, HIGH);
  Serial.println(total);
}

void loop() {
  if (millis() - startAt > (unsigned long)total || total < 0) {
    digitalWrite(13, LOW);  // 应该 40 秒后才熄灭，可它一开机就灭了
  }
}
`
const led13: Link[] = [['uno.13', 'r1.a'], ['led1.k', 'uno.GND']]
const fanLinks: Link[] = [['uno.9', 'rg.a'], ['q1.s', 'uno.GND'], ['motor.n', 'q1.d'], ['motor.p', 'bat.p'], ['d1.k', 'bat.p']]
const fanParts = [uno, M('bat', 'battery', 0, -12, { kind: 'aa4' }), M('motor', 'motor', 16, -12, { skin: 'fan' }), M('q1', 'nmos', 14, 5, {}), R('rg', 9, 4, 220, 5), V('d1', 'diode', 15, 3, 18, 3)]
const espFan = [esp, M('motor', 'motor', 16, -12, { skin: 'fan' }), M('bat', 'battery', 0, -12, { kind: 'aa4' }), M('q1', 'nmos', 14, 5, {}), R('rg', 9, 4, 220, 5), V('d1', 'diode', 15, 3, 18, 3)]

export const CASES: Case[] = [
  {
    id: 'dead-led', title: '怎么都不亮的灯', symptom: '“线都接对了，代码也是复制的，L 灯在闪，可面包板上的 LED 就是不亮。”', nodes: ['led', 'debug'], board: 'uno', code: ON13, hold: 0.3,
    parts: [uno, R('r1', 8, 5, 220), V('led1', 'led', 13, 6, 12, 6, { color: 'red' })], links: [['uno.13', 'r1.a'], ['led1.a', 'uno.GND']],
    fixed: x => lit(x, 'led1'), clues: ['板载的 L 灯也接在 13 号引脚上，它在闪，说明代码和引脚都没问题。', '打开“透视”，看看电压走到哪儿停住了。', '仔细看 LED 上的 ＋ 和 － 标记。'],
    answer: 'LED 接反了。点选它，按“翻转”。', lesson: '先用已知正常的东西缩小范围：L 灯在闪，就排除了代码、USB、引脚，问题只剩在面包板上。', fix: { links: led13, parts: ledParts },
  },
  {
    id: 'one-hole', title: '差一格', symptom: '“我对着图一根一根插的，绝对没错！”', nodes: ['breadboard', 'debug'], board: 'uno', code: ON13, hold: 0.3,
    parts: [uno, R('r1', 8, 5, 220), L('led1', 13, 6)], links: [['uno.13', 'r1.a'], ['led1.k', 'uno.GND']],
    fixed: x => lit(x, 'led1'), clues: ['把鼠标停在孔上，会高亮和它相通的五个孔。', '电阻的右脚在第几列？LED 的长脚又在第几列？'],
    answer: '电阻右脚在第 12 列，LED 长脚在第 13 列，中间断开了。把 LED 往左挪一列，或者补一根短线。', lesson: '面包板错一格是最常见的故障。养成习惯：接完用万用表的通断档，沿着回路一段一段“嘀”过去。', fix: { links: led13, parts: ledParts },
  },
  {
    id: 'ghost-button', title: '闹鬼的按键', symptom: '“没人碰它，灯自己乱闪。手一靠近闪得更厉害。”', nodes: ['button', 'digital-in'], board: 'uno', code: BTN_FLOAT, hold: 1.2,
    parts: [uno, M('btn', 'button', 6, 7, { bounce: true }), R('r1', 14, 5, 220), L('led1', 18, 6, 'yellow')], links: [['uno.2', 'btn.a'], ['btn.b', 'uno.GND'], ['uno.9', 'r1.a'], ['led1.k', 'uno.GND']],
    fixed: x => { const f = (x.st('led1').flips ?? []) as number[]; return x.sim.time > 1.2 && !x.st('btn').pressed && !lit(x, 'led1') && f.filter(t => t > x.sim.time - 1.1).length === 0 && x.sim.digitalRead(2) === 1 }, clues: ['按键没按下时，2 号引脚连着什么？', '什么都没连，就叫“悬空”。它会像天线一样接收周围的电磁噪声。', '看看 pinMode 的第二个参数。'],
    answer: '把 pinMode(2, INPUT) 改成 INPUT_PULLUP，让引脚平时有个稳定的高电平。', lesson: '任何输入引脚都不能悬空。要么用内部上拉，要么外接一个 10 kΩ 电阻。', fix: { code: BTN_FLOAT.replace('INPUT);\n  pinMode(9', 'INPUT_PULLUP);\n  pinMode(9') },
  },
  {
    id: 'garbled', title: '串口里的外星文', symptom: '“程序上传成功了，可串口监视器全是问号和方块。”', nodes: ['serial'], board: 'uno', code: SERIAL_115, monitor: 9600, tab: 'serial', hold: 0.6,
    parts: [uno], links: [], fixed: x => x.sim.time > 0.8 && (x.sim.monitorBaud === 0 || x.sim.monitorBaud === x.sim.serialBaud) && x.serial.slice(-40).includes('I am fine'), clues: ['两边说话的语速不一样，听起来就是乱码。', '代码里的 Serial.begin 是多少？串口面板右下角又是多少？'],
    answer: '把串口面板右下角的波特率改成 115200，和代码保持一致。', lesson: '乱码 = 波特率不一致。没有任何字 = 没有 begin、选错了端口，或者程序没跑到那里。', fix: { monitor: 115200 },
  },
  {
    id: 'wrong-pin', title: '代码说东，接线说西', symptom: '“灯不亮。但是我把灯直接接到 5V 上，它是好的。”', nodes: ['gpio', 'debug'], board: 'uno', code: PINMISS, hold: 0.3,
    parts: ledParts, links: led13, fixed: x => lit(x, 'led1'), clues: ['LED 没坏，那就看看是谁在给它供电。', '线插在几号引脚？代码控制的又是几号？'],
    answer: '线插在 13，代码写的是 12。改线或者改代码，都可以。', lesson: '把引脚号写成开头的常量，例如 const int LED = 13;，并且在图纸上标出来。改一处就够了。', fix: { code: PINMISS.replace('LED = 12', 'LED = 13') },
  },
  {
    id: 'blank-oled', title: '漆黑的屏幕', symptom: '“屏幕背面有点温热，说明通了电，但一个像素都不亮。”', nodes: ['i2c', 'oled'], board: 'uno', code: OLED_UNO, hold: 0.3,
    parts: [uno, M('oled', 'oled', 10, -14, { addr: 0x3c })], links: [['uno.5V', 'oled.vcc'], ['uno.GND', 'oled.gnd'], ['uno.A5', 'oled.sda'], ['uno.A4', 'oled.scl']],
    fixed: x => (x.st('oled').fb ?? []).reduce?.((a: number, b: number) => a + b, 0) > 60, clues: ['供电正常，那就查两根信号线。', '在 UNO 上，SDA 对应 A4，SCL 对应 A5。'],
    answer: 'SDA 和 SCL 接反了，对调即可。', lesson: 'I²C 设备没反应时的顺序：供电 → 两根线有没有接反 → 地址对不对（跑一遍 I²C 扫描器）→ 有没有共地。', fix: { links: [['uno.5V', 'oled.vcc'], ['uno.GND', 'oled.gnd'], ['uno.A4', 'oled.sda'], ['uno.A5', 'oled.scl']] },
  },
  {
    id: 'deaf-button', title: '爱答不理的按键', symptom: '“按键要按很久才有反应，有时候按了也白按。”', nodes: ['millis', 'digital-in'], board: 'uno', code: SLOW_BTN, hold: 0, auto: [['wait', 300], ['press', 'btn', 150], ['wait', 400]],
    parts: [uno, M('btn', 'button', 6, 7, { bounce: true }), R('r1', 14, 5, 220), L('led1', 18, 6, 'green'), M('bz', 'buzzer', 22, 12, {})], links: [['uno.2', 'btn.a'], ['btn.b', 'uno.GND'], ['uno.8', 'r1.a'], ['led1.k', 'uno.GND'], ['uno.5', 'bz.p'], ['bz.n', 'uno.GND']],
    fixed: x => { const p = !!x.st('btn').pressed, h = x.sim.buzzHz(x.id('bz')) > 0; if (p && !x.mem.p) { x.mem.at = x.sim.time; x.mem.h0 = x.mem.h ?? false } x.mem.p = p; const was = x.mem.h; x.mem.h = h; if (h !== was && x.mem.at && x.sim.time - x.mem.at < 0.35 && x.sim.time > 0.2) x.mem.n = (x.mem.n ?? 0) + 1; return (x.mem.n ?? 0) >= 1 && !/delay\(1000\)/.test(x.code) }, clues: ['数一数：每圈 loop 要花多久？', '在 delay 的 2 秒里，芯片有没有在看按键？', '回忆“同时做两件事”那个实验。'],
    answer: '用 millis() 取代 delay()，让 loop 每秒跑上万圈，每圈都看一眼按键。改好后按一下按键，蜂鸣器会立刻响应。', lesson: '界面卡顿、按键失灵，九成是 delay 造成的。loop 应该永远不被堵住。', fix: { code: SLOW_FIX },
  },
  {
    id: 'no-common', title: '两个电源，互不相识', symptom: '“电池有电，UNO 也在跑，量 9 号引脚确实在变，可风扇一动不动。”', nodes: ['transistor', 'power'], board: 'uno', code: FANSW, hold: 0.2,
    parts: fanParts, links: [...fanLinks.filter(l => l[1] !== 'uno.GND'), ['q1.s', 'bat.n']], fixed: x => Math.abs(x.st('motor').w ?? 0) > 120, clues: ['MOS 管看的是 G 和 S 之间的电压差。', 'G 的电压来自 UNO，S 接在电池负极。这两个“零点”是同一个吗？'],
    answer: '电池负极没有和 UNO 的 GND 相连。补一根线，让它们共地。', lesson: '电压永远是两点之间的差。只要有两个电源，第一件事就是把它们的 GND 连起来。', fix: { links: [...fanLinks, ['bat.n', 'uno.GND']] },
  },
  {
    id: 'reboot-loop', title: '风扇一转就重启', symptom: '“单独测都是好的。一连上 WiFi 打开风扇，ESP32 就无限重启，串口里有一句 Brownout detector was triggered。”', nodes: ['power', 'esp32', 'transistor'], board: 'esp32', code: FAN_WIFI, tab: 'serial', hold: 1.5,
    parts: espFan, links: [['esp.26', 'rg.a'], ['q1.s', 'esp.GND'], ['motor.n', 'q1.d'], ['motor.p', 'esp.3V3'], ['d1.k', 'esp.3V3']], fixed: x => Math.abs(x.st('motor').w ?? 0) > 100 && !x.sim.alerts.has('brownout'), clues: ['Brownout 的意思是电压被拉得太低。', '马达启动的一瞬间要多大电流？是谁在给它供电？', '台面上有一个还没用上的电池盒。'],
    answer: '马达的正极接在 ESP32 的 3V3 上。改接到电池正极，并把电池负极和 ESP32 共地。二极管的银环也跟着接到电池正极。', lesson: '板子上的 3.3V 只够养活芯片和几个小传感器。会动的、会发热的、大片发光的，都要独立供电。', fix: { links: [['esp.26', 'rg.a'], ['q1.s', 'esp.GND'], ['motor.n', 'q1.d'], ['motor.p', 'bat.p'], ['d1.k', 'bat.p'], ['bat.n', 'esp.GND']] },
  },
  {
    id: 'wont-boot', title: '接上按键就开不了机', symptom: '“拔掉那根线能正常上传运行，插回去就一直报 flash read err。”', nodes: ['esp32'], board: 'esp32', code: ESP_STRAP, tab: 'serial', hold: 0.5,
    parts: [esp, M('btn', 'button', 6, 7, { bounce: true }), R('rp', 8, 5, 10000, 4), R('r1', 16, 5, 220), L('led1', 20, 6, 'green')], links: [['esp.12', 'btn.b'], ['btn.a', 'esp.GND'], ['esp.3V3', 'rp.b'], ['esp.25', 'r1.a'], ['led1.k', 'esp.GND']],
    fixed: x => x.sim.time > 0.8 && x.serial.includes('boot ok') && !x.sim.alerts.has('strap12') && [...x.sim.pins.values()].some(p => p.net && p.net === x.sim.nets.net(x.id('btn') + '.b1') && x.sim.digitalRead(p.num) === 1 && p.num !== 12), clues: ['有几个引脚在开机瞬间会被芯片拿来读取“启动方式”。', '10 kΩ 上拉电阻让 GPIO12 在开机时是高电平。', '把鼠标停在 12 号引脚上看看提示。'],
    answer: 'GPIO12 开机时不能是高电平。把线换到 27 之类的安全引脚，代码里的 12 也一起改。', lesson: '经典 ESP32 的启动配置引脚：0、2、5、12、15。能不用就不用。', fix: { links: [['esp.27', 'btn.b'], ['btn.a', 'esp.GND'], ['esp.3V3', 'rp.b'], ['esp.25', 'r1.a'], ['led1.k', 'esp.GND']], code: ESP_STRAP.replace(/\b12\b/g, '27') },
  },
  {
    id: 'adc-zero', title: '一联网就变成 0', symptom: '“光照计单独跑一切正常，加上 WiFi 以后读数永远是 0。”', nodes: ['adc', 'esp32', 'wifi'], board: 'esp32', code: ADC2, tab: 'serial', hold: 1,
    parts: [esp, V('ldr', 'ldr', 10, 5, 12, 5, { light: 60 }), R('r1', 12, 6, 10000, 4)], links: [['esp.3V3', 'ldr.a'], ['r1.b', 'esp.GND'], ['esp.26', 'ldr.b']],
    fixed: x => x.sim.net.up(x.sim.time * 1e6) && +(x.sim.watch().find(v => v.name === 'light')?.value ?? 0) > 200 && !x.sim.alerts.has('adc2' + 26), clues: ['ESP32 有两组模数转换器：ADC1 和 ADC2。', 'WiFi 工作时会霸占其中一组。', 'GPIO 26 属于 ADC2。'],
    answer: '把线和代码一起换到 ADC1 的引脚，例如 GPIO 34 或 32。', lesson: '用 WiFi 的项目，模拟传感器只接 32、33、34、35、36、39。', fix: { links: [['esp.3V3', 'ldr.a'], ['r1.b', 'esp.GND'], ['esp.34', 'ldr.b']], code: ADC2.replace('LIGHT = 26', 'LIGHT = 34') },
  },
  {
    id: 'five-volt', title: '慢性中毒的引脚', symptom: '“HC-SR04 接在 ESP32 上用了两周，一直好好的，今天那个引脚突然没反应了。”', nodes: ['level', 'divider', 'ultrasonic'], board: 'esp32', code: SONAR_ESP, tab: 'serial', hold: 1,
    parts: [esp, M('sr', 'ultrasonic', 2, -11, { cm: 40 }), R('r1', 8, 5, 1000, 4), R('r2', 12, 6, 2200, 4)], links: [['esp.VIN', 'sr.vcc'], ['esp.GND', 'sr.gnd'], ['esp.26', 'sr.trig'], ['esp.27', 'sr.echo']],
    fixed: x => { const c = +(x.sim.watch().find(v => v.name === 'cm')?.value ?? 0); return x.sim.time > 0.6 && c > 5 && ![...x.sim.alerts.keys()].some(k => k.startsWith('overvolt')) }, clues: ['ECHO 引脚输出的高电平是几伏？ESP32 能承受几伏？', '两个电阻串起来，中间那一点的电压会按比例变小。', '1 kΩ 和 2.2 kΩ：5V × 2.2 ÷ 3.2 ≈ 3.4V。'],
    answer: 'ECHO → 1 kΩ → GPIO 27，再从 GPIO 27 → 2.2 kΩ → GND。', lesson: '能工作不等于没问题。5V 模块接 3.3V 芯片时，先查“输出”引脚的电压，再决定要不要分压。', fix: { links: [['esp.VIN', 'sr.vcc'], ['esp.GND', 'sr.gnd'], ['esp.26', 'sr.trig'], ['sr.echo', 'r1.a'], ['esp.27', 'r1.b'], ['r2.b', 'esp.GND']] },
  },
  {
    id: 'overflow', title: '一开机就结束的倒计时', symptom: '“我写的是 40 秒，10 秒、30 秒都正常，40 秒就直接结束了。”', nodes: ['millis', 'mcu'], board: 'uno', code: OVF, tab: 'serial', hold: 1.5,
    parts: ledParts, links: led13, fixed: x => x.sim.time > 1.5 && lit(x, 'led1') && !x.sim.alerts.has('hovf2'), clues: ['看串口打印出来的 total 是多少。是 40000 吗？', 'UNO 上的 int 最大只能装 32767。'],
    answer: '把 total 和 startAt 的类型改成 unsigned long，并写成 40UL * 1000。', lesson: '跟时间有关的数字一律用 unsigned long。ESP32 的 int 有 32 位，所以同样的代码在它上面没事，这种错特别隐蔽。', fix: { code: OVF.replace('int total = 40 * 1000;', 'unsigned long total = 40UL * 1000;').replace('int startAt', 'unsigned long startAt').replace(' || total < 0', '') },
  },
]
export const CASE_BY_ID = new Map(CASES.map(c => [c.id, c]))

/* ————— 真板子出问题时的速查 ————— */
export type Aid = { id: string; q: string; board: string; steps: { do: string; why: string }[] }
export const AID: Aid[] = [
  { id: 'no-port', q: '电脑上找不到板子的端口', board: '两种板子都适用', steps: [
    { do: '换一根 USB 线，最好是能传照片的那种', why: '很多线只有供电的两根芯，板子灯会亮，但电脑看不见它。这是第一大原因。' },
    { do: '直接插电脑，不要经过扩展坞或显示器', why: '有些扩展坞供电不足，或者不转发串口设备。' },
    { do: '看清板子 USB 口旁边那颗小芯片：CH340 还是 CP2102，装对应的驱动', why: '新版 macOS 和 Windows 11 多数自带，老系统需要自己装。' },
    { do: '拔掉板子上接的所有东西，只留 USB', why: '如果拔光以后出现了端口，说明外接电路短路了。' } ] },
  { id: 'connecting', q: 'ESP32 上传时一直 Connecting…，最后超时', board: 'ESP32', steps: [
    { do: '出现 Connecting 时按住 BOOT 键，看到开始写入再松开', why: '有些板子的自动下载电路不灵，需要手动进入下载模式。' },
    { do: '拔掉接在 GPIO 0、2、5、12、15 上的线再试', why: '它们在开机瞬间决定启动方式，被外部电路拉住就进不了下载模式。' },
    { do: '关掉所有串口监视器和其他占用端口的软件', why: '同一个端口同一时间只能被一个程序使用。' },
    { do: '把上传速度降到 115200', why: '线太长或质量差时，高速传输会出错。' } ] },
  { id: 'brownout', q: '反复重启，提示 Brownout detector', board: 'ESP32', steps: [
    { do: '把马达、舵机、灯带的电源从板子上拿下来，用独立电源供电', why: '它们启动的瞬间会把电压拉垮。别忘了共地。' },
    { do: '换一根短而粗的 USB 线，换一个能输出 2A 的充电头', why: '细长的线本身就有压降，WiFi 发射时会要几百毫安。' },
    { do: '在 3V3 和 GND 之间并一个 100 µF 以上的电容', why: '给瞬间的大电流准备一点存货。' } ] },
  { id: 'guru', q: '串口出现 Guru Meditation Error', board: 'ESP32', steps: [
    { do: '看括号里的词：LoadProhibited 或 StoreProhibited', why: '通常是用了空指针，或者数组越界。检查刚改过的那几行。' },
    { do: '安装“ESP Exception Decoder”，把 Backtrace 那行贴进去', why: '它会直接告诉你崩在哪个文件的第几行。' },
    { do: 'Stack overflow 说明任务的栈太小，把 xTaskCreate 的栈大小翻倍', why: '在任务里打印、用 String、解析 JSON 都很吃栈。' } ] },
  { id: 'wifi', q: 'WiFi 连不上', board: 'ESP32', steps: [
    { do: '确认路由器开着 2.4 GHz，并且名字和 5 GHz 的不一样', why: '经典 ESP32、C3、S3、C6 都看不见 5 GHz，目前只有 ESP32-C5 支持双频。' },
    { do: '名字和密码逐字核对，注意大小写和空格', why: '先用 WiFi.scanNetworks() 扫一遍，看列表里有没有它。' },
    { do: '把路由器的加密方式改成 WPA2，或 WPA2/WPA3 混合', why: '老版本的库对纯 WPA3 支持不好。' },
    { do: '学校和公司的网络要用户名登录，换成手机热点测试', why: '那种网络需要专门的企业认证代码。' } ] },
  { id: 'i2c', q: 'I²C 设备（屏幕、传感器）没反应', board: '两种板子都适用', steps: [
    { do: '跑一遍“I²C 扫描器”程序', why: '能扫到地址，说明接线没问题，去改代码里的地址；扫不到，就回头查线。' },
    { do: '对调 SDA 和 SCL', why: '不同厂家的模块，引脚顺序不一样，别看位置，看丝印。' },
    { do: '检查排针有没有焊', why: '没焊、只是插着的排针接触不良。这是新手最容易忽略的。' },
    { do: '线缩短到 20 厘米以内，或者外加 4.7 kΩ 上拉电阻', why: 'I²C 不适合长距离，线长了波形会变形。' } ] },
  { id: 'nan', q: 'DHT 温湿度读出来是 nan', board: '两种板子都适用', steps: [
    { do: '确认代码里写的型号：蓝色外壳是 DHT11，白色是 DHT22', why: '两种的数据格式不同，写错型号就会读出 nan 或离谱的数字。' },
    { do: '三脚模块看丝印，四脚裸件要在数据脚和电源间接一个 10 kΩ 电阻', why: '数据线需要上拉，模块上一般已经带了。' },
    { do: '两次读取之间至少隔 2 秒', why: '它本身就这么慢。' } ] },
  { id: 'servo', q: '舵机抖动、乱转，或者一动板子就重启', board: '两种板子都适用', steps: [
    { do: '给舵机单独供 5V，并与板子共地', why: '启动电流有几百毫安，会把板子的电压拉低。' },
    { do: '电源两端并一个 470 µF 电容', why: '吸收瞬间的电流尖峰。' },
    { do: 'ESP32 上改用 ESP32Servo 库', why: '官方 Servo 库是给 AVR 芯片写的。' } ] },
  { id: 'stepper', q: '步进电机只抖不转，或者转着转着就不准了', board: '两种板子都适用', steps: [
    { do: '看驱动板上的四颗小灯是不是轮流亮', why: '灯不亮，查供电和共地。灯乱跳，查 IN1 到 IN4 的顺序。' },
    { do: '用 Stepper 库时，引脚写成 IN1、IN3、IN2、IN4 的顺序', why: '这个库按另一种顺序数线圈。照着 1、2、3、4 写，对面两组会同时通电，互相抵消。' },
    { do: '把速度降下来：setSpeed 不超过 15，或者每一步至少留 2 毫秒', why: '线圈换得太快，磁铁还没转到位，步子就丢了。' },
    { do: '开机先回零，转很多圈就隔一阵回一次', why: '它不知道自己有没有被挡住，也不知道自己丢了步。' } ] },
  { id: 'camera', q: '摄像头报 0x105，或者拍出来是花的', board: 'ESP32', steps: [
    { do: '断电，掀起卡扣，把排线平着推到底，再扣回去', why: '0x105 的意思是找不到摄像头，多半是排线歪了或者没插到底。' },
    { do: '核对代码里的引脚表，是不是你这块板子的', why: 'ESP32-CAM、WROVER CAM、S3-CAM 的接法都不同。有一根数据线写错，照片就会花。' },
    { do: '确认板子有 PSRAM，并且在 IDE 里打开了', why: '一张大照片比芯片自己的内存还大，放不下就打不开。' },
    { do: '换一根短而粗的 USB 线，直接插到能给 2A 的充电头上', why: '拍照和 WiFi 同时工作时很吃电，电压一掉，画面就有横纹，或者反复重启。' } ] },
  { id: 'mic', q: '数字麦克风读出来全是 0', board: 'ESP32', steps: [
    { do: '把 L/R 接到 GND', why: '它靠这只脚决定在左声道还是右声道说话。悬空时，代码可能正好在听另一边。' },
    { do: '核对 SCK、WS、SD 三根线和 setPins 的顺序', why: '顺序是 SCK、WS、喇叭、SD。没有喇叭，第三个要填 -1。' },
    { do: '确认位宽写的是 32 位', why: 'INMP441 每个声道要走满 32 个时钟，有效的声音在最高的 24 位。' },
    { do: '量一量 VDD，应该是 3.3V', why: '它最多只能承受 3.63V，曾经接过 5V 的话，可能已经坏了。' } ] },
  { id: 'hot', q: '芯片或元件发烫、有焦味', board: '两种板子都适用', steps: [
    { do: '立刻拔掉电源，不要先去找原因', why: '多烧一秒就多一分损坏。锂电池鼓包或冒烟，要离开并放到不可燃的地方。' },
    { do: '断电后用万用表通断档，量电源正极和 GND', why: '如果嘀嘀响，就是短路。拔掉一半的线再量，用二分法找到那一根。' },
    { do: '检查有没有把电源接反', why: '稳压芯片接反几乎必坏，换一块板子比修更划算。' } ] },
]
