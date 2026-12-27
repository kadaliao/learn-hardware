import type { ComponentType } from 'react'
import * as A from './analog'
import * as D from './digital'
import * as S from './system'
export const WIDGETS: Record<string, ComponentType> = { flow: A.Flow, ohm: A.Ohm, bands: A.Bands, ledres: A.LedRes, divider: A.Divider, rc: A.Rc, adc: A.Adc, pwm: A.Pwm, board: D.Board, bounce: D.Bounce, baud: D.Baud, timeline: D.Timeline, fsm: D.Fsm, echo: D.Echo, piano: D.Piano, servo: D.ServoW, i2c: D.I2cW, pixels: D.Pixels, pixelstrip: D.PixelStrip, pins: S.Pins, chips: S.Chips, mqtt: S.Mqtt, tasks: S.Tasks, battery: S.Battery, budget: S.Budget, bisect: S.Bisect, loop: S.Loop, solder: S.Solder, aichain: S.AiChain }
