import { NODE, REGIONS } from '../brain/graph'

export type VideoMeta = { id: string; title: string; line: string; nodes: string[]; next: string; nextName: string; region: string; color: string; /** 不讲单个知识点的片子，放在专门的架子上 */ shelf?: string; /** 跟着做的实验 */ lab?: string }
export const SHELVES = [
  { id: 'real', name: '真板子上手', note: '从下单，到焊好第一个点。', color: '#8a5a2b' },
  { id: 'case', name: '硬件侦探', note: '先看现象，猜一猜凶手，再去诊所亲手修好。', color: '#23244a' },
  { id: 'build', name: '跟着做', note: '看一章，去工作台做一步，再回来接着看。片子两分多钟，动手的时间另算。', color: '#d63f8c' },
  { id: 'more', name: '更多器件', note: '入门以后，下一个想玩的东西。', color: '#4a7a1f' },
]
/** nodes 的第一个是主角，决定影片放在哪个脑区；next 是片尾去的地方 */
const V = (id: string, title: string, line: string, nodes: string[], next: string, nextName: string, more: Pick<VideoMeta, 'shelf' | 'lab'> = {}): VideoMeta => {
  const region = NODE.get(nodes[0])!.region
  return { id, title, line, nodes, next, nextName, region, color: (more.shelf ? SHELVES.find(s => s.id === more.shelf) : REGIONS.find(r => r.id === region))!.color, ...more }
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

  V('buy', '第一次，该买什么', '一百块上下，买对五样东西。', ['esp32', 'breadboard', 'multimeter'], 'lab-first-light', '到货之前，先接一遍', { shelf: 'real' }),
  V('port', '电脑认不出我的板子', '一根线，一颗小芯片，一个按钮。', ['toolchain', 'serial', 'debug'], 'aid-no-port', '看完整的排查清单', { shelf: 'real' }),
  V('solder', '第一个焊点', '等到刚刚好，再把锡送上去。', ['pcb', 'multimeter'], 'node-pcb', '去读 PCB 这一课', { shelf: 'real' }),
  V('sheet', '几十页的手册，只看三处', '电压、极限、引脚，老手都这样翻。', ['level', 'power'], 'node-level', '去读 3.3V 与 5V', { shelf: 'real' }),
  V('lipo', '锂电池，别乱来', '最轻，最有劲，脾气也最大。', ['power', 'sleep'], 'lab-sleep', '去让作品省电', { shelf: 'real' }),
  V('relay', '让小芯片，推动大家伙', 'MOS 管、H 桥和继电器，三个帮手怎么选。', ['transistor', 'power'], 'lab-fan', '去带动一台风扇', { shelf: 'real' }),

  V('zero', '一联网，就变成零', '三个嫌疑人，一个借走了队伍的内鬼。', ['adc', 'esp32', 'wifi'], 'case-adc-zero', '去诊所，亲手修好', { shelf: 'case' }),
  V('strap', '接上按键，它就不醒', '芯片睁眼的头一瞬间，发生了什么？', ['esp32', 'button'], 'case-wont-boot', '去诊所，亲手修好', { shelf: 'case' }),
  V('ground', '两个电源，互不相识', '每个人都说自己没问题，那是谁在说谎？', ['power', 'transistor'], 'case-no-common', '去诊所，亲手修好', { shelf: 'case' }),
  V('poison', '慢性中毒的引脚', '好好地用了两个星期，今天突然没了反应。', ['level', 'divider', 'ultrasonic'], 'case-five-volt', '去诊所，亲手修好', { shelf: 'case' }),

  V('station', '跟着做：桌面气象站', '一个传感器，一块屏幕，你的第一件作品。', ['dht', 'i2c', 'oled'], 'lab-station', '回工作台，做完最后一步', { shelf: 'build', lab: 'station' }),
  V('garden', '跟着做：会浇水的花盆', '给花请一个管家，再给管家上一道保险。', ['project', 'transistor', 'adc'], 'lab-plant', '回工作台，做完最后一步', { shelf: 'build', lab: 'plant' }),
  V('pal', '跟着做：桌面 AI 小搭子', '它有脸，有心情，有耳朵，还有一个远处的大脑。', ['aiot', 'http', 'oled'], 'lab-ai-pal', '回工作台，做完最后一步', { shelf: 'build', lab: 'ai-pal' }),

  V('mic', '让板子长出耳朵', '一秒钟量一万六千次，把声音变成数字。', ['aiot', 'adc'], 'lab-ai-pal', '去做桌面小搭子', { shelf: 'more' }),
  V('camera', '让板子睁开眼睛', '多少个格子，才算看得清？', ['aiot', 'esp32'], 'node-aiot', '去读大模型这一课', { shelf: 'more' }),
  V('stepper', '一步一步，转得刚刚好', '数着步子走，不用看也知道到了哪里。', ['servo', 'transistor'], 'lab-stepper', '去让它走准四分之一圈', { shelf: 'more' }),
]
export const VIDEO_META: Record<string, VideoMeta> = Object.fromEntries(VIDEOS.map(v => [v.id, v]))
