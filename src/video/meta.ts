export type VideoMeta = { id: string; title: string; line: string; nodes: string[]; next: string; nextName: string; color: string }
const V = (id: string, title: string, line: string, nodes: string[], next: string, nextName: string, color: string): VideoMeta => ({ id, title, line, nodes, next, nextName, color })
export const VIDEOS: VideoMeta[] = [
  V('current', '电为什么会流动', '一圈看不见的传送带，和一根让它断掉的线。', ['voltage', 'loop'], 'lab-first-light', '去点亮第一颗灯', '#f5b700'),
  V('ohm', '给电流装一个阀门', '拧动电压和电阻，看 LED 从昏暗到烧毁。', ['ohm', 'led'], 'lab-ohm-lab', '去验证欧姆定律', '#f5b700'),
  V('breadboard', '面包板的底下', '翻到背面，看清那些金属夹片。', ['breadboard', 'loop'], 'lab-first-light', '去插一次面包板', '#f0742b'),
  V('mcu', '一行代码怎样点亮灯', '从 digitalWrite 到 5 伏电压，中间发生了什么。', ['mcu', 'gpio'], 'lab-blink', '去写第一段程序', '#0a9aa3'),
  V('pullup', '没人按，它自己乱动', '悬空、上拉和抖动，按键的三堂课。', ['button', 'digital-in'], 'lab-button', '去接一个按键', '#f0742b'),
  V('adc', '把连续切成格子', '模拟世界怎样变成数字。', ['adc', 'divider'], 'lab-knob', '去读一个旋钮', '#0a9aa3'),
  V('pwm', '只会开关，也能调光', '快到你看不出来的闪烁。', ['pwm'], 'lab-breathe', '去做呼吸灯', '#0a9aa3'),
  V('millis', '别闭着眼睛等', 'delay 和 millis，两种厨师。', ['millis', 'rtos'], 'lab-two-things', '去同时做两件事', '#0a9aa3'),
  V('mosfet', '小引脚指挥大电流', '一扇由电压推开的闸门。', ['transistor', 'power'], 'lab-fan', '去带动一台风扇', '#7a4bd0'),
  V('i2c', '两根线上的点名', '几十个设备怎样共用两根线。', ['i2c', 'oled'], 'lab-station', '去做气象站', '#2e9e5b'),
  V('message', '从手机到灯，一条消息的旅行', '网页、请求与发布订阅。', ['webserver', 'http', 'mqtt'], 'lab-web-lamp', '去用手机开灯', '#e23d36'),
  V('sleep', '一节电池用一年', '算一算，睡觉有多省电。', ['sleep', 'power'], 'lab-sleep', '去让 ESP32 睡觉', '#e23d36'),
]
export const VIDEO_META: Record<string, VideoMeta> = Object.fromEntries(VIDEOS.map(v => [v.id, v]))
