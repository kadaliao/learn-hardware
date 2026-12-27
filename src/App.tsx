import { lazy, Suspense, useEffect } from 'react'
import { useProgress } from './brain/progress'
import { GrowthToast } from './brain/GrowthToast'
import { MapPage } from './pages/MapPage'
import { useRoute } from './ui/router'

const LabPage = lazy(() => import('./lab/LabPage'))
const LessonPage = lazy(() => import('./pages/LessonPage'))
const VideosPage = lazy(() => import('./pages/VideosPage'))
const VideoPage = lazy(() => import('./pages/VideoPage'))
const ClinicPage = lazy(() => import('./pages/ClinicPage'))
const ReviewPage = lazy(() => import('./pages/ReviewPage'))
const LabsPage = lazy(() => import('./pages/LabsPage'))

const NAV: [string, string, string[], string][] = [
  ['map', '神经图谱', ['map', 'node', 'review'], '#7a4bd0'],
  ['labs', '工作台', ['labs', 'lab', 'bench'], '#0a9aa3'],
  ['videos', '放映室', ['videos', 'video'], '#e23d36'],
  ['clinic', '故障诊所', ['clinic', 'case', 'aid'], '#2e9e5b'],
]
export function App() {
  const r = useRoute(), P = useProgress()
  useEffect(() => { scrollTo(0, 0) }, [r.page, r.id])
  const full = r.page === 'lab' || r.page === 'bench' || r.page === 'case'
  return (
    <div className={'app' + (full ? ' full' : '')}>
      <header className="top">
        <a className="brand" href="#map" aria-label="突触工坊首页"><Mark /><b>突触工坊</b></a>
        <nav aria-label="主导航">{NAV.map(([to, name, on, color]) => <a key={to} href={'#' + to} aria-current={on.includes(r.page) ? 'page' : undefined} style={{ ['--w' as string]: color }}><i className="lead" /><span>{name}</span></a>)}</nav>
        <a className="count" href="#review" title="每日放电练习"><span className="num">{P.synapses()}</span> 个突触{P.due().length > 0 && <em>{P.due().length} 处变淡</em>}</a>
      </header>
      <Suspense fallback={<main className="loading">正在摆好桌子…</main>}>
        {r.page === 'node' ? <LessonPage key={r.id} id={r.id} />
          : r.page === 'labs' ? <LabsPage />
          : r.page === 'lab' ? <LabPage key={'lab' + r.id} labId={r.id} />
          : r.page === 'bench' ? <LabPage key="bench" />
          : r.page === 'case' ? <LabPage key={'case' + r.id} caseId={r.id} />
          : r.page === 'videos' ? <VideosPage />
          : r.page === 'video' ? <VideoPage key={r.id} id={r.id} />
          : r.page === 'clinic' || r.page === 'aid' ? <ClinicPage tab={r.page} open={r.id} />
          : r.page === 'review' ? <ReviewPage />
          : <MapPage />}
      </Suspense>
      <GrowthToast />
    </div>
  )
}
/** 标志：一根杜邦线末端散开成突触 */
const Mark = () => <svg viewBox="0 0 40 28" width="40" height="28" aria-hidden="true"><path d="M2 14h7" stroke="#e23d36" strokeWidth="4" strokeLinecap="round" /><rect x="8" y="9.5" width="11" height="9" rx="1.6" fill="#23244a" /><path d="M19 14h5M24 14c4 0 5-6 9-7M24 14c4 0 6 0 11 .5M24 14c4 0 4 6 8.500 8" stroke="#23244a" strokeWidth="1.9" fill="none" strokeLinecap="round" /><circle cx="34.500" cy="6.500" r="2.600" fill="#f5b700" /><circle cx="36.500" cy="14.500" r="2.600" fill="#0a9aa3" /><circle cx="33.800" cy="22.300" r="2.600" fill="#7a4bd0" /></svg>
