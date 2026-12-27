import { describe, expect, it } from 'vitest'
import { Sim } from '../src/engine/sim'
import type { Circuit } from '../src/engine/types'

const uno = { id: 'uno', type: 'uno', x: 2, y: 20, props: { usb: true } }
const esp = { id: 'esp', type: 'esp32', x: 5, y: 21, props: { usb: true } }
const none: Circuit = { parts: [uno], wires: [] }
const run = (code: string, sec = 0.3, c: Circuit = none) => { const s = new Sim(c, code); if (s.error) throw new Error(`${s.error.line}: ${s.error.msg} | ${s.error.tip}`); for (let i = 0; i < sec / 1e-4; i++) s.step(); return s }
const out = (body: string, sec = 0.3, c: Circuit = none, pre = '') => run(`${pre}\nvoid setup(){ Serial.begin(115200);\n${body}\n}\nvoid loop(){}`, sec, c).serialOut.replace(/\r/g, '').trim()
const err = (code: string, c: Circuit = none) => new Sim(c, code).error
const espC: Circuit = { parts: [esp], wires: [] }
const w = (a: string, b: string, i = 0) => ({ id: 'w' + a + b + i, a, b, color: 'red' })
const ledCircuit = (ohms = 220, flip = false): Circuit => ({
  parts: [uno, { id: 'r1', type: 'resistor', x: 0, y: 0, ends: [5, 7, 9, 7], props: { ohms } }, { id: 'led1', type: 'led', x: 0, y: 0, ends: flip ? [10, 6, 9, 6] : [9, 6, 10, 6], props: { color: 'red' } }],
  wires: [w('uno.13', 'a5'), w('a10', 'uno.GND.1')],
})

describe('C++ 解释器', () => {
  it('整数与浮点', () => {
    expect(out('Serial.println(7/2); Serial.println(7/2.0); Serial.println(-7%3); Serial.println(1<<10); Serial.println(3.14159, 4); Serial.println(255, HEX);')).toBe('3\n3.50\n-1\n1024\n3.1416\nFF')
  })
  it('UNO 上 int 会溢出，long 不会', () => {
    expect(out('int a=32767; a++; Serial.println(a); long b=32767; b++; Serial.println(b); unsigned int c=0; c--; Serial.println(c); byte d=250; d+=10; Serial.println(d);')).toBe('-32768\n32768\n65535\n4')
    expect(out('int a=32767; a++; Serial.println(a);', 0.6, espC)).toContain('32768')
  })
  it('数组、字符串、控制流', () => {
    expect(out('int a[]={3,1,2}; int s=0; for(int i=0;i<3;i++){ if(a[i]==1) continue; s+=a[i]; } Serial.println(s); String t="ab"; t+=5; t+=\'c\'; t+=1.5; Serial.println(t+"!"); Serial.println(t.length()); Serial.println(t.substring(1,3)); Serial.println(sizeof(a)/sizeof(a[0]));')).toBe('5\nab5c1.50!\n8\nb5\n3')
    expect(out('int n=3; switch(n){ case 1: Serial.println("x"); break; case 3: Serial.println("three"); break; default: Serial.println("d"); } int k=0; do { k++; } while(k<5); Serial.println(k); while(true){ if(++k>8) break; } Serial.println(k); Serial.println(k>5&&k<10 ? "yes":"no");')).toBe('three\n5\n9\nyes')
  })
  it('函数、引用、结构体、枚举、宏', () => {
    const pre = `#define N 4\n#define SQ(x) ((x)*(x))\nenum State { RED, GREEN=5, BLUE };\nenum class M { A, B };\nstruct P { int x; float y; int sum(){ return x+(int)y; } };\nstruct Btn { int pin; bool last=false; Btn(int p): pin(p) {} bool hit(){ last=!last; return last; } };\nvoid inc(int &v,int by=2){ v+=by; }\nint fact(int n){ return n<=1?1:n*fact(n-1); }\nState st=GREEN;\nBtn b(7);\nint grid[2][3]={{1,2,3},{4,5,6}};\nconst char* names[]={"zero","one"};`
    expect(out('int v=1; inc(v); inc(v,10); Serial.println(v); Serial.println(fact(6)); P p={3,4.7}; P q=p; q.x=9; Serial.println(p.sum()); Serial.println(q.sum()); Serial.println(SQ(N)); Serial.println(st==GREEN); Serial.println(BLUE); Serial.println(b.pin); Serial.println(b.hit()); Serial.println(b.hit()); Serial.println(grid[1][2]); Serial.println(names[1]); M m=M::B; Serial.println(m==M::B); p.x+=5; Serial.println(p.x++); Serial.println(p.x);', 0.4, none, pre)).toBe('13\n720\n7\n13\n16\n1\n6\n7\n1\n0\n6\none\n1\n8\n9')
  })
  it('char 数组与 snprintf', () => {
    expect(out('char buf[20]; snprintf(buf, sizeof(buf), "%d-%s-%.1f-%02d", 5, "ok", 2.55, 7); Serial.println(buf); Serial.println(strlen(buf)); if(strcmp(buf,"5-ok-2.5-07")==0||strcmp(buf,"5-ok-2.6-07")==0) Serial.println("same"); char c=\'A\'; c++; Serial.println(c); Serial.println((int)c);')).toMatch(/^5-ok-2\.[56]-07\n11\nsame\nB\n66$/)
  })
  it('static、lambda、millis', () => {
    const s = run('int n=0; unsigned long last=0;\nint next(){ static int k=10; return ++k; }\nvoid setup(){ Serial.begin(115200); next(); Serial.println(next()); auto f=[](int a){ return a*2; }; Serial.println(f(21)); }\nvoid loop(){ if(millis()-last>=50){ last=millis(); n++; } }', 1.02)
    expect(s.serialOut.replace(/\r/g, '')).toBe('12\n42\n')
    const n = Number(s.watch().find(x => x.name === 'n')!.value)
    expect(n).toBeGreaterThanOrEqual(19); expect(n).toBeLessThanOrEqual(21)
  })
  it('中文友好的编译错误', () => {
    expect(err('void setup(){\n int a=1\n}\nvoid loop(){}')).toMatchObject({ line: 2, msg: expect.stringContaining('分号') })
    expect(err('void setup(){\n pinmode(13,OUTPUT);\n}\nvoid loop(){}')!.tip).toContain('pinMode')
    expect(err('void setup(){\n digitalWrite(13，HIGH);\n}\nvoid loop(){}')!.msg).toContain('中文标点')
    expect(err('void setup(){ Servo s; }\nvoid loop(){}')!.tip).toContain('#include <Servo.h>')
    expect(err('#include <WiFi.h>\nvoid setup(){}\nvoid loop(){}')!.msg).toContain('用不了')
    expect(out('Serial.println(String("t=") + 5);')).toBe('t=5')
    expect(err('void setup(){ char* s = "a" + "b"; }\nvoid loop(){}')).not.toBeNull()
    expect(err('void setup(){\n const int p=3;\n p=4;\n}\nvoid loop(){}')!.line).toBe(3)
    expect(err('void setup(){\n}\nvoid Loop(){}')!.tip).toContain('loop')
    expect(err('void setup(){\n if(true){\n}\nvoid loop(){}')).not.toBeNull()
  })
  it('JSON', () => {
    expect(out('JsonDocument d; deserializeJson(d, "{\\"a\\":{\\"b\\":[1,2.5]},\\"s\\":\\"hi\\",\\"ok\\":true}"); int x=d["a"]["b"][0]; float y=d["a"]["b"][1]; String s=d["s"]; Serial.println(x); Serial.println(y); Serial.println(s); if(d["ok"]) Serial.println("T"); JsonDocument o; o["n"]=3; o["z"]["q"]="w"; String t; serializeJson(o,t); Serial.println(t); const char* c=d["s"]; Serial.println(c);', 0.4, none, '#include <ArduinoJson.h>')).toBe('1\n2.50\nhi\nT\n{"n":3,"z":{"q":"w"}}\nhi')
  })
})

describe('电路', () => {
  it('Blink 点亮 LED，电流约 13mA', () => {
    const s = run('void setup(){pinMode(13,OUTPUT);digitalWrite(13,HIGH);}\nvoid loop(){}', 0.2, ledCircuit())
    const i = s.part('led1')!.st.iAvg! * 1000
    expect(i).toBeGreaterThan(10); expect(i).toBeLessThan(14)
    expect(s.volt('uno.5V')).toBeGreaterThan(4.9)
  })
  it('LED 反接不亮，也不会坏', () => {
    const s = run('void setup(){pinMode(13,OUTPUT);digitalWrite(13,HIGH);}\nvoid loop(){}', 0.6, ledCircuit(220, true))
    expect(Math.abs(s.part('led1')!.st.iAvg!)).toBeLessThan(1e-6); expect(s.part('led1')!.st.burned).toBeFalsy()
  })
  it('没有限流电阻会烧', () => {
    const c: Circuit = { parts: [uno, { id: 'led1', type: 'led', x: 0, y: 0, ends: [9, 6, 10, 6], props: { color: 'red' } }], wires: [w('uno.5V', 'a9'), w('a10', 'uno.GND.1')] }
    const s = run('void setup(){}\nvoid loop(){}', 1, c)
    expect(s.part('led1')!.st.burned).toBe(true); expect([...s.alerts.keys()]).toContain('burn-led1')
  })
  it('5V 直连 GND 触发保护', () => {
    const s = run('void setup(){}\nvoid loop(){}', 0.2, { parts: [uno], wires: [w('uno.5V', 'uno.GND.1')] })
    expect(s.tripped).toBe(true)
  })
  it('分压与 analogRead', () => {
    const c: Circuit = { parts: [uno, { id: 'p', type: 'pot', x: 5, y: 3, props: { pos: 25, ohms: 10000 } }], wires: [w('uno.GND.1', 'b5'), w('uno.A0', 'b7'), w('uno.5V', 'b9')] }
    const s = run('int v;\nvoid setup(){}\nvoid loop(){ v=analogRead(A0); delay(10); }', 0.2, c)
    const v = Number(s.watch()[0].value)
    expect(v).toBeGreaterThan(245); expect(v).toBeLessThan(266)
  })
  it('按键：上拉读高，按下读低；悬空则乱跳', () => {
    const c: Circuit = { parts: [uno, { id: 'b', type: 'button', x: 5, y: 7, props: { bounce: false } }], wires: [w('uno.2', 'a5'), w('uno.GND.1', 'a7')] }
    const s = run('int v=9;\nvoid setup(){ pinMode(2, INPUT_PULLUP); }\nvoid loop(){ v=digitalRead(2); }', 0.1, c)
    expect(s.watch()[0].value).toBe('1')
    s.press('b', true); for (let i = 0; i < 200; i++) s.step()
    expect(s.watch()[0].value).toBe('0')
    const f = run('int hi=0; int lo=0;\nvoid setup(){ pinMode(2, INPUT); }\nvoid loop(){ if(digitalRead(2)) hi++; else lo++; delay(1); }', 0.5, c)
    const [hi, lo] = f.watch().map(x => +x.value)
    expect(hi).toBeGreaterThan(20); expect(lo).toBeGreaterThan(20)
  })
  it('RC 充电时间常数', () => {
    const c: Circuit = { parts: [uno, { id: 'r', type: 'resistor', x: 0, y: 0, ends: [5, 3, 9, 3], props: { ohms: 1000 } }, { id: 'c', type: 'capacitor', x: 0, y: 0, ends: [9, 4, 10, 4], props: { farads: 1e-4 } }], wires: [w('uno.8', 'b5'), w('uno.GND.1', 'b10')] }
    const s = run('void setup(){pinMode(8,OUTPUT);digitalWrite(8,HIGH);}\nvoid loop(){}', 0.1025, c)
    expect(s.volt('c.a')).toBeGreaterThan(2.9); expect(s.volt('c.a')).toBeLessThan(3.35)
  })
  it('PWM 平均亮度、MOS 管驱动马达', () => {
    const s = run('void setup(){}\nvoid loop(){ analogWrite(9,64); delay(100);}', 0.4, { ...ledCircuit(), wires: [w('uno.9', 'a5'), w('a10', 'uno.GND.1')] })
    const i = s.part('led1')!.st.iAvg! * 1000
    expect(i).toBeGreaterThan(2.3); expect(i).toBeLessThan(4)
    const c: Circuit = { parts: [uno, { id: 'q', type: 'nmos', x: 10, y: 3, props: {} }, { id: 'm', type: 'motor', x: 30, y: -10, props: { skin: 'fan' } }, { id: 'bt', type: 'battery', x: -10, y: 0, props: { kind: 'aa4' } }, { id: 'd', type: 'diode', x: 0, y: 0, ends: [11, 5, 14, 5], props: {} }], wires: [w('uno.9', 'a10'), w('m.n', 'b11'), w('m.p', 'a14'), w('bt.p', 'b14'), w('a12', 'uno.GND.1'), w('bt.n', 'b12')] }
    const m = run('void setup(){pinMode(9,OUTPUT);digitalWrite(9,HIGH);}\nvoid loop(){}', 0.8, c)
    expect(m.part('m')!.st.w).toBeGreaterThan(100)
    expect([...m.alerts.keys()]).toEqual([])
  })
  it('性能：1 秒仿真要远快于 1 秒', () => {
    const c = ledCircuit()
    const t = performance.now()
    run('int x=0;\nvoid setup(){pinMode(13,OUTPUT);}\nvoid loop(){ x++; analogWrite(9,x&255); digitalWrite(13,x&1); }', 1, c)
    const ms = performance.now() - t
    console.log('1s sim =', ms.toFixed(0), 'ms')
    expect(ms).toBeLessThan(700)
  })
})

describe('ESP32', () => {
  it('WiFi、WebServer、任务、深睡', async () => {
    const s = run(`#include <WiFi.h>\n#include <WebServer.h>\nWebServer server(80);\nint hits=0;\nvoid h(){ hits++; server.send(200,"text/html","<h1>"+String(hits)+"</h1>"); }\nvoid setup(){ Serial.begin(115200); WiFi.begin("Synapse-Lab","12345678"); while(WiFi.status()!=WL_CONNECTED){ delay(200); Serial.print("."); } Serial.println(WiFi.localIP()); server.on("/",h); server.on("/x",[](){ server.send(200,"text/plain","x="+server.arg("v")); }); server.begin(); }\nvoid loop(){ server.handleClient(); }`, 2.5, espC)
    expect(s.serialOut).toContain('192.168.4.23')
    const p = s.net.request('GET', '/', s.time * 1e6), q = s.net.request('GET', '/x?v=7', s.time * 1e6)
    for (let i = 0; i < 1000; i++) s.step()
    expect((await p).body).toBe('<h1>1</h1>'); expect((await q).body).toBe('x=7')

    const t = run('int a=0,b=0;\nvoid ta(void* p){ for(;;){ a++; vTaskDelay(pdMS_TO_TICKS(10)); } }\nvoid setup(){ xTaskCreatePinnedToCore(ta,"a",2048,NULL,1,NULL,0); }\nvoid loop(){ b++; delay(50); }', 1, espC)
    const [a, b] = t.watch().map(x => +x.value)
    expect(a).toBeGreaterThan(90); expect(b).toBeLessThan(22)

    const z = run('RTC_DATA_ATTR int boots=0;\nvoid setup(){ Serial.begin(115200); boots++; Serial.printf("boot %d\\n", boots); esp_sleep_enable_timer_wakeup(300000); esp_deep_sleep_start(); }\nvoid loop(){}', 1.2, espC)
    expect(z.serialOut).toContain('boot 3')
  })
  it('只能输入的引脚、GPIO12 启动陷阱', () => {
    expect([...run('void setup(){pinMode(34,OUTPUT);}\nvoid loop(){}', 0.1, espC).alerts.keys()]).toContain('inonly34')
    const s = run('void setup(){}\nvoid loop(){}', 0.3, { parts: [esp, { id: 'r', type: 'resistor', x: 0, y: 0, ends: [5, 3, 9, 3], props: { ohms: 10000 } }], wires: [w('esp.3V3', 'a5'), w('esp.12', 'a9')] })
    expect([...s.alerts.keys()]).toContain('strap12')
  })
})

describe('求解器', () => {
  it('开关与二极管反复翻转时，每一步都收敛', () => {
    // 9 号脚快速开关，后面串着电阻和 LED，专门折腾非线性拐点
    const c = ledCircuit(), s = new Sim({ parts: c.parts, wires: [w('uno.9', 'a5'), w('a10', 'uno.GND.1')] }, 'void setup(){ pinMode(9,OUTPUT); }\nvoid loop(){ digitalWrite(9,HIGH); delayMicroseconds(300); digitalWrite(9,LOW); delayMicroseconds(300); }')
    let bad = 0
    for (let i = 0; i < 6000; i++) { s.step(); if (!s.solver.converged) bad++ }
    expect(bad).toBe(0)
  })
})
