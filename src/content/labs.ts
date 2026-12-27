import { MCU_POS } from '../engine/parts'
import type { Inst } from '../engine/types'
import type { Ctx, Lab } from './types'

const uno: Inst = { id: 'uno', type: 'uno', ...MCU_POS.uno, props: { usb: true } }
const esp: Inst = { id: 'esp', type: 'esp32', ...MCU_POS.esp32, props: { usb: true } }
const R = (id: string, x: number, y: number, ohms: number, len = 4): Inst => ({ id, type: 'resistor', x: 0, y: 0, ends: [x, y, x + len, y], props: { ohms } })
const V = (id: string, type: string, x1: number, y1: number, x2: number, y2: number, props = {}): Inst => ({ id, type, x: 0, y: 0, ends: [x1, y1, x2, y2], props })
const L = (id: string, x: number, y: number, color = 'red'): Inst => ({ id, type: 'led', x: 0, y: 0, ends: [x, y, x + 1, y], props: { color } })
const M = (id: string, type: string, x: number, y: number, props = {}): Inst => ({ id, type, x, y, props })
export { uno, esp, R, V, L, M }

const lit = (x: Ctx, r: string, a = 0.0015) => (x.st(r).iAvg ?? 0) > a
/** 灯在过去约 3 秒里的最暗和最亮 */
const range = (x: Ctx, r: string) => { const h = (x.st(r).hist ?? []).slice(-3000); return h.length ? [Math.min(...h), Math.max(...h)] : [0, 0] }
const oledOn = (x: Ctx, r = 'oled') => { const fb = x.st(r).fb as Uint8Array | undefined; return !!fb && fb.reduce((a, b) => a + b, 0) > 60 }
const near = (a: number, b: number, t: number) => Math.abs(a - b) <= t

/* ————————————————— 代码 ————————————————— */
const BLINK = `// 让 13 号引脚上的灯一亮一灭
void setup() {
  pinMode(13, OUTPUT);      // 13 号引脚负责"输出"
}

void loop() {
  digitalWrite(13, HIGH);   // 送出 5V，灯亮
  delay(1000);              // 等 1000 毫秒
  digitalWrite(13, LOW);    // 回到 0V，灯灭
  delay(1000);
}
`
const BUTTON = `// 按住按键灯亮，松开灯灭
const int BTN = 2;
const int LED = 9;

void setup() {
  pinMode(BTN, INPUT_PULLUP);  // 内部上拉：没按时读到 HIGH
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(BTN) == LOW) {   // 按下时接到了 GND，读到 LOW
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}
`
const BUTTON_TOGGLE = `// 按一下亮，再按一下灭
const int BTN = 2;
const int LED = 9;

bool ledOn = false;
int lastRead = HIGH;
int stable = HIGH;
unsigned long changedAt = 0;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  int now = digitalRead(BTN);
  if (now != lastRead) {          // 电平刚变过，可能是抖动
    lastRead = now;
    changedAt = millis();
  }
  if (millis() - changedAt > 20 && now != stable) {
    stable = now;                 // 稳定了 20 毫秒，才算数
    if (stable == LOW) {          // 只在"按下"那一刻翻转
      ledOn = !ledOn;
      digitalWrite(LED, ledOn);
    }
  }
}
`
const KNOB = `// 把旋钮的位置变成数字，打印到电脑上
int value = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  value = analogRead(A0);      // 0 到 1023
  Serial.println(value);
  delay(200);
}
`
const KNOB_VOLT = `int value = 0;
float volts = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  value = analogRead(A0);
  volts = value * 5.0 / 1023;     // 换算成电压
  Serial.print(volts);
  Serial.println(" V");
  delay(200);
}
`
const BREATHE = `// 用 PWM 让灯像呼吸一样变化
const int LED = 9;             // 带 ~ 的引脚才能输出 PWM

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int b = 0; b <= 255; b += 5) {   // 慢慢变亮
    analogWrite(LED, b);
    delay(20);
  }
  for (int b = 255; b >= 0; b -= 5) {   // 慢慢变暗
    analogWrite(LED, b);
    delay(20);
  }
}
`
const DIMMER = `// 旋钮控制亮度
const int LED = 9;
int value = 0;
int bright = 0;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  value = analogRead(A0);                  // 0 到 1023
  bright = map(value, 0, 1023, 0, 255);    // 换算到 0 到 255
  analogWrite(LED, bright);
  delay(10);
}
`
const TWO_DELAY = `// 想让红灯每 0.5 秒翻转一次，蓝灯每 0.13 秒翻转一次
// 用 delay 写，两盏灯会互相拖后腿
void setup() {
  pinMode(8, OUTPUT);   // 红
  pinMode(9, OUTPUT);   // 蓝
}

void loop() {
  digitalWrite(8, HIGH);
  delay(500);
  digitalWrite(8, LOW);
  delay(500);
  digitalWrite(9, HIGH);
  delay(130);
  digitalWrite(9, LOW);
  delay(130);
}
`
const TWO_MILLIS = `// 每盏灯各记各的时间，谁到点谁翻转
unsigned long redAt = 0;
unsigned long blueAt = 0;
bool red = false;
bool blue = false;

void setup() {
  pinMode(8, OUTPUT);
  pinMode(9, OUTPUT);
}

void loop() {
  unsigned long now = millis();

  if (now - redAt >= 500) {     // 红灯到点了吗？
    redAt = now;
    red = !red;
    digitalWrite(8, red);
  }
  if (now - blueAt >= 130) {    // 蓝灯到点了吗？
    blueAt = now;
    blue = !blue;
    digitalWrite(9, blue);
  }
}
`
const TRAFFIC = `// 红绿灯：用"状态"来组织程序
enum State { GREEN, YELLOW, RED };
State state = GREEN;
unsigned long since = 0;        // 进入当前状态的时刻
bool wantCross = false;         // 有行人按过按钮吗

const int R = 10, Y = 9, G = 8, BTN = 2;

void enter(State s) {
  state = s;
  since = millis();
  digitalWrite(R, s == RED);
  digitalWrite(Y, s == YELLOW);
  digitalWrite(G, s == GREEN);
}

void setup() {
  pinMode(R, OUTPUT); pinMode(Y, OUTPUT); pinMode(G, OUTPUT);
  pinMode(BTN, INPUT_PULLUP);
  enter(GREEN);
}

void loop() {
  if (digitalRead(BTN) == LOW) wantCross = true;
  unsigned long t = millis() - since;

  switch (state) {
    case GREEN:                              // 有人要过马路，或者绿了 5 秒
      if ((wantCross && t > 800) || t > 5000) enter(YELLOW);
      break;
    case YELLOW:
      if (t > 1000) enter(RED);
      break;
    case RED:
      if (t > 3000) { wantCross = false; enter(GREEN); }
      break;
  }
}
`
const RC = `// 每 0.5 秒翻转一次，看电容怎么把方波"磨圆"
void setup() {
  pinMode(8, OUTPUT);
}

void loop() {
  digitalWrite(8, HIGH);
  delay(500);
  digitalWrite(8, LOW);
  delay(500);
}
`
const FAN = `// 旋钮调风速：引脚只负责发号施令，电流由电池提供
const int FAN = 9;
int speed = 0;

void setup() {
  pinMode(FAN, OUTPUT);
}

void loop() {
  speed = map(analogRead(A0), 0, 1023, 0, 255);
  analogWrite(FAN, speed);
  delay(20);
}
`
const RADAR = `// 倒车雷达：越近，叫得越急
const int TRIG = 7, ECHO = 6, BUZ = 5;
float cm = 0;

float readCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);         // 喊一声：10 微秒的高电平
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 30000);   // 回声走了多少微秒
  return us * 0.0343 / 2;           // 声速 0.0343 厘米/微秒，来回要除以 2
}

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(BUZ, OUTPUT);
}

void loop() {
  cm = readCm();
  Serial.print(cm);
  Serial.println(" cm");
  if (cm > 0 && cm < 60) {
    tone(BUZ, 1200, 40);            // 响 40 毫秒
    delay(map(cm, 3, 60, 60, 600)); // 距离越近，间隔越短
  } else {
    delay(200);
  }
}
`
const SERVO = `// 旋钮指哪儿，舵机转到哪儿
#include <Servo.h>

Servo arm;
int angle = 90;

void setup() {
  arm.attach(9);
}

void loop() {
  angle = map(analogRead(A0), 0, 1023, 0, 180);
  arm.write(angle);
  delay(15);
}
`
const STEP_COILS = `// 四组线圈轮流通电，磁铁就一格一格跟着走
const int coil[4] = {8, 9, 10, 11};  // 依次接 IN1 到 IN4
int gap = 400;                       // 每一格停多少毫秒
long n = 0;                          // 走到第几格了

void setup() {
  for (int i = 0; i < 4; i++) pinMode(coil[i], OUTPUT);
}

void loop() {
  for (int i = 0; i < 4; i++) digitalWrite(coil[i], i == n % 4);  // 每次只亮一组
  n++;
  delay(gap);
}
`
const STEP_QUARTER = `#include <Stepper.h>

// 这个库要求按 IN1、IN3、IN2、IN4 的顺序写，中间两个对调
Stepper motor(2048, 8, 10, 9, 11);

void rest() {               // 断开线圈，不吃电也不发烫
  delay(10);                // 先等最后一格站稳
  for (int p = 8; p <= 11; p++) digitalWrite(p, LOW);
}

void setup() {
  motor.setSpeed(12);       // 每分钟 12 圈，超过 15 就容易丢步
}

void loop() {
  motor.step(512);          // 2048 步一圈，512 步就是四分之一
  rest();
  delay(1500);
}
`
const SERVO_SWEEP = `#include <Servo.h>

Servo arm;

void setup() {
  arm.attach(9);
}

void loop() {
  for (int a = 0; a <= 180; a += 2) { arm.write(a); delay(15); }
  for (int a = 180; a >= 0; a -= 2) { arm.write(a); delay(15); }
}
`
const WEATHER = `// 桌面气象站：DHT22 量，OLED 显示
#include <DHT.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

DHT dht(4, DHT22);
Adafruit_SSD1306 display(128, 64, &Wire, -1);
float t = 0, h = 0;

void setup() {
  dht.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);   // 0x3C 是屏幕的地址
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  t = dht.readTemperature();
  h = dht.readHumidity();

  display.clearDisplay();          // 先在内存里画好
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print("ROOM");
  display.setTextSize(3);
  display.setCursor(0, 18);
  display.print(t, 1);
  display.setTextSize(1);
  display.print(" C");
  display.setCursor(0, 52);
  display.print("humidity ");
  display.print(h, 0);
  display.print("%");
  display.display();               // 再一口气送到屏幕

  delay(1000);
}
`
const RAINBOW = `// 一根数据线控制 8 颗全彩灯
#include <Adafruit_NeoPixel.h>

Adafruit_NeoPixel strip(8, 6, NEO_GRB + NEO_KHZ800);   // 8 颗，接 6 号引脚
long hue = 0;

void setup() {
  strip.begin();
  strip.setBrightness(80);     // 别开满，费电又刺眼
}

void loop() {
  for (int i = 0; i < 8; i++) {
    strip.setPixelColor(i, strip.ColorHSV(hue + i * 8192L));
  }
  strip.show();                // 数据这时才真正发出去
  hue += 400;
  delay(20);
}
`
const REFLEX = `// 反应力测试：灯一亮就按！
const int BTN = 2, LED = 8;
volatile unsigned long pressedAt = 0;   // 中断里改的变量要加 volatile
unsigned long litAt = 0;
int best = 9999;

void onPress() {                // 按下的瞬间，硬件自动插队来执行它
  if (pressedAt == 0) pressedAt = millis();
}

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
  pinMode(BTN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(BTN), onPress, FALLING);
  Serial.println("Ready...");
}

void loop() {
  digitalWrite(LED, LOW);
  delay(random(1200, 3000));    // 随机等一会儿
  pressedAt = 0;
  litAt = millis();
  digitalWrite(LED, HIGH);

  while (pressedAt == 0) { }    // 等你按下
  int ms = pressedAt - litAt;
  if (ms < best) best = ms;
  Serial.print(ms);
  Serial.print(" ms, best ");
  Serial.println(best);
}
`
const ESP_BLINK = `// 和 UNO 几乎一样的代码，换了一颗快十几倍的芯片
const int LED = 25;

void setup() {
  Serial.begin(115200);         // ESP32 习惯用 115200
  pinMode(LED, OUTPUT);
  Serial.printf("CPU: %d MHz\\n", getCpuFrequencyMhz());
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(300);
  digitalWrite(LED, LOW);
  delay(300);
}
`
const WIFI = `// 第一次联网：把下面两行换成路由器的名字和密码
#include <WiFi.h>

const char* SSID = "your-wifi-name";
const char* PASS = "your-password";

void setup() {
  Serial.begin(115200);
  pinMode(2, OUTPUT);             // 板载蓝灯
  WiFi.begin(SSID, PASS);
  Serial.print("Connecting");

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 8000) {
    delay(250);
    Serial.print(".");
  }

  if (WiFi.status() == WL_CONNECTED) {
    digitalWrite(2, HIGH);
    Serial.print("\\nIP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\\nFailed. Check name, password, 2.4GHz.");
  }
}

void loop() {
}
`
const WIFI_OK = WIFI.replace('your-wifi-name', 'Synapse-Lab').replace('your-password', '12345678')
const WEB = `// 你的 ESP32 变成了一台网站服务器
#include <WiFi.h>
#include <WebServer.h>

WebServer server(80);
const int LED = 25;
bool on = false;

void showPage() {
  String html = "<h2>Desk lamp</h2><p>The lamp is <b>";
  html += on ? "ON" : "OFF";
  html += "</b></p><p><a href='/on'>Turn on</a></p><p><a href='/off'>Turn off</a></p>";
  server.send(200, "text/html", html);
}

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  WiFi.begin("Synapse-Lab", "12345678");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.println(WiFi.localIP());

  server.on("/", showPage);
  server.on("/on",  []() { on = true;  digitalWrite(LED, HIGH); showPage(); });
  server.on("/off", []() { on = false; digitalWrite(LED, LOW);  showPage(); });
  server.begin();
}

void loop() {
  server.handleClient();      // 不停地看：有没有人来访问？
}
`
const WEB_DIM = `// 加一条滑块，在手机上调亮度
#include <WiFi.h>
#include <WebServer.h>

WebServer server(80);
const int LED = 25;
int level = 0;

void showPage() {
  String html = R"(
    <h2>Desk lamp</h2>
    <form action="/set">
      <input type="range" name="v" min="0" max="255" value="LEVEL" style="width:100%">
      <button>Set</button>
    </form>)";
  html.replace("LEVEL", String(level));
  server.send(200, "text/html", html);
}

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  WiFi.begin("Synapse-Lab", "12345678");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.println(WiFi.localIP());

  server.on("/", showPage);
  server.on("/set", []() {
    level = constrain(server.arg("v").toInt(), 0, 255);   // 永远别相信传进来的数
    analogWrite(LED, level);
    showPage();
  });
  server.begin();
}

void loop() {
  server.handleClient();
}
`
const CLOUD = `// 从云端取天气，画到屏幕上；下雨就亮蓝灯
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);
const int RAIN_LED = 25;
int temp = 0;
bool rain = false;

void fetchWeather() {
  HTTPClient http;
  http.begin("http://api.synapse.lab/weather");
  int code = http.GET();                 // 200 表示成功
  if (code == 200) {
    JsonDocument doc;
    deserializeJson(doc, http.getString());
    temp = doc["temp"];                  // 像查字典一样取值
    rain = doc["rain"];
    String sky = doc["weather"];

    display.clearDisplay();
    display.setTextSize(3);
    display.setCursor(0, 8);
    display.printf("%d C", temp);
    display.setTextSize(2);
    display.setCursor(0, 44);
    display.print(sky);
    display.display();
    digitalWrite(RAIN_LED, rain);
  } else {
    Serial.printf("HTTP error %d\\n", code);
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  pinMode(RAIN_LED, OUTPUT);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
  WiFi.begin("Synapse-Lab", "12345678");
  while (WiFi.status() != WL_CONNECTED) delay(200);
}

void loop() {
  fetchWeather();
  delay(3000);       // 真实接口别问太勤，几分钟一次就够
}
`
const MQTT = `// 智能家居的通用语言：发布 / 订阅
#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>

WiFiClient net;
PubSubClient mqtt(net);
DHT dht(27, DHT22);
const int LAMP = 25;
unsigned long sentAt = 0;

void onMessage(char* topic, byte* payload, unsigned int len) {
  String msg;
  for (unsigned int i = 0; i < len; i++) msg += (char)payload[i];
  Serial.println(String(topic) + " = " + msg);
  digitalWrite(LAMP, msg == "ON");
}

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
  dht.begin();
  WiFi.begin("Synapse-Lab", "12345678");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  mqtt.setServer("broker.synapse.lab", 1883);
  mqtt.setCallback(onMessage);
}

void loop() {
  if (!mqtt.connected()) {              // 掉线了就重连，并重新订阅
    if (mqtt.connect("esp32-desk")) mqtt.subscribe("home/lamp");
    else delay(1000);
  }
  mqtt.loop();

  if (millis() - sentAt > 2000) {       // 每 2 秒汇报一次温度
    sentAt = millis();
    mqtt.publish("home/temp", String(dht.readTemperature(), 1).c_str());
  }
}
`
const TASK_BAD = `// loop 里有个很慢的活儿，灯就跟着卡
void slowJob() {
  Serial.println("working...");
  delay(1500);                 // 假装在上传数据
}

void setup() {
  Serial.begin(115200);
  pinMode(25, OUTPUT);
}

void loop() {
  digitalWrite(25, HIGH); delay(100);
  digitalWrite(25, LOW);  delay(100);
  slowJob();
}
`
const TASK_GOOD = `// 闪灯交给另一个任务，各干各的
void slowJob() {
  Serial.printf("working on core %d\\n", xPortGetCoreID());
  delay(1500);
}

void blinkTask(void* arg) {
  for (;;) {                                 // 任务函数永远不要返回
    digitalWrite(25, HIGH);
    vTaskDelay(pdMS_TO_TICKS(100));
    digitalWrite(25, LOW);
    vTaskDelay(pdMS_TO_TICKS(100));
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(25, OUTPUT);
  //                      函数       名字    栈    参数 优先级 句柄 核心
  xTaskCreatePinnedToCore(blinkTask, "blink", 2048, NULL, 1,  NULL, 0);
}

void loop() {
  slowJob();
}
`
const SLEEP_BAD = `// 每隔几秒量一次温度，其余时间醒着干等
#include <DHT.h>
DHT dht(27, DHT22);

void setup() {
  Serial.begin(115200);
  dht.begin();
}

void loop() {
  Serial.println(dht.readTemperature());
  delay(3000);
}
`
const SLEEP_GOOD = `// 干完活就深度睡眠，电流从几十毫安降到微安
#include <DHT.h>
DHT dht(27, DHT22);

RTC_DATA_ATTR int count = 0;     // 普通变量睡一觉就没了，它不会

void setup() {
  Serial.begin(115200);
  dht.begin();
  delay(100);
  count++;
  Serial.printf("#%d  %.1f C\\n", count, dht.readTemperature());

  esp_sleep_enable_timer_wakeup(3 * 1000000ULL);   // 3 秒，单位是微秒
  esp_deep_sleep_start();                          // 从这里睡着
}

void loop() {
  // 永远走不到这里：每次醒来都从 setup() 重新开始
}
`
const PLANT = `// 自动浇花：干了就浇，湿了就停
const int SOIL = 34;       // ADC1 引脚，开着 WiFi 也能读
const int PUMP = 26;
int moisture = 0;
bool watering = false;

void setup() {
  Serial.begin(115200);
  pinMode(PUMP, OUTPUT);
}

void loop() {
  int raw = analogRead(SOIL);
  moisture = map(raw, 3600, 1610, 0, 100);   // 先标定：干土 3600，湿土 1610
  moisture = constrain(moisture, 0, 100);

  // 两个门槛：低于 30 才开，高于 60 才关，避免在边界反复抖动
  if (moisture < 30) watering = true;
  if (moisture > 60) watering = false;
  digitalWrite(PUMP, watering);

  Serial.printf("soil %d%%  pump %s\\n", moisture, watering ? "ON" : "off");
  delay(200);
}
`
const CLAP = `// 拍一下手，灯就换一个样子
#include <ESP_I2S.h>

I2SClass mic;
const int LAMP = 4;
int32_t buf[256];
int loud = 0;
int limit = 400;            // 超过这个响度，就当作掌声
bool on = false;
unsigned long last = 0;

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
  mic.setPins(18, 19, -1, 21);   // SCK、WS、没有喇叭、SD
  mic.begin(I2S_MODE_STD, 16000, I2S_DATA_BIT_WIDTH_32BIT, I2S_SLOT_MODE_MONO);
}

void loop() {
  mic.readBytes((char *)buf, sizeof(buf));   // 等它装满 256 个数，16 毫秒
  int low = 32767, high = -32768;
  for (int i = 0; i < 256; i++) {
    int v = buf[i] >> 16;                    // 只留最高的 16 位
    low = min(low, v);
    high = max(high, v);
  }
  loud = high - low;                         // 最高减最低，就是响度
  if (loud > 100) Serial.println(loud);

  if (loud > limit && millis() - last > 300) {   // 一次掌声只算一次
    last = millis();
    on = !on;
    digitalWrite(LAMP, on);
  }
}
`
const EYE_PINS = `// 这一段照抄：摄像头座接在哪些引脚上，每块板子都有一张表
bool openEye(pixformat_t format, framesize_t size) {
  camera_config_t c = {};
  c.pin_xclk = 21;  c.pin_sccb_sda = 26;  c.pin_sccb_scl = 27;
  c.pin_d7 = 35;  c.pin_d6 = 34;  c.pin_d5 = 39;  c.pin_d4 = 36;
  c.pin_d3 = 19;  c.pin_d2 = 18;  c.pin_d1 = 5;   c.pin_d0 = 4;
  c.pin_vsync = 25;  c.pin_href = 23;  c.pin_pclk = 22;
  c.pin_pwdn = -1;  c.pin_reset = -1;     // 这块板子没有接
  c.xclk_freq_hz = 20000000;
  c.pixel_format = format;
  c.frame_size = size;
  c.jpeg_quality = 12;                    // 数字越小越清楚，也越大
  c.fb_count = 2;
  c.grab_mode = CAMERA_GRAB_LATEST;       // 总是给最新的一张
  esp_err_t err = esp_camera_init(&c);
  if (err != ESP_OK) Serial.printf("Camera error 0x%x\\n", err);
  return err == ESP_OK;
}
`
const EYE_LOOK = `// 画面一动，灯就亮
#include "esp_camera.h"

const int LAMP = 32;
uint8_t old[300];           // 上一眼看见的 300 个点
int moved = 0;

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
  while (!openEye(PIXFORMAT_GRAYSCALE, FRAMESIZE_QQVGA)) delay(2000);   // 160×120，黑白
  Serial.println("I can see");
}

void loop() {
  camera_fb_t *fb = esp_camera_fb_get();
  if (!fb) return;
  moved = 0;
  for (int y = 0; y < 15; y++) {
    for (int x = 0; x < 20; x++) {
      int now = fb->buf[(y * 8 + 4) * 160 + x * 8 + 4];   // 每隔 8 个格子看一个
      if (abs(now - old[y * 20 + x]) > 25) moved++;
      old[y * 20 + x] = now;
    }
  }
  esp_camera_fb_return(fb);              // 用完要还，不还就没有下一张
  digitalWrite(LAMP, moved > 3);
  delay(100);
}

${EYE_PINS}`
const EYE_WEB = `// 手机打开网页，就拍一张
#include "esp_camera.h"
#include <WiFi.h>
#include <WebServer.h>

WebServer server(80);

void home() {
  server.send(200, "text/html", "<img src='/photo' width='100%'><p><a href='/'>再拍一张</a></p>");
}
void photo() {
  camera_fb_t *fb = esp_camera_fb_get();
  if (!fb) { server.send(500, "text/plain", "no photo"); return; }
  Serial.printf("%u x %u, %u bytes\\n", fb->width, fb->height, fb->len);
  server.send_P(200, "image/jpeg", (const char *)fb->buf, fb->len);
  esp_camera_fb_return(fb);
}

void setup() {
  Serial.begin(115200);
  while (!openEye(PIXFORMAT_JPEG, FRAMESIZE_QQVGA)) delay(2000);   // 160×120
  WiFi.begin("Synapse-Lab", "12345678");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.println(WiFi.localIP());
  server.on("/", home);
  server.on("/photo", photo);
  server.begin();
}

void loop() {
  server.handleClient();
}

${EYE_PINS}`
const AIPAL = `// 桌面 AI 小搭子：按一下，把一句话发给大模型，用灯和屏幕回应
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Adafruit_SSD1306.h>
#include <Adafruit_NeoPixel.h>

const int BTN = 27;
Adafruit_SSD1306 display(128, 64, &Wire, -1);
Adafruit_NeoPixel strip(8, 26, NEO_GRB + NEO_KHZ800);
const char* lines[] = { "hello", "I feel hot, 35 degrees", "I am tired", "let's party" };
int next = 0;

void say(String text) {
  display.clearDisplay();
  display.setTextSize(2);
  display.setCursor(0, 0);
  display.print(text);
  display.display();
}

void askAI(const char* msg) {
  say("Thinking..");
  JsonDocument req;
  req["message"] = msg;
  String body;
  serializeJson(req, body);               // {"message":"hello"}

  HTTPClient http;
  http.begin("http://api.synapse.lab/chat");
  http.addHeader("Content-Type", "application/json");
  int code = http.POST(body);
  if (code == 200) {
    JsonDocument res;
    deserializeJson(res, http.getString());
    String reply = res["reply"];
    String color = res["color"];          // 模型返回 "#ff5a1f" 这样的颜色
    long rgb = 0;
    for (int i = 1; i < 7; i++) {         // 把十六进制文字变成数字
      char c = color.charAt(i);
      rgb = rgb * 16 + (c <= '9' ? c - '0' : c - 'a' + 10);
    }
    strip.fill(rgb);
    strip.show();
    say(reply);
  } else {
    say("Error " + String(code));
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  pinMode(BTN, INPUT_PULLUP);
  strip.begin();
  strip.setBrightness(120);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
  say("Joining WiFi");
  WiFi.begin("Synapse-Lab", "12345678");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  say("Press me");
}

void loop() {
  if (digitalRead(BTN) == LOW) {
    askAI(lines[next]);
    next = (next + 1) % 4;
    while (digitalRead(BTN) == LOW) delay(10);   // 等松手
  }
  delay(10);
}
`

/* ————————————————— 实验 ————————————————— */
export const LABS: Lab[] = [
  {
    id: 'first-light', title: '点亮第一颗灯', blurb: '一节电池、一个电阻、一颗 LED，凑成一个圈。', nodes: ['voltage', 'loop', 'breadboard', 'led'], board: null, min: 5, code: null,
    parts: [M('bat', 'battery', 4, -11, { kind: 'aa2' }), R('r1', 9, 5, 220), L('led1', 13, 6)],
    steps: [
      { t: 'place', ids: ['r1', 'led1'], title: '把电阻和 LED 插上面包板', text: '从下方的泡棉盒里拖出来。LED 的长脚（＋）要和电阻的一端插在同一列，这样它们就已经连通了。' },
      { t: 'wire', links: [['bat.p', 'r1.a'], ['led1.k', 'bat.n']], title: '接两根线，合成一个圈', text: '电池正极接电阻的另一端，LED 短脚接回电池负极。从一个孔按住拖到另一个孔，就是一根线。' },
      { t: 'check', title: '通电', text: '按右上角的“通电”。线上流动的黄点就是电流的方向和快慢。', check: x => lit(x, 'led1') },
      { t: 'check', title: '故意接反试试', text: '点选 LED，按“翻转”。灯灭了，但它没坏：二极管只允许电流单向通过。', check: x => (x.st('led1').v ?? 0) < -1.5, auto: [['flip', 'led1'], ['wait', 300]] },
      { t: 'check', title: '再翻回来，换一个大电阻', text: '把 LED 翻回去，再点选电阻，把阻值改成 10 kΩ。看，亮度几乎没了：电阻越大，电流越小。', check: x => x.prop('r1', 'ohms') >= 4700 && (x.st('led1').iAvg ?? 0) > 2e-5, auto: [['flip', 'led1'], ['prop', 'r1', 'ohms', 10000], ['wait', 400]] },
    ],
    real: ['LED 长脚是正极，短脚旁边的灯体边缘有一个小平面。', '用 3V 电池和 220 Ω 电阻非常安全，徒手接线没有危险。', '不要把电池正负极直接用一根线连起来，电池会发烫。'],
  },
  {
    id: 'ohm-lab', title: '用万用表验证欧姆定律', blurb: '量电压、换电阻、算电流，亲手确认 I = U ÷ R。', nodes: ['ohm', 'multimeter', 'voltage'], board: null, min: 7, code: null,
    parts: [M('bat', 'battery', 4, -11, { kind: 'aa4' }), R('r1', 9, 5, 470), L('led1', 13, 6, 'green')],
    steps: [
      { t: 'wire', links: [['bat.p', 'r1.a'], ['led1.k', 'bat.n']], title: '接好回路', text: '元件已经插好，还差两根线。' },
      { t: 'check', title: '量电阻两端的电压', text: '通电，打开万用表，选“电压”。把红黑表笔分别点在电阻的两端所在的列。', auto: [['meter', 'V', 'r1.a', 'r1.b'], ['wait', 300]], check: x => { const m = x.meter; if (!m.on || m.mode !== 'V' || !m.red || !m.black) return false; const v = Math.abs(m.value); return v > 1 && near(v, Math.abs(x.st('r1').v ?? 0), 0.15) } },
      { t: 'ask', title: '算一算', text: '电阻两端大约 3.7V，阻值 470 Ω。流过它的电流大约是多少？', options: ['约 0.8 mA', '约 8 mA', '约 80 mA'], a: 1, why: '3.7V ÷ 470Ω ≈ 0.0079A，也就是 7.9 毫安。LED 和电阻串在一条路上，所以流过 LED 的也是这个数。' },
      { t: 'check', title: '把电阻加倍，再看一次', text: '把电阻换成 1 kΩ。电压只变了一点点，电流却大约减半，灯也暗了。', check: x => x.prop('r1', 'ohms') === 1000 && lit(x, 'led1', 0.001), auto: [['prop', 'r1', 'ohms', 1000], ['wait', 400]] },
      { t: 'check', title: '断电，量一量电阻', text: '先断电，再把万用表拨到“电阻”，量同样两点。测电阻一定要断电，否则读数不可信。', auto: [['meter', 'ohm', 'r1.a', 'r1.b']], check: x => x.meter.mode === 'ohm' && near(x.meter.value, x.prop('r1', 'ohms'), 60) },
    ],
    real: ['真的万用表：黑表笔插 COM，红表笔插 VΩ。', '量电流时要换插孔并把表串进电路，量完立刻换回来。忘了换回来去量电压，会烧保险丝。'],
  },
  {
    id: 'blink', title: '让灯眨眼', blurb: '硬件世界的 Hello World：你的第一段程序。', nodes: ['mcu', 'gpio', 'led'], board: 'uno', min: 6, code: BLINK,
    parts: [uno, R('r1', 8, 5, 220), L('led1', 12, 6)],
    steps: [
      { t: 'place', ids: ['r1', 'led1'], title: '插上电阻和 LED', text: '和上一个实验一样，电阻一端与 LED 长脚同列。' },
      { t: 'wire', links: [['uno.13', 'r1.a'], ['led1.k', 'uno.GND']], title: '把灯交给 13 号引脚', text: '这次不用电池了。13 号引脚负责供电，由程序决定什么时候给。' },
      { t: 'check', title: '通电，看它眨眼', text: '右边的代码会被编译并送进板子。黄色高亮是芯片正在执行的那一行。', check: x => near(x.period('led1'), 2, 0.3) },
      { t: 'check', title: '改快一点：每秒闪 5 次', text: '一次“亮＋灭”是一个周期。5 次每秒就是 200 毫秒一个周期，所以两个 delay 都该是多少？改完点“重新运行”。', check: x => near(x.period('led1'), 0.2, 0.03), answer: BLINK.replace(/1000\);/g, '100);').replace('1000 毫秒', '100 毫秒'), auto: [['code', 'answer'], ['wait', 1600]] },
    ],
    real: ['UNO 上 13 号引脚连着一颗板载小灯，不接任何东西也能看到它闪。', '在 Arduino IDE 里选对“开发板”和“端口”，点向右的箭头上传。', '上传失败时先换一根 USB 线：很多手机充电线只有供电，没有数据。'],
  },
  {
    id: 'button', title: '按键与消抖', blurb: '让板子听懂“按一下”，而且只算一下。', nodes: ['button', 'digital-in', 'gpio'], board: 'uno', min: 10, code: BUTTON,
    parts: [uno, M('btn', 'button', 6, 7, { bounce: true }), R('r1', 14, 5, 220), L('led1', 18, 6, 'yellow')],
    steps: [
      { t: 'place', ids: ['btn'], title: '把按键跨在中缝上', text: '按键四只脚要骑在面包板中间的沟上。左边两脚本来就连在一起，右边也是；按下时左右才接通。' },
      { t: 'wire', links: [['uno.2', 'btn.a'], ['btn.b', 'uno.GND']], title: '接按键', text: '一侧接 2 号引脚，另一侧接 GND。' },
      { t: 'wire', links: [['uno.9', 'r1.a'], ['led1.k', 'uno.GND']], title: '接灯', text: '9 号引脚经过电阻到 LED，再回到 GND。' },
      { t: 'check', title: '按住它', text: '通电，然后按住台面上的红色按键。注意逻辑是反的：按下读到 LOW。', check: x => { if (x.st('btn').pressed && lit(x, 'led1')) x.mem.a = 1; if (x.mem.a && !x.st('btn').pressed && !lit(x, 'led1')) x.mem.b = 1; return !!x.mem.b }, auto: [['press', 'btn', 300], ['wait', 300]] },
      { t: 'check', title: '改成按一下开、再按一下关', text: '真实的触点会在 5 毫秒里弹跳好几次，不处理就会“按一下算成三下”。试着自己写，或者看答案。', answer: BUTTON_TOGGLE, auto: [['code', 'answer'], ['wait', 400], ['press', 'btn', 200], ['wait', 300], ['press', 'btn', 200], ['wait', 300]], check: x => { const p = !!x.st('btn').pressed, on = lit(x, 'led1'); if (p) { x.mem.p = 1; return false } if (x.mem.p) { x.mem.t = (x.mem.t ?? 0) + 1; if (x.mem.t >= 1) { if (on) x.mem.on = 1; else if (x.mem.on) return true; x.mem.p = 0; x.mem.t = 0 } } return false } },
    ],
    real: ['四脚按键转 90° 插会变成一直导通，灯怎么按都不变时先检查方向。', 'INPUT_PULLUP 用的是芯片内部约 35 kΩ 的上拉电阻，省掉了外接电阻。'],
  },
  {
    id: 'knob', title: '读一个旋钮', blurb: '把连续变化的电压变成数字，再打印出来。', nodes: ['adc', 'serial', 'divider'], board: 'uno', min: 7, code: KNOB,
    parts: [uno, M('pot', 'pot', 10, 4, { pos: 35, ohms: 10000 })],
    steps: [
      { t: 'wire', links: [['uno.5V', 'pot.1'], ['uno.GND', 'pot.2'], ['uno.A0', 'pot.w']], title: '接旋钮', text: '两边的脚接 5V 和 GND，中间的脚接 A0。中间脚的电压会随旋钮在 0 到 5V 之间滑动。' },
      { t: 'check', title: '看它说话', text: '通电后打开“串口”。数字每 0.2 秒刷新一次。', tab: 'serial', check: x => /\d+\n.*\d+\n/s.test(x.serial.replace(/\r/g, '')) },
      { t: 'check', title: '从一头拧到另一头', text: '拖动旋钮，让读数超过 1000，再降到 50 以下。', check: x => { const w = +(x.sim.watch().find(v => v.name === 'value')?.value ?? 500); if (w > 1000) x.mem.hi = 1; if (w < 50) x.mem.lo = 1; return x.mem.hi && x.mem.lo }, auto: [['prop', 'pot', 'pos', 0], ['wait', 500], ['prop', 'pot', 'pos', 100], ['wait', 500]] },
      { t: 'ask', title: '为什么最大是 1023？', text: 'UNO 的模数转换器是 10 位的。', options: ['因为 5V × 200 ≈ 1023', '10 位二进制一共能表示 1024 个数，从 0 数起', 'Arduino 规定的'], a: 1, why: '2 的 10 次方是 1024。ESP32 是 12 位，所以最大读到 4095。' },
      { t: 'check', title: '换算成电压', text: '让串口直接打印出“几点几伏”。提示：5V 对应 1023。写成 5.0 而不是 5，否则整数除法会把小数丢掉。', tab: 'serial', answer: KNOB_VOLT, auto: [['prop', 'pot', 'pos', 60], ['code', 'answer'], ['wait', 900]], check: x => { const m = x.serial.trim().split(/\r?\n/).slice(-3).map(s => /(\d\.\d+)/.exec(s)?.[1]).filter(Boolean); return m.length > 1 && near(+m.at(-1)!, x.sim.volt(x.id('pot') + '.w'), 0.15) } },
    ],
    real: ['电位器三只脚有长有短也没关系，中间那只一定是滑片。', '串口监视器右下角的波特率要和 Serial.begin 里的数字一致。'],
  },
  {
    id: 'breathe', title: '会呼吸的灯', blurb: '引脚只会开和关，却能调出 256 级亮度。', nodes: ['pwm', 'led', 'adc'], board: 'uno', min: 8, code: BREATHE,
    parts: [uno, R('r1', 14, 5, 220), L('led1', 18, 6, 'blue'), M('pot', 'pot', 4, 4, { pos: 50, ohms: 10000 })],
    steps: [
      { t: 'wire', links: [['uno.9', 'r1.a'], ['led1.k', 'uno.GND']], title: '接灯到 9 号引脚', text: '一定要用带波浪线 ~ 的引脚，只有它们能输出 PWM。' },
      { t: 'check', title: '通电，看它呼吸', text: '约 1 秒变亮，1 秒变暗。', check: x => { const [a, b] = range(x, 'led1'); return a < 0.0008 && b > 0.005 && x.sim.time > 2.2 }, auto: [['wait', 2400]] },
      { t: 'check', title: '用示波器看真相', text: '打开“示波器”，把探头 1 夹在 9 号引脚那一列。亮度变化时，电压其实只有 0V 和 5V 两种，变的是“开着的时间占多少”。', tab: 'scope', check: x => x.scope.some(t => t && x.sim.nets.same(t, x.id('uno') + '.9')), auto: [['scope', 'uno.9']] },
      { t: 'wire', links: [['uno.5V', 'pot.1'], ['uno.GND', 'pot.2'], ['uno.A0', 'pot.w']], title: '再接一个旋钮', text: '我们来做一盏真正的调光灯。' },
      { t: 'check', title: '旋钮调光', text: 'analogRead 给出 0–1023，analogWrite 只收 0–255，用 map() 换算。', answer: DIMMER, auto: [['code', 'answer'], ['prop', 'pot', 'pos', 100], ['wait', 700], ['prop', 'pot', 'pos', 0], ['wait', 700]], check: x => { const p = x.prop('pot', 'pos'), r = Math.max(p, 100 - p) / 100, i = x.st('led1').iAvg ?? 0; if (r > 0.8 && x.sim.watch().some(w => w.name === 'value' || w.name === 'bright')) { if (i > 0.006) x.mem.hi = 1; if (i < 0.0015) x.mem.lo = 1 } return x.mem.hi && x.mem.lo } },
    ],
    real: ['PWM 频率约 490 次每秒，人眼看不出闪，但手机摄像头可能拍到条纹。', '人眼对暗处更敏感，想要更顺滑的渐变，可以把亮度值平方后再输出。'],
  },
  {
    id: 'two-things', title: '同时做两件事', blurb: '告别 delay，学会真正有用的编程习惯。', nodes: ['millis', 'gpio'], board: 'uno', min: 8, code: TWO_DELAY,
    parts: [uno, R('r1', 5, 5, 220), L('red', 9, 6, 'red'), R('r2', 16, 5, 220), L('blue', 20, 6, 'blue')],
    steps: [
      { t: 'wire', links: [['uno.8', 'r1.a'], ['red.k', 'uno.GND'], ['uno.9', 'r2.a'], ['blue.k', 'uno.GND']], title: '接两盏灯', text: '红灯接 8，蓝灯接 9。' },
      { t: 'check', title: '先看看 delay 有什么毛病', text: '红灯想每 0.5 秒翻转，蓝灯想每 0.13 秒翻转。通电看看它们各自的节奏对不对。', check: x => x.period('red') > 1.1 && x.period('blue') > 0.5 && x.sim.time > 2.8, auto: [['wait', 3000]] },
      { t: 'ask', title: '问题出在哪？', text: '两盏灯都不在自己想要的节奏上。', options: ['UNO 太慢了', 'delay 期间芯片什么都不做，另一盏灯也得陪着等', '两盏灯抢电流'], a: 1, why: 'delay 像是闭着眼睛数数。要同时照顾两件事，就得一直睁着眼，频繁地看表。' },
      { t: 'check', title: '改用 millis()', text: 'millis() 返回开机到现在的毫秒数。每盏灯记住自己上次翻转的时刻，每圈 loop 都问一句：“到点了吗？”', answer: TWO_MILLIS, auto: [['code', 'answer'], ['wait', 3400]], check: x => near(x.period('red'), 1, 0.08) && near(x.period('blue'), 0.26, 0.04) },
    ],
    real: ['存时间一定用 unsigned long。用 int，UNO 跑 32 秒就会溢出。', '写成 now - last >= 间隔，这样 49 天后 millis 归零也不会出错。'],
  },
  {
    id: 'traffic', title: '红绿灯状态机', blurb: '用“状态”组织程序，逻辑再复杂也不乱。', nodes: ['state', 'millis', 'digital-in'], board: 'uno', min: 10, code: TRAFFIC,
    parts: [uno, R('r1', 3, 5, 220), L('red', 7, 6, 'red'), R('r2', 11, 5, 220), L('yel', 15, 6, 'yellow'), R('r3', 19, 5, 220), L('grn', 23, 6, 'green'), M('btn', 'button', 27, 7, { bounce: true })],
    steps: [
      { t: 'wire', links: [['uno.10', 'r1.a'], ['red.k', 'uno.GND'], ['uno.9', 'r2.a'], ['yel.k', 'uno.GND'], ['uno.8', 'r3.a'], ['grn.k', 'uno.GND']], title: '接三盏灯', text: '红接 10，黄接 9，绿接 8。三盏灯的 GND 可以汇到同一条电源轨。' },
      { t: 'wire', links: [['uno.2', 'btn.a'], ['btn.b', 'uno.GND']], title: '接过街按钮', text: '一侧接 2，另一侧接 GND。' },
      { t: 'check', title: '看它走完一圈', text: '绿 5 秒、黄 1 秒、红 3 秒。', check: x => { for (const k of ['red', 'yel', 'grn']) if (lit(x, k)) x.mem[k] = 1; return x.mem.red && x.mem.yel && x.mem.grn }, auto: [['wait', 6800]] },
      { t: 'check', title: '绿灯时按一下按钮', text: '绿灯会提前结束。因为没有用 delay，按钮任何时候都能被听到。', check: x => { const g = lit(x, 'grn'); if (g && !x.mem.g) x.mem.t = x.sim.time; x.mem.g = g; if (g && x.st('btn').pressed) x.mem.p = 1; if (!g && x.mem.p && x.sim.time - (x.mem.t ?? 0) < 4.6) return true; if (!g) x.mem.p = 0; return false }, auto: [['wait', 3400], ['press', 'btn', 200], ['wait', 1500]] },
      { t: 'ask', title: '状态机的核心是什么？', text: '以后做任何复杂设备，从洗衣机到机器人，都会用到它。', options: ['每个状态只关心“什么条件下切换到谁”', '用很多个 delay 排好顺序', '每种情况写一个 loop'], a: 0, why: '把“现在处于什么状态”和“什么时候该换状态”分开写，加新功能时只需要多加一个状态。' },
    ],
    real: ['三颗 LED 各自串一个电阻，不要共用一个，否则亮度会互相影响。'],
  },
  {
    id: 'rc', title: '电容是只小水桶', blurb: '用示波器看电压怎样慢慢爬上去。', nodes: ['capacitor', 'ohm'], board: 'uno', min: 7, code: RC,
    parts: [uno, R('r1', 9, 5, 1000), V('c1', 'capacitor', 13, 6, 14, 6, { farads: 1e-4 })],
    steps: [
      { t: 'wire', links: [['uno.8', 'r1.a'], ['c1.k', 'uno.GND']], title: '接成“电阻 → 电容”', text: '8 号引脚经过 1 kΩ 给电容充电。注意电容有白条的一侧是负极，接 GND。' },
      { t: 'check', title: '夹上两个探头', text: '通电，打开示波器，每格选 100 ms。探头 1 夹在 8 号引脚，探头 2 夹在电容正极。一个是干脆的方波，一个是圆滑的曲线。', tab: 'scope', check: x => { const p = x.scope.filter(Boolean) as string[]; const a = x.id('uno') + '.8', b = x.id('c1') + '.a'; return p.some(t => x.sim.nets.same(t, a)) && p.some(t => x.sim.nets.same(t, b)) }, auto: [['scope', 'uno.8'], ['scope', 'c1.a'], ['wait', 800]] },
      { t: 'check', title: '换个大桶', text: '把电容换成 470 µF。桶更大了，半秒钟已经来不及装满。', check: x => x.prop('c1', 'farads') >= 4.6e-4, auto: [['prop', 'c1', 'farads', 4.7e-4], ['wait', 600]] },
      { t: 'ask', title: '充到 63% 需要多久？', text: '这个时间叫“时间常数”，等于 电阻 × 电容。1 kΩ 配 100 µF 是多少？', options: ['1 毫秒', '100 毫秒', '1 秒'], a: 1, why: '1000 × 0.0001 = 0.1 秒。电源旁边常放电容，就是靠它在电压突然下跌时放出存货来顶一下。' },
    ],
    real: ['电解电容接反会鼓包甚至爆开，插之前看清白条。', '芯片电源脚旁边那颗小小的 0.1 µF 电容叫去耦电容，自己画板子时一定要放。'],
  },
  {
    id: 'fan', title: '四两拨千斤的风扇', blurb: '用 MOS 管让小小的引脚指挥大电流。', nodes: ['transistor', 'pwm', 'power'], board: 'uno', min: 12, code: FAN,
    parts: [uno, M('bat', 'battery', 0, -12, { kind: 'aa4' }), M('motor', 'motor', 16, -12, { skin: 'fan' }), M('q1', 'nmos', 14, 5, {}), R('rg', 9, 4, 220, 5), V('d1', 'diode', 15, 3, 18, 3), M('pot', 'pot', 3, 12, { pos: 60, ohms: 10000 })],
    steps: [
      { t: 'wire', links: [['uno.9', 'rg.a'], ['q1.s', 'uno.GND']], title: '控制端', text: '9 号引脚经过 220 Ω 接到 MOS 管的栅极 G。源极 S 接 GND。' },
      { t: 'wire', links: [['motor.n', 'q1.d'], ['motor.p', 'bat.p'], ['d1.k', 'bat.p']], title: '动力端', text: '电流从电池正极出发，穿过马达，再经过 MOS 管的 D 到 S 流走。二极管并在马达两端，银环朝电池正极，吸收断电时的反向高压。' },
      { t: 'wire', links: [['bat.n', 'uno.GND']], title: '共地', text: '电池负极和 UNO 的 GND 连在一起。两个电源必须有共同的零点，否则控制信号没有意义。' },
      { t: 'wire', links: [['uno.5V', 'pot.1'], ['uno.GND', 'pot.2'], ['uno.A0', 'pot.w']], title: '接调速旋钮', text: '和读旋钮的实验一样。' },
      { t: 'check', title: '拧旋钮，调风速', text: '让风扇飞快转起来，再慢慢停下。', check: x => { const w = Math.abs(x.st('motor').w ?? 0); if (w > 250) x.mem.f = 1; if (x.mem.f && w < 60) return true; return false }, auto: [['prop', 'pot', 'pos', 0], ['wait', 1200], ['prop', 'pot', 'pos', 100], ['wait', 1600]] },
      { t: 'ask', title: '为什么不能把马达直接接在引脚上？', text: '这是新手烧板子的头号原因。', options: ['引脚电压不够高', '马达要几百毫安，引脚最多安全输出约 20 毫安', '马达会干扰程序'], a: 1, why: '引脚是“发号施令的”，不是“出力气的”。灯带、水泵、电磁锁都是同一个套路：引脚 → MOS 管 → 独立电源。' },
    ],
    real: ['选“逻辑电平”MOS 管，例如 IRLZ44N、AO3400。普通的 IRF540 用 5V 打不透，会发烫。', '最好再在 G 和 S 之间并一个 10 kΩ，保证开机瞬间是关着的。'],
  },
  {
    id: 'radar', title: '倒车雷达', blurb: '听回声算距离，越近叫得越急。', nodes: ['ultrasonic', 'buzzer', 'serial'], board: 'uno', min: 10, code: RADAR,
    parts: [uno, M('sr', 'ultrasonic', 2, -11, { cm: 80 }), M('bz', 'buzzer', 18, 5, {})],
    steps: [
      { t: 'wire', links: [['uno.5V', 'sr.vcc'], ['uno.GND', 'sr.gnd'], ['uno.7', 'sr.trig'], ['uno.6', 'sr.echo']], title: '接超声波模块', text: 'TRIG 接 7，用来“喊”；ECHO 接 6，用来“听”。' },
      { t: 'wire', links: [['uno.5', 'bz.p'], ['bz.n', 'uno.GND']], title: '接蜂鸣器', text: '正极接 5，负极接 GND。' },
      { t: 'check', title: '拖动障碍物', text: '通电后，把模块前面的粉色挡板拖近到 10 厘米以内。', tab: 'serial', check: x => { const c = +(x.sim.watch().find(v => v.name === 'cm')?.value ?? 999); return c > 2 && c < 11 && x.sim.buzzHz(x.id('bz')) > 0 }, auto: [['prop', 'sr', 'cm', 8], ['wait', 900]] },
      { t: 'ask', title: '为什么要除以 2？', text: '距离 = 时间 × 声速 ÷ 2', options: ['因为有两个探头', '声音是去了又回来，走了两倍的路', '为了减小误差'], a: 1, why: '回声时间包含了去程和回程。声速在 20°C 时约 343 米每秒，也就是每微秒 0.0343 厘米。' },
    ],
    real: ['HC-SR04 对毛绒、斜面的东西不灵，2 厘米以内是盲区。', '接到 ESP32 时，ECHO 输出 5V，要用两个电阻分压后再接。'],
  },
  {
    id: 'servo', title: '指哪儿转哪儿', blurb: '舵机：机械臂、机器人、自动门的关节。', nodes: ['servo', 'pwm', 'power'], board: 'uno', min: 7, code: SERVO, libs: ['Servo（内置）'],
    parts: [uno, M('sv', 'servo', 16, -13, {}), M('pot', 'pot', 5, 4, { pos: 50, ohms: 10000 })],
    steps: [
      { t: 'wire', links: [['uno.5V', 'sv.vcc'], ['uno.GND', 'sv.gnd'], ['uno.9', 'sv.sig']], title: '接舵机', text: '红线 5V，棕线 GND，橙线是信号，接 9。' },
      { t: 'wire', links: [['uno.5V', 'pot.1'], ['uno.GND', 'pot.2'], ['uno.A0', 'pot.w']], title: '接旋钮', text: '左右脚接 5V 和 GND，中间接 A0。' },
      { t: 'check', title: '从 0° 转到 180°', text: '拖动旋钮，让舵机两头都到过。', check: x => { const a = x.st('sv').angle ?? 90; if (a < 15) x.mem.lo = 1; if (a > 165) x.mem.hi = 1; return x.mem.lo && x.mem.hi }, auto: [['prop', 'pot', 'pos', 0], ['wait', 900], ['prop', 'pot', 'pos', 100], ['wait', 1200]] },
      { t: 'check', title: '让它自己来回摆', text: '用 for 循环从 0 数到 180，再数回来。这就是风扇摇头的原理。', answer: SERVO_SWEEP, auto: [['code', 'answer'], ['wait', 3600]], check: x => { const a = x.st('sv').angle ?? 90; if (x.code.includes('analogRead')) return false; if (a < 20) x.mem.lo = 1; if (a > 160) x.mem.hi = 1; return x.mem.lo && x.mem.hi } },
    ],
    real: ['一个小舵机还能用 USB 带，两个以上就要独立 5V 电源，并且共地。', '不要用手硬掰舵机的摆臂，里面的塑料齿轮会崩。'],
  },
  {
    id: 'stepper', title: '走准每一步', blurb: '步进电机：不用看，数着步子就知道自己在哪。', nodes: ['servo', 'transistor'], board: 'uno', min: 10, code: STEP_COILS, libs: ['Stepper'],
    parts: [uno, M('sm', 'stepper', 7, -13, { jam: false })],
    steps: [
      { t: 'wire', links: [['uno.5V', 'sm.vcc'], ['uno.GND', 'sm.gnd']], title: '先给驱动板供电', text: '电机的线圈吃电多，引脚带不动。力气从 5V 来，中间那块驱动板替引脚开关。' },
      { t: 'wire', links: [['uno.8', 'sm.in1'], ['uno.9', 'sm.in2'], ['uno.10', 'sm.in3'], ['uno.11', 'sm.in4']], title: '接四根信号线', text: '8、9、10、11 依次接 IN1 到 IN4。顺序不能乱，乱了它只会发抖。' },
      { t: 'check', title: '看四颗小灯轮流亮', text: '通电。亮的是正在通电的那组线圈。转轴几乎看不出动，因为里面有一组 64 倍的减速齿轮。', auto: [['wait', 2400]], check: x => { (x.st('sm').coil ?? []).forEach((c: number, i: number) => { if (c) x.mem[i] = 1 }); return !!(x.mem[0] && x.mem[1] && x.mem[2] && x.mem[3]) } },
      { t: 'check', title: '让它真的转起来', text: '把 `gap` 改成 2，重新通电。再试试改成 1：太快了，磁铁跟不上，它就停在原地抖。', answer: STEP_COILS.replace('gap = 400; ', 'gap = 2;   '), auto: [['code', 'answer'], ['wait', 1200]], check: x => (x.st('sm').rate ?? 0) > 350 && !x.st('sm').lost },
      { t: 'check', title: '每次正好四分之一圈', text: '换成 Stepper 库，一次走 512 步，停一停，再走。看指针是不是每次都停在大刻度上。', answer: STEP_QUARTER, auto: [['code', 'answer'], ['wait', 2600]], check: x => { const s = x.st('sm'), p = s.pos ?? 0; return s.still > 0.4 && p > 500 && Math.abs(p - Math.round(p / 512) * 512) < 3 && !s.lost } },
      { t: 'check', title: '挡住它，再松开', text: '点选电机，把转轴改成“用手挡住”，等它走一次，再改回来。看看指针还停不停在大刻度上。', auto: [['prop', 'sm', 'jam', true], ['wait', 2200], ['prop', 'sm', 'jam', false], ['wait', 2600]], check: x => { const s = x.st('sm'); return !x.prop('sm', 'jam') && Math.abs(s.lost ?? 0) >= 4 && s.still > 0.3 } },
      { t: 'ask', title: '丢了步，它自己知道吗？', text: '打印机每次开机，都要先响几声，把喷头推到最边上。', options: ['知道，它会自己补回来', '不知道，所以开机要先退到尽头，碰到开关再从零数起', '不知道，但是误差会自己消失'], a: 1, why: '步进电机只管数步子，没有眼睛。退到尽头、碰到限位开关、从零数起，这叫回零。' },
    ],
    real: ['套件里的插头只能朝一个方向插，电机直接插在驱动板上就行，不用管五根线的颜色。', '齿轮的真实减速比略小于 64，走一整圈其实是 2038 步左右。转很多圈又要很准，就每转一圈回一次零。', '它停着也在吃电，会发烫。不需要它使劲时，把四个引脚都写成 LOW。', 'ESP32 上驱动板的 ＋ 接 VIN（5V），信号线可以直接接 GPIO，避开 12、15 这类启动引脚。'],
  },
  {
    id: 'station', title: '桌面气象站', blurb: '一个传感器加一块屏幕，做出第一个像样的作品。', nodes: ['dht', 'i2c', 'oled'], board: 'uno', min: 12, code: WEATHER, libs: ['DHT sensor library', 'Adafruit SSD1306', 'Adafruit GFX Library'],
    parts: [uno, M('dht', 'dht', 4, -12, { temp: 24, hum: 55 }), M('oled', 'oled', 15, -14, { addr: 0x3c })],
    steps: [
      { t: 'wire', links: [['uno.5V', 'dht.vcc'], ['uno.GND', 'dht.gnd'], ['uno.4', 'dht.data']], title: '接温湿度传感器', text: '数据线接 4 号引脚。' },
      { t: 'wire', links: [['uno.5V', 'oled.vcc'], ['uno.GND', 'oled.gnd'], ['uno.A5', 'oled.scl'], ['uno.A4', 'oled.sda']], title: '接屏幕', text: 'I²C 只要两根信号线：UNO 上 SDA 是 A4，SCL 是 A5。这两根线上还能再挂几十个别的设备。' },
      { t: 'check', title: '屏幕亮了', text: '通电，等一秒。', check: x => oledOn(x), auto: [['wait', 1200]] },
      { t: 'check', title: '给传感器哈口气', text: '点选传感器，把湿度调到 85% 以上，看屏幕跟着变。', check: x => +(x.sim.watch().find(v => v.name === 'h')?.value ?? 0) >= 85, auto: [['prop', 'dht', 'hum', 90], ['wait', 1300]] },
      { t: 'ask', title: '读到 nan 是什么意思？', text: '真实项目里你一定会遇到它。', options: ['温度太低了', '没读到数据，通常是接线、供电或引脚号不对', '屏幕坏了'], a: 1, why: 'nan 是 “not a number”。先查线，再查代码里的引脚号，最后查传感器型号（DHT11 还是 DHT22）。' },
    ],
    real: ['在 Arduino IDE 的“库管理器”里搜索并安装上面列出的库。', 'DHT22 每 2 秒才能读一次，读太快会得到旧数据。', '屏幕不亮时先跑一遍“I²C 扫描器”程序，确认地址是 0x3C 还是 0x3D。'],
  },
  {
    id: 'rainbow', title: '流动的彩虹', blurb: '一根数据线，控制每一颗灯的颜色。', nodes: ['neopixel', 'power'], board: 'uno', min: 7, code: RAINBOW, libs: ['Adafruit NeoPixel'],
    parts: [uno, M('px', 'neopixel', 9, -8, { count: 8 })],
    steps: [
      { t: 'wire', links: [['uno.5V', 'px.vcc'], ['uno.GND', 'px.gnd'], ['uno.6', 'px.din']], title: '三根线', text: '5V、GND，再加一根数据线 DIN 接 6。' },
      { t: 'check', title: '彩虹流起来', text: '通电。ColorHSV 的第一个数是色相，从 0 转到 65535 就是一圈彩虹。', check: x => new Set((x.st('px').px ?? []).filter((v: number) => v)).size >= 6, auto: [['wait', 500]] },
      { t: 'check', title: '改成一颗白光来回跑', text: '每次先 clear()，只点亮第 i 颗，show()，等一小会儿。', auto: [['code', 'answer'], ['wait', 900]], answer: `#include <Adafruit_NeoPixel.h>

Adafruit_NeoPixel strip(8, 6, NEO_GRB + NEO_KHZ800);

void show(int i) {
  strip.clear();
  strip.setPixelColor(i, strip.Color(255, 255, 255));
  strip.show();
  delay(60);
}

void setup() {
  strip.begin();
  strip.setBrightness(80);
}

void loop() {
  for (int i = 0; i < 8; i++) show(i);
  for (int i = 6; i > 0; i--) show(i);
}
`, check: x => { const p = (x.st('px').px ?? []) as number[], on = p.map((v, i) => (v ? i : -1)).filter(i => i >= 0); if (on.length !== 1) return false; (x.mem.s ??= new Set()).add(on[0]); return x.mem.s.size >= 6 } },
      { t: 'ask', title: '100 颗灯全白要多大电流？', text: '每颗全白约 60 毫安。', options: ['0.6 A', '6 A', '60 A'], a: 1, why: '100 × 0.06 = 6 安培，USB 口远远带不动。长灯带要用专门的 5V 电源，并把亮度调低。' },
    ],
    real: ['数据线上串一个 330 Ω 电阻，电源两端并一个 1000 µF 电容，灯珠会更长寿。', '先接 GND，再接数据线；拆的时候反过来。'],
  },
  {
    id: 'reflex', title: '反应力测试', blurb: '用中断捕捉按下的那一瞬间。', nodes: ['interrupt', 'digital-in', 'millis'], board: 'uno', min: 8, code: REFLEX,
    parts: [uno, M('btn', 'button', 6, 7, { bounce: true }), R('r1', 14, 5, 220), L('led1', 18, 6, 'green')],
    steps: [
      { t: 'wire', links: [['uno.2', 'btn.a'], ['btn.b', 'uno.GND'], ['uno.8', 'r1.a'], ['led1.k', 'uno.GND']], title: '接按键和灯', text: '按键必须接 2 或 3：UNO 只有这两个引脚支持外部中断。' },
      { t: 'check', title: '灯亮就按', text: '通电，盯住绿灯。亮的一瞬间按下按键，成绩会打印在串口里。', tab: 'serial', check: x => /\d+ ms, best/.test(x.serial), auto: [['wait', 3300], ['press', 'btn', 150], ['wait', 300]] },
      { t: 'ask', title: '中断和“一直读引脚”有什么不同？', text: '想想门铃和每分钟去门口看一眼。', options: ['中断更省内存', '中断由硬件盯着，事情一发生就立刻插队处理', '中断不会抖动'], a: 1, why: '所以它适合捕捉很短的信号，比如编码器、脉冲流量计。中断函数要尽量短：改个变量就走，不要在里面 delay 或打印。' },
    ],
    real: ['普通人的反应时间大约 200 到 280 毫秒。低于 100 毫秒多半是提前按了。'],
  },
  {
    id: 'esp-hello', title: '认识 ESP32', blurb: '同样的代码，换一颗自带 WiFi 的芯片。', nodes: ['esp32', 'gpio', 'level'], board: 'esp32', min: 7, code: ESP_BLINK,
    parts: [esp, R('r1', 8, 5, 220), L('led1', 12, 6, 'blue')],
    steps: [
      { t: 'wire', links: [['esp.25', 'r1.a'], ['led1.k', 'esp.GND']], title: '接灯到 GPIO 25', text: '把鼠标放在引脚上，会提示它有没有特殊用途。标成橙色的引脚要多留心。' },
      { t: 'check', title: '通电', text: '注意看：引脚输出的是 3.3V，不是 5V。', check: x => near(x.period('led1'), 0.6, 0.08), auto: [['wait', 1800]] },
      { t: 'check', title: '踩一次坑：把引脚改成 34', text: '把代码里的 LED = 25 改成 34，再运行。电路医生会告诉你为什么不亮。', answer: ESP_BLINK.replace('LED = 25', 'LED = 34'), auto: [['code', 'answer'], ['wait', 500]], check: x => x.sim.alerts.has('inonly34') },
      { t: 'ask', title: '哪组引脚可以放心用？', text: '经典 ESP32 开发板上。', options: ['6、7、8、9、10、11', '34、35、36、39 当输出', '25、26、27、32、33'], a: 2, why: '6–11 连着闪存，碰了就死机。34–39 只能输入。12 在开机时不能被拉高。25、26、27、32、33 又能进又能出，没有陷阱。' },
    ],
    real: ['在 IDE 的“开发板管理器”里安装 esp32 by Espressif Systems，开发板选 ESP32 Dev Module。', '上传时一直显示 Connecting…，按住板上的 BOOT 键，直到开始写入再松开。', '电脑找不到端口，多半缺 CP2102 或 CH340 驱动，或者用了只能充电的线。'],
  },
  {
    id: 'wifi', title: '第一次联网', blurb: '填上名字和密码，看它拿到自己的 IP。', nodes: ['wifi', 'esp32', 'serial'], board: 'esp32', min: 6, code: WIFI,
    parts: [esp],
    steps: [
      { t: 'check', title: '先原样运行一次', text: '名字和密码是假的，当然会失败。看看失败时串口说了什么。', tab: 'serial', check: x => x.serial.includes('Failed') || x.serial.includes('IP:'), auto: [['wait', 8600]] },
      { t: 'check', title: '填上正确的名字和密码', text: '沙盒路由器：Synapse-Lab，密码 12345678。改完点“重新运行”，板上的 WiFi 标志会变亮。', tab: 'serial', answer: WIFI_OK, auto: [['code', 'answer'], ['wait', 2600]], check: x => x.sim.net.up(x.sim.time * 1e6) },
      { t: 'check', title: '再踩一次坑：5G', text: '把名字改成 Synapse-Lab-5G 试试。这是真实世界里连不上网的第一大原因。', tab: 'serial', answer: WIFI_OK.replace('"Synapse-Lab"', '"Synapse-Lab-5G"'), auto: [['code', 'answer'], ['wait', 1000]], check: x => x.sim.alerts.has('wifi-5g') },
      { t: 'ask', title: 'IP 地址是干什么的？', text: '串口里打印的 192.168.4.23。', options: ['路由器的密码', '同一个网络里别的设备找到它的门牌号', 'ESP32 的序列号'], a: 1, why: '下一个实验里，手机就用这个门牌号来访问 ESP32。它由路由器分配，重启后可能会变。' },
    ],
    real: ['不要把写着家里 WiFi 密码的代码传到公开的地方。', '手机开热点时，把“最大兼容性”打开，它才会用 2.4 GHz。'],
  },
  {
    id: 'web-lamp', title: '用手机开灯', blurb: 'ESP32 自己就是一个网站，点链接就能控制硬件。', nodes: ['webserver', 'wifi', 'gpio'], board: 'esp32', min: 12, code: WEB,
    parts: [esp, R('r1', 8, 5, 220), L('led1', 12, 6, 'yellow')],
    steps: [
      { t: 'wire', links: [['esp.25', 'r1.a'], ['led1.k', 'esp.GND']], title: '接灯到 GPIO 25', text: '两根线。' },
      { t: 'check', title: '用手机打开它的网页', text: '通电，等 WiFi 连上，再到“手机”里点“打开”。', tab: 'phone', check: x => x.sim.net.server?.up && !!x.sim.net.server.cur, auto: [['wait', 2400], ['phone', '/'], ['wait', 300]] },
      { t: 'check', title: '点 Turn on', text: '从手机到面包板，你刚刚走通了物联网的全程。', tab: 'phone', check: x => lit(x, 'led1'), auto: [['phone', '/on'], ['wait', 300]] },
      { t: 'check', title: '升级成调光滑块', text: '网页里放一个滑块，提交到 /set?v=数值；ESP32 用 server.arg("v") 取出来，再 analogWrite。', tab: 'phone', answer: WEB_DIM, auto: [['code', 'answer'], ['wait', 2400], ['phone', '/set?v=60'], ['wait', 300]], check: x => { const i = x.st('led1').iAvg ?? 0; return x.code.includes('analogWrite') && i > 0.0003 && i < 0.0045 } },
      { t: 'ask', title: '为什么 loop 里不能写 delay(5000)？', text: 'loop() 里只有一句 server.handleClient()。', options: ['会让灯变暗', '睡着的 5 秒里没人应答，手机会一直转圈', '会断开 WiFi'], a: 1, why: 'handleClient 就像前台接待。它每圈 loop 都要露面，网页才会秒开。' },
    ],
    real: ['手机必须和 ESP32 连着同一个 WiFi。', '这个网页没有密码，只适合在自己家的局域网里用，不要映射到公网。'],
  },
  {
    id: 'cloud', title: '屏幕上的天气', blurb: '向网上的接口要数据，解析 JSON，画到屏幕上。', nodes: ['http', 'oled', 'wifi'], board: 'esp32', min: 12, code: CLOUD, libs: ['ArduinoJson', 'Adafruit SSD1306', 'Adafruit GFX Library'],
    parts: [esp, M('oled', 'oled', 4, -14, { addr: 0x3c }), R('r1', 20, 5, 220), L('led1', 24, 6, 'blue')],
    steps: [
      { t: 'wire', links: [['esp.3V3', 'oled.vcc'], ['esp.GND', 'oled.gnd'], ['esp.22', 'oled.scl'], ['esp.21', 'oled.sda']], title: '接屏幕', text: 'ESP32 默认的 I²C 引脚：SDA 是 21，SCL 是 22。' },
      { t: 'wire', links: [['esp.25', 'r1.a'], ['led1.k', 'esp.GND']], title: '接雨天提示灯', text: 'GPIO 25。' },
      { t: 'check', title: '拿到天气', text: '通电等两三秒。到“手机 → 云接口”里能看到每次请求和返回的 JSON。', tab: 'phone', check: x => oledOn(x), auto: [['wait', 2800]] },
      { t: 'check', title: '让老天下场雨', text: '在“云接口”里把天气改成下雨，等下一次请求，蓝灯会亮。', tab: 'phone', check: x => lit(x, 'led1'), auto: [['sub', 'weather', 'rain'], ['wait', 3600]] },
      { t: 'ask', title: 'HTTP 返回 404 说明什么？', text: '学会看状态码，能省很多时间。', options: ['WiFi 没连上', '服务器在，但网址写错了，没有这个页面', '服务器坏了'], a: 1, why: '200 成功，401/403 没权限（密钥不对），404 地址不对，5xx 是对方服务器的问题，负数表示根本没连上。' },
    ],
    real: ['真实的天气接口大多是 https。ESP32 核心 4.0 起，不配置证书就会直接拒绝：在 begin() 前加一行 http.useBuiltinCACertBundle()，并先用 configTime() 对时。只是临时调试，才用 setInsecure()。', '密钥单独放在 secrets.h 里，不要跟代码一起公开。'],
  },
  {
    id: 'mqtt', title: '接入智能家居', blurb: 'MQTT：发布与订阅，设备之间不必互相认识。', nodes: ['mqtt', 'wifi', 'dht'], board: 'esp32', min: 12, code: MQTT, libs: ['PubSubClient', 'DHT sensor library'],
    parts: [esp, M('dht', 'dht', 4, -12, { temp: 24, hum: 55 }), R('r1', 14, 5, 220), L('lamp', 18, 6, 'white')],
    steps: [
      { t: 'wire', links: [['esp.3V3', 'dht.vcc'], ['esp.GND', 'dht.gnd'], ['esp.27', 'dht.data'], ['esp.25', 'r1.a'], ['lamp.k', 'esp.GND']], title: '接传感器和灯', text: '温湿度数据接 27，灯接 25。' },
      { t: 'check', title: '看它自己汇报', text: '通电，到“手机 → MQTT”里看：home/temp 每 2 秒更新一次。', tab: 'phone', check: x => x.sim.net.mqtt.log.some(m => m.topic === 'home/temp' && m.from === 'device'), auto: [['wait', 4400]] },
      { t: 'check', title: '远程开灯', text: '向主题 home/lamp 发布 ON。板子订阅了这个主题，会立刻收到。', tab: 'phone', check: x => lit(x, 'lamp'), auto: [['mqtt', 'home/lamp', 'ON'], ['wait', 300]] },
      { t: 'ask', title: '发布者需要知道谁在听吗？', text: '这是 MQTT 最妙的地方。', options: ['需要，要写上对方的 IP', '不需要，只管往主题上发，服务器负责转交', '需要先互相配对'], a: 1, why: '所以加一个新设备，不用改任何旧代码。Home Assistant、很多工业设备都用这套办法。' },
    ],
    real: ['家里可以用树莓派或 NAS 跑 Mosquitto 当服务器，再接 Home Assistant。', '如果只想接入智能家居，不想写代码，可以试试 ESPHome：用几行配置就能完成同样的事。'],
  },
  {
    id: 'tasks', title: '两个核心一起干活', blurb: '慢活儿归慢活儿，灯照样闪得稳。', nodes: ['rtos', 'millis', 'esp32'], board: 'esp32', min: 8, code: TASK_BAD,
    parts: [esp, R('r1', 8, 5, 220), L('led1', 12, 6, 'green')],
    steps: [
      { t: 'wire', links: [['esp.25', 'r1.a'], ['led1.k', 'esp.GND']], title: '接灯', text: 'GPIO 25。' },
      { t: 'check', title: '看它一卡一卡的', text: '每闪一下就停 1.5 秒，因为 loop 被慢活儿堵住了。', check: x => x.period('led1') > 1.2, auto: [['wait', 4200]] },
      { t: 'check', title: '把闪灯搬进独立的任务', text: 'ESP32 自带 FreeRTOS，可以同时跑很多个任务。创建一个闪灯任务，放到 0 号核心。', answer: TASK_GOOD, auto: [['code', 'answer'], ['wait', 2600]], check: x => near(x.period('led1'), 0.2, 0.03) && x.serial.includes('working') },
      { t: 'ask', title: '任务里为什么用 vTaskDelay？', text: '而不是写一个空循环去耗时间。', options: ['它更精确', '它会让出处理器，别的任务才能运行', '没区别'], a: 1, why: '死循环不让出处理器，看门狗会认为程序卡死，强制重启。日志里会出现 Task watchdog got triggered。' },
    ],
    real: ['两个任务读写同一个变量时要用互斥锁或队列，否则偶尔会读到写了一半的数据。'],
  },
  {
    id: 'sleep', title: '一节电池用一年', blurb: '深度睡眠：物联网设备省电的秘密。', nodes: ['sleep', 'power', 'dht'], board: 'esp32', min: 9, code: SLEEP_BAD, libs: ['DHT sensor library'],
    parts: [esp, M('dht', 'dht', 12, -12, { temp: 24, hum: 55 })],
    steps: [
      { t: 'wire', links: [['esp.3V3', 'dht.vcc'], ['esp.GND', 'dht.gnd'], ['esp.27', 'dht.data']], title: '接传感器', text: '数据线接 27。' },
      { t: 'check', title: '记下现在的耗电', text: '通电，看台面左上角的整板电流。它一直醒着，大约几十毫安。', check: x => x.sim.time > 1.5 && x.sim.mA > 25, auto: [['wait', 2000]] },
      { t: 'check', title: '改成睡醒干活', text: '量完就 esp_deep_sleep_start()，用定时器 3 秒后叫醒。留意：每次醒来都从 setup() 重新开始，普通变量会清零。', answer: SLEEP_GOOD, auto: [['code', 'answer'], ['wait', 7600]], check: x => x.sim.boots >= 3 && x.serial.includes('#') },
      { t: 'ask', title: '能撑多久？', text: '2000 mAh 电池。每 10 分钟醒 2 秒、耗 80 mA，睡着时 0.05 mA。平均电流大约多少？', options: ['约 40 mA，两天', '约 0.32 mA，大半年', '约 0.05 mA，四年多'], a: 1, why: '醒着的时间只占 2/600，80 × 2/600 ≈ 0.27，再加上睡眠的 0.05，约 0.32 mA。2000 ÷ 0.32 ≈ 6250 小时，约 260 天。' },
    ],
    real: ['普通开发板上的电源灯和稳压芯片会一直耗几毫安。想真正省电，选标明“低功耗”的板子。', '模拟器里的睡眠电流是理想值，实际以万用表串进去测到的为准。'],
  },
  {
    id: 'plant', title: '会自己浇水的花盆', blurb: '传感、判断、执行：一个完整的闭环系统。', nodes: ['project', 'transistor', 'adc', 'power', 'state'], board: 'esp32', min: 15, code: PLANT, world: { soil: true },
    parts: [esp, M('soil', 'soil', 2, -14, { wet: 24 }), M('bat', 'battery', 10, -12, { kind: 'aa4' }), M('pump', 'motor', 23, -12, { skin: 'pump' }), M('q1', 'nmos', 14, 5, {}), R('rg', 9, 4, 220, 5), V('d1', 'diode', 15, 3, 18, 3)],
    steps: [
      { t: 'wire', links: [['esp.3V3', 'soil.vcc'], ['esp.GND', 'soil.gnd'], ['esp.34', 'soil.ao']], title: '传感：土有多干', text: '模拟输出接 GPIO 34。它只能输入，正好用来读传感器。' },
      { t: 'wire', links: [['esp.26', 'rg.a'], ['q1.s', 'esp.GND'], ['pump.n', 'q1.d'], ['pump.p', 'bat.p'], ['d1.k', 'bat.p'], ['bat.n', 'esp.GND']], title: '执行：水泵', text: '和风扇实验同一个套路：引脚 → MOS 管 → 独立电池，别忘了二极管和共地。' },
      { t: 'check', title: '看它自己照顾花', text: '通电。土太干，水泵会启动；浇到 60% 自动停下。', tab: 'serial', check: x => { if ((x.st('pump').w ?? 0) > 60) x.mem.on = 1; return x.mem.on && x.prop('soil', 'wet') > 55 && (x.st('pump').w ?? 0) < 30 }, auto: [['wait', 5500]] },
      { t: 'ask', title: '为什么要两个门槛？', text: '低于 30 才开，高于 60 才关。', options: ['为了多浇点水', '只用一个门槛，读数在边界抖动时水泵会疯狂开关', '传感器有两个量程'], a: 1, why: '这叫“迟滞”。空调、冰箱、热水器都这么做：18 度停、20 度开，而不是恰好 19 度来回跳。' },
    ],
    real: ['选“电容式”土壤传感器。便宜的两根金属叉子会电解生锈，几周就坏。', '水和电分开放：板子要高于水面，水管出口做个弯，避免虹吸把水桶吸干。', '加一个保险：水泵单次最多开 10 秒，传感器坏了也不会淹了家。'],
  },
  {
    id: 'clap', title: '拍拍手，灯就亮', blurb: '数字麦克风：把声音变成一串数字，再从里面认出掌声。', nodes: ['adc', 'aiot'], board: 'esp32', min: 12, code: CLAP,
    parts: [esp, M('mic', 'mic', 10, -13, { src: 'quiet' }), R('r1', 20, 5, 220), L('led1', 24, 6, 'yellow')],
    steps: [
      { t: 'wire', links: [['esp.3V3', 'mic.vcc'], ['esp.GND', 'mic.gnd'], ['esp.GND', 'mic.lr']], title: '给它通电，再告诉它站哪边', text: '只能接 3.3V。L/R 接 GND，意思是“我在左声道说话”。一对麦克风可以共用三根线，靠的就是这只脚。' },
      { t: 'wire', links: [['esp.18', 'mic.sck'], ['esp.19', 'mic.ws'], ['esp.21', 'mic.sd']], title: '接三根信号线', text: 'SCK 打拍子，WS 换左右，SD 送数字。' },
      { t: 'wire', links: [['esp.4', 'r1.a'], ['led1.k', 'esp.GND']], title: '接一盏灯', text: 'GPIO 4，两根线。' },
      { t: 'check', title: '看看它听见了多少', text: '通电，点选麦克风，把周围换成“有人说话”。串口里会跳出响度，灯也跟着乱闪。', tab: 'serial', auto: [['wait', 700], ['prop', 'mic', 'src', 'talk'], ['wait', 2600]], check: x => x.st('mic').read > 0 && x.prop('mic', 'src') !== 'quiet' && /\b([3-9]\d\d|\d{4,})\b/.test(x.serial.slice(-600)) },
      { t: 'check', title: '拍一下手', text: '把周围改回“很安静”，再点“拍一下手”，让灯亮起来。想来真的，就换成“电脑的麦克风”，对着电脑拍手。声音只在这个页面里用，不会上传。', auto: [['prop', 'mic', 'src', 'quiet'], ['wait', 500], ['press', 'mic', 60], ['wait', 500], ['press', 'mic', 60], ['wait', 500]], check: x => { const s = x.st('mic'), m = x.mem; if (x.prop('mic', 'src') === 'talk') { m.c = undefined; return false } m.c ??= s.claps; return lit(x, 'led1') && (s.claps > m.c || (x.prop('mic', 'src') === 'live' && s.read > 0)) } },
      { t: 'check', title: '别让说话声骗了它', text: '再换回“有人说话”。把 `limit` 调大，重新通电，直到说话时灯不动，一拍手才变。', answer: CLAP.replace('limit = 400; ', 'limit = 3000;'), auto: [['code', 'answer'], ['prop', 'mic', 'src', 'talk'], ['wait', 4200], ['press', 'mic', 60], ['wait', 600]], check: x => {
        const m = x.mem, s = x.st('mic'), on = lit(x, 'led1'), t = x.sim.time
        if (x.prop('mic', 'src') !== 'talk') { m.t0 = undefined; return false }
        if (m.t0 === undefined || (on !== m.on && s.claps === m.c)) { m.t0 = t; m.c = s.claps }
        if (s.claps !== m.c && on !== m.on && t - m.t0 > 3) return true
        if (s.claps !== m.c && t - s.clapAt > 0.4) m.c = s.claps
        m.on = on; return false
      } },
      { t: 'ask', title: '每秒要量多少次？', text: '人说话时，最细的声音每秒大约晃 8000 个来回。', options: ['8000 次', '16000 次', '越少越好，省内存'], a: 1, why: '每个来回，至少要量两次：一次在高处，一次在低处。所以是两倍，这也是代码里写 16000 的原因。' },
    ],
    real: ['INMP441 最多只能承受 3.63V，接到 5V 会烧。', '板子上有个小圆孔，声音从那里进去，别用胶带或热熔胶堵住。', '读出来全是 0，先查 L/R 有没有接 GND，再查 SCK 和 WS 有没有接反。', '`ESP_I2S.h` 是 ESP32 核心 3.0 起自带的。老教程里的 `driver/i2s.h`，写法不一样。', '它听见的，用完就丢。真要存下来或者往外送，先让在场的人知道。'],
  },
  {
    id: 'eye', title: '让板子睁开眼睛', blurb: '一只摄像头：先看出动静，再把照片送到手机上。', nodes: ['aiot', 'esp32', 'webserver'], board: 'esp32', min: 15, code: EYE_LOOK,
    parts: [{ ...esp, props: { usb: true, cam: true } }, M('cam', 'camera', -14, 5, { seat: false, view: 'hall' }), R('r1', 12, 5, 220), L('led1', 16, 6, 'green')],
    steps: [
      { t: 'check', title: '把排线插紧', text: '先通电，串口会报 `0x105`，意思是找不到摄像头。这是最常见的一个错。断开电，点选摄像头，把排线改成“插好了”，再通电。', tab: 'serial', auto: [['prop', 'cam', 'seat', true], ['wait', 3200]], check: x => !!x.st('cam').on },
      { t: 'wire', links: [['esp.32', 'r1.a'], ['led1.k', 'esp.GND']], title: '接一盏灯', text: '摄像头占了 14 个引脚，剩下能放心用的只有 13、32 和 33。灯接在 32。' },
      { t: 'check', title: '画面一动，灯就亮', text: '通电，把镜头前换成“猫走过”。代码每次看 300 个点，和上一眼比，变了的多，就是有动静。再试试“关了灯”，看它会不会看错。', auto: [['wait', 1200], ['prop', 'cam', 'view', 'cat'], ['wait', 5000]], check: x => x.prop('cam', 'view') !== 'hall' && x.prop('cam', 'view') !== 'dark' && (x.st('cam').shots ?? 0) > 6 && lit(x, 'led1') },
      { t: 'check', title: '把照片送到手机上', text: '换成网页版的代码，通电，等 WiFi 连上，再到“手机”里点“打开”。', tab: 'phone', answer: EYE_WEB, auto: [['code', 'answer'], ['wait', 3400], ['phone', '/photo'], ['wait', 500]], check: x => (x.st('cam').sent ?? 0) > 0 },
      { t: 'check', title: '看清门牌', text: '门上有个门牌，现在糊成一团。把 `FRAMESIZE_QQVGA` 改成 `FRAMESIZE_VGA`，也就是 640×480，重新通电，再拍一张。点照片可以放大。', tab: 'phone', answer: EYE_WEB.replace('FRAMESIZE_QQVGA)) delay(2000);   // 160×120', 'FRAMESIZE_VGA)) delay(2000);     // 640×480'), auto: [['code', 'answer'], ['wait', 3400], ['phone', '/photo'], ['wait', 700]], check: x => (x.st('cam').sentW ?? 0) >= 640 },
      { t: 'ask', title: '门牌上写的是几号？', text: '放大你刚拍的那张照片。', options: ['302', '308', '368'], a: 1, why: '160×120 的照片里，一个数字只有三个格子高，再放大也看不清。格子够多，细节才留得下来。' },
      { t: 'ask', title: '那为什么不每次都用最大的？', text: 'OV2640 最大能拍 1600×1200。', options: ['会把镜头用坏', '一张要六倍的格子，拍得慢，传得也慢', '手机显示不了'], a: 1, why: '够用就好。看有没有动静，160×120 就够；要认出是谁，640×480 也够了。' },
    ],
    real: ['要买带摄像头座、带 PSRAM 的板子。这里的引脚表来自 ESP32-WROVER CAM；ESP32-CAM 和 ESP32-S3-CAM 的都不一样，照卖家给的表改。', 'Arduino IDE 里，开发板选 ESP32 Wrover Module，它会自动打开 PSRAM。选 ESP32 Dev Module 的话，要自己把 PSRAM 那一栏改成 Enabled。', '碰排线之前先断电。卡扣很脆，用指甲轻轻掀起来。', '摄像头加上 WiFi 很吃电。画面有横纹，或者反复重启，先换一根好线，直接插到能给 2A 的充电头上。', '别对着别人的家，也别放进卧室。这个网页没有密码，只在自己家里用，不要映射到公网。'],
  },
  {
    id: 'ai-pal', title: '桌面 AI 小搭子', blurb: '把大模型接进硬件：它负责想，ESP32 负责看、说、发光。', nodes: ['aiot', 'http', 'oled', 'neopixel', 'project'], board: 'esp32', min: 15, code: AIPAL, libs: ['ArduinoJson', 'Adafruit SSD1306', 'Adafruit NeoPixel'],
    parts: [esp, M('oled', 'oled', 0, -14, { addr: 0x3c }), M('px', 'neopixel', 16, -8, { count: 8 }), M('btn', 'button', 14, 7, { bounce: true })],
    steps: [
      { t: 'wire', links: [['esp.3V3', 'oled.vcc'], ['esp.GND', 'oled.gnd'], ['esp.22', 'oled.scl'], ['esp.21', 'oled.sda']], title: '接它的脸', text: 'OLED 接 I²C。' },
      { t: 'wire', links: [['esp.VIN', 'px.vcc'], ['esp.GND', 'px.gnd'], ['esp.26', 'px.din']], title: '接它的情绪', text: '彩灯要 5V，从 VIN 取电；数据线接 26。' },
      { t: 'wire', links: [['esp.27', 'btn.a'], ['btn.b', 'esp.GND']], title: '接它的耳朵', text: '这里先用一个按键代替麦克风。' },
      { t: 'check', title: '和它打个招呼', text: '通电，等屏幕显示 Press me，然后按下按键。每按一次会说一句不同的话。', tab: 'phone', check: x => x.sim.net.apiLog.some(a => a.url.includes('/chat') && a.code === 200) && (x.st('px').px ?? []).some((v: number) => v > 0), auto: [['wait', 2600], ['press', 'btn', 200], ['wait', 1600]] },
      { t: 'check', title: '让它感到热', text: '再按一次，会发送“I feel hot, 35 degrees”。灯会变成橙红色。到“云接口”里看看模型返回的 JSON。', tab: 'phone', check: x => (x.st('px').px ?? []).some((v: number) => ((v >> 16) & 255) > 90 && (v & 255) < 40 && ((v >> 8) & 255) < 70), auto: [['press', 'btn', 200], ['wait', 1600]] },
      { t: 'ask', title: '怎样让大模型的回答能控制硬件？', text: '让模型返回一段散文，程序是没法用的。', options: ['让它多说几句', '要求它按固定的 JSON 格式回答，程序再取出字段', '把模型装进 ESP32'], a: 1, why: '约定好字段，比如 mood、color、fan，硬件只认这些字段。收到之后还要检查范围，别让模型的一句胡话把加热器开到最大。' },
    ],
    real: ['这里的模型是沙盒里的几条规则，用来练流程。真机上换成你有权限的大模型接口即可。', '接口密钥不要烧进会送人的设备。更稳妥的做法是让 ESP32 访问你自己的服务器，由服务器去调用模型。', '想做语音版：选 ESP32-S3，加一个 I²S 麦克风（INMP441）和一个功放（MAX98357A），再参考开源项目“小智 xiaozhi-esp32”。'],
  },
]
export const LAB_BY_ID = new Map(LABS.map(l => [l.id, l]))
export const allLinks = (l: Lab) => l.steps.flatMap(s => (s.t === 'wire' ? s.links : []))
