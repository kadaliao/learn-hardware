export type Region = { id: string; name: string; color: string; ink: string }
/** 每个脑区一种导线颜色 */
export const REGIONS: Region[] = [
  { id: 'elec', name: '电的直觉', color: '#f5b700', ink: '#8a6200' },
  { id: 'part', name: '元件', color: '#f0742b', ink: '#a8430c' },
  { id: 'mcu', name: '单片机与 Arduino', color: '#0a9aa3', ink: '#07666c' },
  { id: 'io', name: '感知与动作', color: '#2e9e5b', ink: '#1d6b3c' },
  { id: 'net', name: 'ESP32 与联网', color: '#e23d36', ink: '#a8241f' },
  { id: 'make', name: '做成作品', color: '#7a4bd0', ink: '#5a30a8' },
]
export type Node = { id: string; name: string; region: string; x: number; y: number; hook: string; video?: string; labs: string[]; cases?: string[] }
/** 坐标以大脑图为准，0–100 */
const N = (id: string, name: string, region: string, x: number, y: number, hook: string, labs: string[] = [], extra: Partial<Node> = {}): Node => ({ id, name, region, x, y, hook, labs, ...extra })
export const NODES: Node[] = [
  N('voltage', '电压与电流', 'elec', 36.5, 89, '电为什么会流动？', ['first-light', 'ohm-lab'], { video: 'current' }),
  N('loop', '回路与短路', 'elec', 47.5, 93, '少了一根线，为什么全都不亮？', ['first-light'], { video: 'current' }),
  N('ohm', '欧姆定律', 'elec', 32.5, 77.5, '一个公式，算清所有电路。', ['ohm-lab', 'rc'], { video: 'ohm' }),
  N('breadboard', '面包板', 'elec', 47.5, 80.5, '满是小孔的塑料板里藏着什么？', ['first-light'], { video: 'breadboard', cases: ['one-hole'] }),
  N('multimeter', '万用表', 'elec', 59.5, 90, '看不见的电，用它来看。', ['ohm-lab'], { video: 'meter' }),

  N('led', 'LED 与限流', 'part', 30.5, 66, '为什么灯前面总要放一个电阻？', ['first-light', 'blink', 'breathe'], { video: 'ohm', cases: ['dead-led'] }),
  N('button', '按键与上拉', 'part', 41, 68.5, '没人按它，它却自己乱动。', ['button'], { video: 'pullup', cases: ['ghost-button'] }),
  N('divider', '分压与电位器', 'part', 21, 59, '两个电阻就能变出任意电压。', ['knob'], { video: 'divider', cases: ['five-volt'] }),
  N('capacitor', '电容', 'part', 52, 68, '电路里的小水桶。', ['rc'], { video: 'capacitor' }),
  N('transistor', 'MOS 管与三极管', 'part', 63, 73, '用手指推动一头大象。', ['fan', 'plant'], { video: 'mosfet', cases: ['no-common', 'reboot-loop'] }),

  N('mcu', '单片机是什么', 'mcu', 20, 43.5, '一粒会执行命令的沙子。', ['blink'], { video: 'mcu', cases: ['overflow'] }),
  N('gpio', '数字输出', 'mcu', 32, 50.5, '一行代码怎样变成 5 伏电压？', ['blink', 'esp-hello'], { video: 'mcu', cases: ['wrong-pin'] }),
  N('digital-in', '读取按键', 'mcu', 43.5, 54, '按一下，为什么算成了三下？', ['button', 'reflex'], { video: 'pullup', cases: ['ghost-button', 'deaf-button'] }),
  N('serial', '串口', 'mcu', 12.5, 52, '让板子开口说话，是排错的第一招。', ['knob', 'radar'], { video: 'serial', cases: ['garbled'] }),
  N('adc', '模拟输入', 'mcu', 23, 30.5, '把连续的世界切成 1024 份。', ['knob', 'breathe', 'plant', 'clap'], { video: 'adc', cases: ['adc-zero'] }),
  N('pwm', 'PWM', 'mcu', 34.5, 34, '只会开和关，怎么调出半亮？', ['breathe', 'servo', 'fan'], { video: 'pwm' }),
  N('millis', '不堵塞的时间', 'mcu', 45.5, 40, '同时做两件事的秘密。', ['two-things', 'traffic'], { video: 'millis', cases: ['deaf-button', 'overflow'] }),
  N('interrupt', '中断', 'mcu', 54.5, 52.5, '有急事，请直接打断我。', ['reflex'], { video: 'interrupt' }),
  N('state', '状态机', 'mcu', 33.5, 19.5, '让复杂的逻辑不再打结。', ['traffic', 'plant'], { video: 'state' }),

  N('dht', '温湿度', 'io', 57.5, 32, '最适合新手的第一个传感器。', ['station', 'mqtt'], { video: 'dht' }),
  N('ultrasonic', '超声波测距', 'io', 69, 36, '像蝙蝠一样看世界。', ['radar'], { video: 'ultrasonic', cases: ['five-volt'] }),
  N('buzzer', '蜂鸣器', 'io', 66.5, 50, '频率就是音高。', ['radar'], { video: 'buzzer' }),
  N('servo', '舵机', 'io', 72.5, 81.5, '机器人的关节。', ['servo', 'stepper'], { video: 'servo' }),
  N('i2c', 'I²C 总线', 'io', 78.5, 45.5, '两根线，挂上一百个设备。', ['station', 'cloud'], { video: 'i2c', cases: ['blank-oled'] }),
  N('oled', 'OLED 屏幕', 'io', 87, 53, '让作品有一张脸。', ['station', 'cloud', 'ai-pal'], { video: 'i2c', cases: ['blank-oled'] }),
  N('neopixel', 'WS2812 彩灯', 'io', 82, 77.5, '一根线控制一整条灯。', ['rainbow', 'ai-pal'], { video: 'neopixel' }),

  N('esp32', '认识 ESP32', 'net', 46, 17, '十几块钱，自带 WiFi 和蓝牙。', ['esp-hello', 'wifi', 'tasks', 'eye'], { video: 'esp32', cases: ['wont-boot', 'adc-zero'] }),
  N('level', '3.3V 与 5V', 'net', 46.5, 28.5, '两种电压见面，谁会受伤？', ['esp-hello'], { video: 'level', cases: ['five-volt'] }),
  N('wifi', '连上 WiFi', 'net', 58.5, 13, '从面包板走向互联网。', ['wifi', 'web-lamp'], { video: 'wifi', cases: ['adc-zero'] }),
  N('webserver', '网页遥控', 'net', 69, 21.5, '用手机点亮桌上的灯。', ['web-lamp', 'eye'], { video: 'message' }),
  N('http', '请求与 JSON', 'net', 72, 9.5, '向全世界的服务器要数据。', ['cloud', 'ai-pal'], { video: 'message' }),
  N('mqtt', 'MQTT 与智能家居', 'net', 80.5, 27, '设备之间的公告栏。', ['mqtt'], { video: 'message' }),
  N('rtos', '多任务', 'net', 58, 22.8, '两个核心，同时开工。', ['tasks'], { video: 'rtos' }),
  N('sleep', '深度睡眠', 'net', 90, 37.5, '一节电池用一年。', ['sleep'], { video: 'sleep' }),
  N('ble', '蓝牙与 ESP-NOW', 'net', 84, 15.8, '不用路由器，也能彼此说话。', [], { video: 'ble' }),

  N('power', '供电', 'make', 73.8, 61, '八成的怪毛病，病根都在电源。', ['fan', 'servo', 'plant', 'sleep'], { video: 'power', cases: ['reboot-loop', 'no-common'] }),
  N('debug', '排错方法', 'make', 13, 35, '高手不是不出错，是找得快。', [], { video: 'debug', cases: ['dead-led', 'one-hole', 'wrong-pin'] }),
  N('toolchain', '工具链与 OTA', 'make', 22.5, 19.8, 'Arduino IDE 之后，用什么？', [], { video: 'toolchain' }),
  N('project', '完整的作品', 'make', 14, 24.5, '感知、判断、执行，合成一个闭环。', ['plant', 'ai-pal'], { video: 'project' }),
  N('pcb', '画一块自己的板子', 'make', 57, 42.5, '从一团乱线，到一块漂亮的 PCB。', [], { video: 'pcb' }),
  N('aiot', '让大模型长出手脚', 'make', 35.5, 8.8, '它负责想，硬件负责做。', ['clap', 'eye', 'ai-pal'], { video: 'aiot' }),
]
export const NODE = new Map(NODES.map(n => [n.id, n]))
export const REGION = new Map(REGIONS.map(r => [r.id, r]))
export const colorOf = (id: string) => REGION.get(NODE.get(id)!.region)!.color

/** 先天就有的联系：教学上的先后与因果 */
export const BASE_EDGES: [string, string][] = [
  ['voltage', 'loop'], ['voltage', 'ohm'], ['loop', 'breadboard'], ['breadboard', 'multimeter'], ['ohm', 'led'], ['ohm', 'multimeter'], ['ohm', 'divider'], ['led', 'button'], ['ohm', 'capacitor'], ['breadboard', 'button'], ['led', 'gpio'], ['mcu', 'gpio'], ['mcu', 'serial'], ['gpio', 'digital-in'], ['button', 'digital-in'],
  ['divider', 'adc'], ['adc', 'pwm'], ['gpio', 'pwm'], ['pwm', 'millis'], ['digital-in', 'millis'], ['millis', 'interrupt'], ['digital-in', 'interrupt'], ['millis', 'state'], ['pwm', 'transistor'], ['transistor', 'power'], ['capacitor', 'power'], ['transistor', 'servo'], ['pwm', 'servo'], ['serial', 'debug'], ['multimeter', 'debug'],
  ['adc', 'dht'], ['interrupt', 'ultrasonic'], ['ultrasonic', 'buzzer'], ['pwm', 'buzzer'], ['dht', 'i2c'], ['i2c', 'oled'], ['power', 'neopixel'], ['servo', 'neopixel'], ['mcu', 'esp32'], ['esp32', 'level'], ['divider', 'level'], ['esp32', 'wifi'], ['wifi', 'webserver'], ['webserver', 'http'], ['http', 'mqtt'], ['wifi', 'ble'], ['esp32', 'rtos'], ['millis', 'rtos'],
  ['mqtt', 'sleep'], ['power', 'sleep'], ['ble', 'mqtt'], ['state', 'project'], ['mqtt', 'project'], ['debug', 'project'], ['project', 'aiot'], ['http', 'aiot'], ['toolchain', 'project'], ['mcu', 'toolchain'], ['power', 'pcb'], ['level', 'pcb'], ['oled', 'aiot'],
]
export const edgeKey = (a: string, b: string) => (a < b ? a + '|' + b : b + '|' + a)

/** 推荐学习顺序 */
export const PATH = ['voltage', 'loop', 'breadboard', 'ohm', 'led', 'multimeter', 'mcu', 'gpio', 'button', 'digital-in', 'serial', 'divider', 'adc', 'pwm', 'millis', 'state', 'debug', 'capacitor', 'interrupt', 'transistor', 'power', 'ultrasonic', 'buzzer', 'servo', 'dht', 'i2c', 'oled', 'neopixel', 'esp32', 'level', 'wifi', 'webserver', 'http', 'mqtt', 'ble', 'rtos', 'sleep', 'toolchain', 'project', 'pcb', 'aiot']
