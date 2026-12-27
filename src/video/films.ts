import { breadboard, current, mcu, ohm, pullup } from './scenes/basics'
import { garden, pal, station } from './scenes/build'
import { ground, poison, strap, zero } from './scenes/cases'
import { aiot, pcb, project, toolchain } from './scenes/make'
import { capacitor, debug, divider, meter, power } from './scenes/measure'
import { camera, mic, stepper } from './scenes/more'
import { buzzer, neopixel, servo, ultrasonic } from './scenes/move'
import { i2c, message, sleep } from './scenes/net'
import { ble, esp32, level, wifi } from './scenes/radio'
import { buy, lipo, port, relay, sheet, solder } from './scenes/real'
import { adc, millis, mosfet, pwm } from './scenes/signals'
import { dht, interrupt, rtos, serial, state } from './scenes/talk'
import type { Film } from './types'
export const FILMS: Record<string, Film> = {
  current, ohm, breadboard, meter,
  pullup, divider, capacitor, mosfet,
  mcu, serial, adc, pwm, millis, state, interrupt,
  ultrasonic, buzzer, servo, dht, i2c, neopixel,
  esp32, level, wifi, message, ble, rtos, sleep,
  power, debug, toolchain, project, pcb, aiot,
  buy, port, solder, sheet, lipo, relay,
  zero, strap, ground, poison,
  station, garden, pal,
  mic, camera, stepper,
}
