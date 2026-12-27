import { useSyncExternalStore } from 'react'

/** 路由只用普通锚点：#map、#lab-blink、#node-pwm、#video-pwm、#case-garbled */
const sub = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
export const go = (to: string) => { location.hash = to; }
export function useRoute(): { page: string; id: string } {
  const h = useSyncExternalStore(sub, () => location.hash.slice(1))
  const [page, ...rest] = (h || 'map').split('-')
  return { page, id: rest.join('-') }
}
