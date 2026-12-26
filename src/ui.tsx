import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useStore } from './store.tsx'
import { Thumb } from './Media.tsx'
import { GROUPS } from './seed.ts'
import { fmtKg, platesFor, searchKey, totalReps } from './logic.ts'
import type { WorkoutSet } from './types.ts'
import { findByDescription } from './find.ts'
import { Describe, NewExercise } from './Describe.tsx'

const P: Record<string, ReactNode> = {
  dumbbell: <path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  chart: <path d="M4 19h16M5 15l5-5 3 3 6-7" />,
  gear: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />, plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />, up: <path d="M6 14l6-6 6 6" />, down: <path d="M6 10l6 6 6-6" />,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>, play: <path d="M8 5l11 7-11 7z" />,
  minus: <path d="M5 12h14" />,
  back: <path d="M14 6l-6 6 6 6" />, next: <path d="M10 6l6 6-6 6" />,
  calendar: <path d="M4 6h16v14H4zM4 10.5h16M8.5 3v5M15.5 3v5" />,
}
export const Icon = ({ n }: { n: string }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[n]}</svg>
)
export const IconBtn = ({ n, label, onClick, disabled }: { n: string; label: string; onClick: () => void; disabled?: boolean }) => (
  <button className="ib" aria-label={label} onClick={onClick} disabled={disabled}><Icon n={n} /></button>
)

export function Sheet({ title, top, onClose, children }: { title: string; top?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className={'sheet' + (top ? ' top' : '')} aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => e.target === ref.current && onClose()}>
      <div className="sheet-in"><header><h2>{title}</h2><IconBtn n="x" label="Kapat" onClick={onClose} /></header>{children}</div>
    </dialog>
  )
}

export function ExercisePicker({ onPick, onClose }: { onPick: (id: string) => void; onClose: () => void }) {
  const { data } = useStore()
  const [q, setQ] = useState('')
  const [only, setOnly] = useState('')
  const [describe, setDescribe] = useState(false)
  const name = q.trim(), words = searchKey(q).split(/\s+/)
  const hits = data.exercises
    .filter(e => { const k = searchKey(e.name + ' ' + e.group); return !e.archived && (name ? words.every(w => k.includes(w)) : !only || e.group === only) })
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
  const groups = GROUPS.filter(g => data.exercises.some(e => !e.archived && e.group === g))
  const exists = data.exercises.some(e => !e.archived && searchKey(e.name) === searchKey(name))
  const similar = name ? findByDescription(data.exercises, q).filter(m => !hits.includes(m.ex)).slice(0, 5) : []
  if (describe) return <Describe key="describe" initial={name} onPick={onPick} onBack={() => setDescribe(false)} onClose={onClose} />
  return (
    <Sheet title="Hareket seç" onClose={onClose}>
      <input id="ex-search" type="search" placeholder="Ara veya yeni hareket yaz" aria-label="Hareket ara" value={q} onChange={e => setQ(e.target.value)} />
      <button className="btn ghost" onClick={() => setDescribe(true)}>Adını bilmiyorum, anlatayım</button>
      {!name && <div className="chips" role="group" aria-label="Kas grubu">{['', ...groups].map(g => <button key={g} aria-pressed={only === g} onClick={() => setOnly(g)}>{g || 'Tümü'}</button>)}</div>}
      <div className="picks">
        {GROUPS.map(g => {
          const xs = hits.filter(e => e.group === g)
          return xs.length > 0 && <section key={g}><h3>{g}</h3>{xs.map(e => <div className="pick" key={e.id}><Thumb ex={e} /><button onClick={() => onPick(e.id)}>{e.name}</button></div>)}</section>
        })}
        {similar.length > 0 && <section><h3>{hits.length ? 'Benzer hareketler' : 'Bunu mu arıyorsun?'}</h3>{similar.map(({ ex: e }) => <div className="pick" key={e.id}><Thumb ex={e} /><button onClick={() => onPick(e.id)}>{e.name}</button></div>)}</section>}
      </div>
      {name && !exists && <NewExercise key={only} name={name} group={only || undefined} onAdd={onPick} />}
    </Sheet>
  )
}

/** Her tarafa ne takılacağı. Bardan hafif kiloda null. */
export function plateText(kg: number, bar: number, machine?: boolean) {
  const { plates, rest } = platesFor(kg, bar)
  if (kg < bar) return null
  const text = machine ? `Her tarafa ${fmtKg(kg / 2)} kg` + (plates.length > 1 ? ` (${plates.map(fmtKg).join(' + ')})` : '')
    : plates.length ? 'Her tarafa ' + plates.map(fmtKg).join(' + ') : `Boş bar (${fmtKg(bar)} kg)`
  return text + (rest > 0 ? (machine ? `, plakayla ${fmtKg(rest)} kg eksik kalıyor` : ` (${fmtKg(rest)} kg eksik kalıyor)`) : '')
}

/** Beklemeli setin satır altı açıklaması; basamak yazılmadıysa ne yazılacağı. */
export const holdText = (s: WorkoutSet | null, arms: boolean) => s
  ? `Beklemeli: 1→${s.reps}, ${arms ? 'taraf başı' : 'toplam'} ${totalReps(s)} tekrar` : "Beklemeli: çıktığın son basamağı yaz. 8 tekrar + 8 sn'de bitirdiysen 8."

/** Sağ ve sol ayrı yapılan setin açılımı. */
export const armText = (kg: number, reps: number) => `Sağ ${reps} + sol ${reps} tekrar` + (kg ? `, set toplamı ${fmtKg(kg * reps * 2)} kg` : '')

/** Barın (veya plakalı makinenin) bir tarafındaki plakalar, yarışma plakası renkleriyle. */
export function Bar({ kg, bar, machine }: { kg: number; bar: number; machine?: boolean }) {
  const text = plateText(kg, bar, machine)
  if (!text) return null
  const { plates } = platesFor(kg, bar)
  return (
    <div className="bar">
      <div className="rod" aria-hidden="true"><i className="collar" />{plates.map((p, i) => <i key={i} className={'pl p' + String(p).replace('.', '_')} />)}</div>
      <span>{text}</span>
    </div>
  )
}
