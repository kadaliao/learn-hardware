import { NODE, REGIONS } from '../brain/graph'

export type VideoMeta = { id: string; title: string; line: string; nodes: string[]; next: string; nextName: string; region: string; color: string }
/** nodes 的第一个是主角，决定影片放在哪个脑区；next 是片尾去的地方 */
const V = (id: string, title: string, line: string, nodes: string[], next: string, nextName: string): VideoMeta => {
  const region = NODE.get(nodes[0])!.region
  return { id, title, line, nodes, next, nextName, region, color: REGIONS.find(r => r.id === region)!.color }
}
export const VIDEOS: VideoMeta[] = [
  V('current', '电为什么会流动', '一圈看不见的传送带，和一根让它断掉的线。', ['voltage', 'loop'], 'lab-first-light', '去点亮第一颗灯'),
  V('breadboard', '面包板的底下', '翻到背面，看清那些金属夹片。', ['breadboard', 'loop'], 'lab-first-light', '去插一次面包板'),
  V('ohm', '给电流装一个阀门', '拧动电压和电阻，看 LED 从昏暗到烧毁。', ['ohm', 'led'], 'lab-ohm-lab', '去验证欧姆定律'),
  V('meter', '把看不见的电量出来', '顺藤摸瓜，找到电压消失的地方。', ['multimeter', 'debug'], 'lab-ohm-lab', '去拿起万用表'),
  V('pullup', '没人按，它自己乱动', '悬空、上拉和抖动，按键的三堂课。', ['button', 'digital-in'], 'lab-button', '去接一个按键'),
  V('divider', '两个电阻，变出任意电压', '一道瀑布，和它中间的那层台阶。', ['divider', 'adc'], 'lab-knob', '去拧一个旋钮'),
  V('capacitor', '电路里的小水桶', '亲手灌满一只电容，再看它慢慢放空。', ['capacitor'], 'lab-rc', '去看它充电'),
  V('mosfet', '小引脚指挥大电流', '一扇由电压推开的闸门。', ['transistor', 'power'], 'lab-fan', '去带动一台风扇'),
  V('mcu', '一行代码怎样点亮灯', '从 digitalWrite 到 5 伏电压，中间发生了什么。', ['mcu', 'gpio'], 'lab-blink', '去写第一段程序'),
  V('serial', '让板子开口说话', '把乱码调成人话，再揪出卡住的那一步。', ['serial'], 'lab-knob', '去打印一个变量'),
  V('adc', '把连续切成格子', '模拟世界怎样变成数字。', ['adc', 'divider'], 'lab-knob', '去读一个旋钮'),
  V('pwm', '只会开关，也能调光', '快到你看不出来的闪烁。', ['pwm'], 'lab-breathe', '去做呼吸灯'),
  V('millis', '别闭着眼睛等', 'delay 和 millis，两种厨师。', ['millis', 'rtos'], 'lab-two-things', '去同时做两件事'),
  V('state', '红绿灯的脑子', '三个圈，几支箭头，复杂的规则就不打结了。', ['state'], 'lab-traffic', '去做红绿灯'),
  V('interrupt', '有急事，直接敲门', '装一个门铃，就不用一趟趟跑去看。', ['interrupt'], 'lab-reflex', '去测你的反应'),
  V('ultrasonic', '像蝙蝠一样看世界', '喊一声，听回音，算出墙有多远。', ['ultrasonic'], 'lab-radar', '去做倒车雷达'),
  V('buzzer', '频率就是音高', '弹三个音，听一片铁片唱歌。', ['buzzer'], 'lab-radar', '去给雷达配音'),
  V('servo', '告诉它角度，它自己守住', '脉冲的宽度，就是给舵机的命令。', ['servo', 'pwm'], 'lab-servo', '去让它指哪儿转哪儿'),
  V('dht', '一根线，报出温度和湿度', '亲手翻译传感器发来的脉冲。', ['dht'], 'lab-station', '去做气象站'),
  V('i2c', '两根线上的点名', '几十个设备怎样共用两根线。', ['i2c', 'oled'], 'lab-station', '去接一块屏幕'),
  V('neopixel', '一根线，点亮一百颗灯', '像传字条一样，把颜色一颗颗递下去。', ['neopixel'], 'lab-rainbow', '去做一道彩虹'),
  V('esp32', '十几块钱的小电脑', '它很能干，但引脚各有各的脾气。', ['esp32', 'gpio'], 'lab-esp-hello', '去点亮它的灯'),
  V('level', '3.3 伏遇见 5 伏', '两种嗓门见面，谁会受伤？', ['level', 'divider'], 'lab-esp-hello', '去试试 3.3 伏的板子'),
  V('wifi', '它是怎样上网的', '报名字，领门牌，然后走向全世界。', ['wifi'], 'lab-wifi', '去连上 WiFi'),
  V('message', '从手机到灯，一条消息的旅行', '网页、请求与发布订阅。', ['webserver', 'http', 'mqtt'], 'lab-web-lamp', '去用手机开灯'),
  V('ble', '不用路由器，也能说话', '蓝牙和 ESP-NOW，两种直接对话的办法。', ['ble'], 'node-ble', '去读蓝牙这一课'),
  V('rtos', '两个核心，同时开工', '把上网派给另一个人，灯就不会停。', ['rtos'], 'lab-tasks', '去开两个任务'),
  V('sleep', '一节电池用一年', '算一算，睡觉有多省电。', ['sleep', 'power'], 'lab-sleep', '去让 ESP32 睡觉'),
  V('power', '八成怪毛病，都在电源', '加负载，直到它晕过去。', ['power'], 'case-reboot-loop', '去救一块不停重启的板子'),
  V('debug', '一次只怀疑一半', '八个环节坏了一处，三次就能找到。', ['debug'], 'clinic', '去诊所看病'),
  V('toolchain', '代码不用插线，也能飞进去', '从编译、上传，到隔空更新。', ['toolchain'], 'node-toolchain', '去读工具链这一课'),
  V('project', '会自己浇水的花盆', '感知、判断、执行，再加两条线和一道保险。', ['project', 'state'], 'lab-plant', '去做自动浇花'),
  V('pcb', '从一团乱线到一块板子', '铜线是马路，天线要呼吸。', ['pcb'], 'node-pcb', '去读 PCB 这一课'),
  V('aiot', '让大模型长出手脚', '它负责想，你的代码负责守住底线。', ['aiot'], 'lab-ai-pal', '去做桌面小伙伴'),
]
export const VIDEO_META: Record<string, VideoMeta> = Object.fromEntries(VIDEOS.map(v => [v.id, v]))
