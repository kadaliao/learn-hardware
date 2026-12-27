import { createRoot } from 'react-dom/client'
import '@fontsource-variable/red-hat-mono/index.css'
import './styles/base.css'
import './styles/lab.css'
import './styles/brain.css'
import './styles/lesson.css'
import './styles/video.css'
import { App } from './App'
import { noSelectAll } from './ui/noSelectAll'

noSelectAll()
createRoot(document.getElementById('root')!).render(<App />)
