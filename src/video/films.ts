import { breadboard, current, mcu, ohm, pullup } from './scenes/basics'
import { i2c, message, sleep } from './scenes/net'
import { adc, millis, mosfet, pwm } from './scenes/signals'
import type { Film } from './types'
export const FILMS: Record<string, Film> = { current, ohm, breadboard, mcu, pullup, adc, pwm, millis, mosfet, i2c, message, sleep }
