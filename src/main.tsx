import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-ext-600.css'
import './style.css'
import { DEMO, load } from './db.ts'
import { Provider, useStore } from './store.tsx'
import { Icon } from './ui.tsx'
import { ActiveWorkout } from './Workout.tsx'
import { History, Home, Progress, SettingsView } from './Views.tsx'

const TABS = [['home', 'Antrenman', 'dumbbell'], ['history', 'Geçmiş', 'list'], ['progress', 'İlerleme', 'chart'], ['settings', 'Ayarlar', 'gear']] as const
type Tab = (typeof TABS)[number][0]

function App() {
  const { data, toast, hideToast, replace } = useStore()
  const [tab, setTab] = useState<Tab>('home')
  useEffect(() => { scrollTo(0, 0) }, [tab, !!data.active])
  const sample = DEMO && data.workouts.some(w => w.id.startsWith('demo-'))
  return (
    <>
      {sample && tab !== 'settings' && !(data.active && tab === 'home') && <div className="demo">Örnek kayıtlar gösteriliyor.<button onClick={() => replace({ ...data, workouts: data.workouts.filter(w => !w.id.startsWith('demo-')) })}>Temizle</button></div>}
      {tab === 'home' && (data.active ? <ActiveWorkout onDone={saved => setTab(saved ? 'history' : 'home')} /> : <Home onStart={() => setTab('home')} onCalendar={() => setTab('history')} />)}
      {tab === 'history' && <History onStart={() => setTab('home')} />}{tab === 'progress' && <Progress />}{tab === 'settings' && <SettingsView />}
      {toast && <div className="toast" role="status"><span>{toast.text}</span>{toast.undo && <button onClick={() => { toast.undo!(); hideToast() }}>Geri al</button>}</div>}
      <nav aria-label="Ana menü">{TABS.map(([id, name, icon]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}><Icon n={icon} />{name}</button>)}</nav>
    </>
  )
}

const root = createRoot(document.getElementById('root')!)
load().then(d => {
  root.render(<Provider initial={d}><App /></Provider>)
  void navigator.storage?.persist?.().catch(() => {})
}).catch(() => root.render(<main className="page"><h1>Veriler açılamadı</h1><p>Tarayıcı depolamaya izin vermiyor. Gizli sekmedeysen normal sekmede aç.</p></main>))
