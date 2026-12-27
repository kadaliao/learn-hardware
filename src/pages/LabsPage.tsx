import { useProgress } from '../brain/progress'
import { allLinks, LABS } from '../content/labs'
import type { Lab } from '../content/types'
import { MiniBench } from '../lab/MiniBench'

const LINKS = new Map(LABS.map(l => [l.id, allLinks(l)]))
const G: [string, string, (l: Lab) => boolean][] = [['先不写代码', '一节电池，几个元件。', l => l.board === null], ['Arduino UNO', '从眨眼的灯，到会测距的雷达和气象站。', l => l.board === 'uno'], ['ESP32', '接上 WiFi，做能用手机控制、会自己浇水、会和大模型说话的东西。', l => l.board === 'esp32']]
export default function LabsPage() {
  const P = useProgress(), next = LABS.find(l => !P.isDone('lab-' + l.id))
  return (
    <main className="page labs">
      <h1>工作台</h1>
      <p className="lead-in">电压、电流都是真算出来的，接错了灯真的会烧。烧了也不花钱，点一下重来。</p>
      <div className="row">{next && <a className="btn hot" href={'#lab-' + next.id}>{P.lit() ? '接着做' : '第一个实验'}：{next.title}</a>}<a className="btn" href="#bench">自由台面，想接什么接什么</a></div>
      {G.map(([t, s, f]) => <section key={t}><h2>{t}</h2><p>{s}</p>
        <ul className="lgrid">{LABS.filter(f).map(l => { const n = P.stepsDone(l.id).size, done = P.isDone('lab-' + l.id); return (
          <li key={l.id}><a href={'#lab-' + l.id}><div className="shot"><MiniBench parts={l.parts} links={LINKS.get(l.id)!} /><i style={{ width: (done ? 100 : (n / l.steps.length) * 100) + '%' }} /></div><h3>{l.title}</h3><p>{l.blurb}</p></a></li>) })}</ul></section>)}
    </main>
  )
}
