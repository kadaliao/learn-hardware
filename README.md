# 突触工坊

在浏览器里学会硬件：不用买面包板，直接接线、写代码、通电、排错。重点是 Arduino UNO 和 ESP32。

在线打开：https://kadaliao.github.io/learn-hardware/

## 运行

```bash
pnpm install
pnpm dev        # 打开终端里显示的地址
pnpm build      # 生成 dist/，纯静态文件，任何静态服务器都能放
pnpm test       # 引擎、27 个实验、13 个病例、课程与影片的检查
pnpm typecheck
```

学习记录只存在浏览器里（localStorage）。在“放电练习”页可以导出、导入。

## 里面有什么

| 板块 | 内容 |
| --- | --- |
| 神经图谱 | 41 颗神经元，每颗是一课。一起练过的知识会长出突触，久不练会变淡 |
| 工作台 | 27 个引导实验，加一个自由台面。27 个里 2 个只用电池，14 个用 UNO，11 个用 ESP32 |
| 放映室 | 50 部互动短片：每个知识点都有，还有真板子上手、硬件侦探、跟着做和更多器件。放到关键处停下来让人动手 |
| 故障诊所 | 13 个坏掉的电路，加 12 份真实板子的急救步骤 |

每个实验都有“搬到真实的桌面上”：物料清单、接线表、要装的库，以及真板子和模拟器不一样的地方。

## 模拟器能做什么、不能做什么

- 电路是真算的：节点电压法加非线性迭代，步长 0.1 毫秒。接错会烧 LED，短路会报警。
- 代码由自带的 C++ 解释器执行，支持 Arduino 常用语法和下面这些库的常用函数：Servo、Stepper、DHT、Adafruit_SSD1306、Adafruit_NeoPixel、WiFi、WebServer、HTTPClient、ArduinoJson、PubSubClient、Preferences、Wire、ESP_I2S（录音）、esp_camera、FreeRTOS 任务。
- WiFi、天气接口、MQTT、大模型都是沙盒里的假服务，不会发出任何网络请求。上真机前要换成自己的地址。
- 台面上的麦克风和摄像头默认用模拟的声音和画面。主动选了“电脑的麦克风 / 摄像头”并且通电，才会向浏览器申请权限；声音和画面只在页面里处理，不保存、不上传，断电或离开页面就关掉。
- 不模拟：射频信号强弱、芯片发热细节、高速信号的波形失真、没列出的库。

## 目录

```
src/engine    电路求解、元件模型、网表、自动接线、故障诊断
src/cpp       C++ 词法、语法、编译、虚拟机、Arduino 库
src/lab       工作台界面
src/brain     神经图谱、突触生长、学习记录
src/content   课程、实验、病例的内容
src/widgets   课里可以动手的小装置
src/video     互动影片：场景、播放器、时间轴
scripts       生成字体子集和旁白的脚本
tests         自动检查
```

## 改内容

- 改课：`src/content/lessons.ts`。改实验：`src/content/labs.ts`。改完跑 `pnpm test`，会真的把每个实验接一遍、跑一遍。
- 改影片旁白：改 `src/video/scenes/` 里的 `say`，再跑 `python3 scripts/narrate.py`，只重做改过的句子。画面检查用开发服务器打开 `/scripts/sheet.html?f=pwm`。
- 标题里用到新的字：跑 `scripts/font.py` 重新裁剪字体。

## 字体

标题用朱雀仿宋（SIL OFL 1.1，裁剪为子集），代码用 Red Hat Mono（SIL OFL 1.1）。授权全文在 `public/licenses/fonts-OFL.txt`。

## 发布

推送到 `main` 会自动构建并部署到 GitHub Pages，流程在 `.github/workflows/pages.yml`。
