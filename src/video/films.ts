import { breadboard, current, mcu, ohm, pullup } from './scenes/basics'
import { aiot, pcb, project, toolchain } from './scenes/make'
import { capacitor, debug, divider, meter, power } from './scenes/measure'
import { buzzer, neopixel, servo, ultrasonic } from './scenes/move'
import { i2c, message, sleep } from './scenes/net'
import { ble, esp32, level, wifi } from './scenes/radio'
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
}
