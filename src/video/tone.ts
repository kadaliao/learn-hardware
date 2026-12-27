/** 影片里的琴键：点一下，真的响一声 */
let ctx: AudioContext | null = null
export const tone = {
  muted: false,
  play(hz: number, sec = 0.35) {
    if (this.muted) return
    try {
      ctx ??= new AudioContext()
      void ctx.resume()
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
      o.type = 'square'; o.frequency.value = hz
      g.gain.setValueAtTime(0.07, t); g.gain.setTargetAtTime(0, t + sec * 0.6, 0.06)
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + sec + 0.3)
    } catch { /* 没有声音也不影响看 */ }
  },
}
