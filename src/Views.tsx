import { useEffect, useRef, useState } from 'react'
import { useStore } from './store.tsx'
import { ExercisePicker, Icon, IconBtn, Sheet, armText, holdText, plateText } from './ui.tsx'
import { EntryFoot, SetHead, Stepper } from './Load.tsx'
import { before, best, bumpKg, bumpReps, byNewest, dayInput, draftSets, e1rm, fmtKg, isArms, isAssisted, isSided, itemsFrom, monthDays, nextTemplateId, parseBackup, parseSet, readSet, sessions, setCount, setText, timeOnDay, totalReps, uid, volume, weekStart, withHolds, type Session } from './logic.ts'
import type { Draft, Template, Workout, WorkoutSet } from './types.ts'
import { DEMO, clearMedia } from './db.ts'
import { Thumb } from './Media.tsx'
import { MuscleShare } from './Body.tsx'
import { GROUPS, fresh } from './seed.ts'

const day = (t: number, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', weekday: 'long' }) => new Date(t).toLocaleDateString('tr-TR', o)
const big = (n: number) => Math.round(n).toLocaleString('tr-TR')

const newDraft = (ws: Workout[], startedAt: number, t?: Template): Draft => ({
  id: uid(), name: t?.name ?? 'Serbest antrenman', templateId: t?.id, startedAt, note: '',
  entries: (t?.items ?? []).map(i => ({ id: uid(), exerciseId: i.exerciseId, sets: draftSets(before(ws, startedAt), i.exerciseId, i.sets, i) })),
})

function DateField({ id, value, bad, onChange }: { id: string; value: string; bad: boolean; onChange: (v: string) => void }) {
  return (
    <>
      <label className={bad ? 'bad' : ''}>Tarih<input id={id} type="date" min="2000-01-01" max={dayInput(Date.now())} value={value} onChange={e => onChange(e.target.value)} /></label>
      {bad && <p className="err" role="alert">Bugün veya daha önceki bir tarih seç.</p>}
    </>
  )
}

/** Daha önce yapılmış antrenman: tarih ve program seçilir, setler normal antrenman ekranında girilir. */
function PastWorkout({ on, onStart, onClose }: { on?: string; onStart: () => void; onClose: () => void }) {
  const { data, setActive } = useStore()
  const [date, setDate] = useState(() => { if (on) return on; const d = new Date(); d.setDate(d.getDate() - 1); return dayInput(+d) })
  const [tpl, setTpl] = useState('')
  if (data.active) return (
    <Sheet title="Geçmiş antrenman ekle" onClose={onClose}>
      <p>Bitirmediğin bir antrenman var: {data.active.name}. Önce onu bitir veya iptal et.</p>
      <button className="btn" onClick={() => { onClose(); onStart() }}>Antrenmana dön</button>
    </Sheet>
  )
  const at = timeOnDay(date, data.workouts, Date.now())
  return (
    <Sheet title="Geçmiş antrenman ekle" onClose={onClose}>
      <DateField id="past-date" value={date} bad={at === null} onChange={setDate} />
      <label>Program<select id="past-tpl" value={tpl} onChange={e => setTpl(e.target.value)}>
        <option value="">Boş, hareketleri kendim ekleyeceğim</option>
        {[...data.templates].sort((a, b) => a.order - b.order).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select></label>
      <button className="btn" disabled={at === null} onClick={() => { setActive(newDraft(data.workouts, at!, data.templates.find(t => t.id === tpl))); onClose(); onStart() }}>Setleri gir</button>
    </Sheet>
  )
}

export function Home({ onStart, onCalendar }: { onStart: () => void; onCalendar: () => void }) {
  const { data, setActive } = useStore()
  const [edit, setEdit] = useState<Template | null>(null)
  const [past, setPast] = useState(false)
  const start = (t?: Template) => {
    setActive(newDraft(data.workouts, Date.now(), t))
    onStart()
  }
  const mon = weekStart(Date.now())
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(d.getDate() + i); return d })
  const week = data.workouts.filter(w => w.startedAt >= +mon)
  const ts = [...data.templates].sort((a, b) => a.order - b.order)
  const next = ts.find(t => t.id === nextTemplateId(data))
  const names = (t: Template) => t.items.map(i => data.exercises.find(e => e.id === i.exerciseId)?.name).filter(Boolean).join(', ')
  return (
    <>
      <header className="hero">
        <div className="weekhead"><p>{week.length ? `Bu hafta ${week.length} antrenman` : 'Bu hafta henüz antrenman yok'}</p><button onClick={onCalendar}><Icon n="calendar" />Takvim</button></div>
        <ol className="week">{days.map(d => {
          const on = week.some(w => new Date(w.startedAt).toDateString() === d.toDateString()), today = d.toDateString() === new Date().toDateString()
          return <li key={+d} className={(on ? 'on' : '') + (today ? ' today' : '')}><i>{on && <Icon n="check" />}</i>{day(+d, { weekday: 'short' })}</li>
        })}</ol>
        {next && <><h1>Sıradaki: {next.name}</h1><p className="names">{names(next)}</p><button className="btn yellow" onClick={() => start(next)}>Başla</button></>}
      </header>
      <main>
        <h2>Programlarım</h2>
        <div className="list">{ts.map(t => {
          const l = byNewest(data.workouts).find(w => w.templateId === t.id)
          return (
            <div key={t.id} className="tpl">
              <div><h3>{t.name}</h3><p>{t.items.length} hareket{l ? ` · son: ${day(l.startedAt, { day: 'numeric', month: 'short' })}` : ''}</p></div>
              <button className="sm" onClick={() => setEdit(t)}>Düzenle</button><button className="sm fill" onClick={() => start(t)}>Başla</button>
            </div>
          )
        })}</div>
        <button className="btn ghost" onClick={() => setEdit({ id: uid(), name: '', order: Math.max(-1, ...ts.map(t => t.order)) + 1, items: [] })}><Icon n="plus" />Kendi antrenmanını oluştur</button>
        <button className="link" onClick={() => start()}>Boş antrenman başlat, hareketleri yaparken ekle</button>
        <button className="link" onClick={() => setPast(true)}>Geçmiş antrenman ekle</button>
      </main>
      {past && <PastWorkout onStart={onStart} onClose={() => setPast(false)} />}
      {edit && <TemplateEditor t={edit} onClose={() => setEdit(null)} />}
    </>
  )
}

function TemplateEditor({ t: init, onClose }: { t: Template; onClose: () => void }) {
  const { data, saveTemplate, deleteTemplate } = useStore()
  const [t, set] = useState(() => ({ ...init, items: init.items.map(i => ({ exerciseId: i.exerciseId, sets: i.sets, kg: i.kg ? fmtKg(i.kg) : '', reps: i.reps ? String(i.reps) : '' })) }))
  type Item = (typeof t.items)[number]
  const okKg = (i: Item) => !!parseSet(i.kg, '1'), okReps = (i: Item) => !i.reps.trim() || !!parseSet('', i.reps)
  const valid = !!t.name.trim() && t.items.length > 0 && t.items.every(i => okKg(i) && okReps(i))
  const save = () => {
    saveTemplate({ ...t, name: t.name.trim(), items: t.items.map(i => {
      const kg = parseSet(i.kg, '1')!.kg, reps = i.reps.trim() ? Number(i.reps) : 0
      return { exerciseId: i.exerciseId, sets: i.sets, ...(kg ? { kg } : {}), ...(reps ? { reps } : {}) }
    }) })
    onClose()
  }
  const [pick, setPick] = useState(false)
  const items = (f: (x: Item[]) => Item[]) => set(o => ({ ...o, items: f([...o.items]) }))
  const saved = data.templates.some(x => x.id === t.id)
  return (
    <Sheet title={saved ? 'Programı düzenle' : 'Kendi antrenmanın'} onClose={onClose}>
      <label>Ad<input id="tpl-name" value={t.name} placeholder="Örneğin Üst vücut" onChange={e => set({ ...t, name: e.target.value })} /></label>
      <div className="list">{t.items.map((it, i) => (
        <div className="item" key={i}>
          <b>{data.exercises.find(e => e.id === it.exerciseId)?.name}</b>
          <div>
            <button className="ib" aria-label="Set azalt" disabled={it.sets < 2} onClick={() => items(x => { x[i] = { ...it, sets: it.sets - 1 }; return x })}>−</button>
            <span>{it.sets} set</span>
            <button className="ib" aria-label="Set artır" disabled={it.sets > 9} onClick={() => items(x => { x[i] = { ...it, sets: it.sets + 1 }; return x })}>+</button>
            <IconBtn n="up" label="Yukarı" disabled={!i} onClick={() => items(x => { [x[i - 1], x[i]] = [x[i], x[i - 1]]; return x })} />
            <IconBtn n="x" label="Çıkar" onClick={() => items(x => x.filter((_, j) => j !== i))} />
          </div>
          <div className="goal">
            <label className={okKg(it) ? '' : 'bad'}>Ağırlık (kg)<input inputMode="decimal" autoComplete="off" placeholder="Son seferki" value={it.kg} onChange={e => items(x => { x[i] = { ...it, kg: e.target.value }; return x })} /></label>
            <label className={okReps(it) ? '' : 'bad'}>Tekrar<input inputMode="numeric" autoComplete="off" placeholder="Son seferki" value={it.reps} onChange={e => items(x => { x[i] = { ...it, reps: e.target.value }; return x })} /></label>
          </div>
        </div>
      ))}</div>
      <button className="btn ghost" onClick={() => setPick(true)}><Icon n="plus" />Hareket ekle</button>
      {t.items.length > 0 && <p className="hint">Ağırlık ve tekrarı antrenman sırasında set set değiştirebilirsin. Boş bırakırsan son yaptığın değerler gelir.</p>}
      <button className="btn" disabled={!valid} onClick={save}>Kaydet</button>
      {saved && <button className="link danger" onClick={() => { deleteTemplate(init); onClose() }}>Programı sil</button>}
      <MuscleShare items={t.items} />
      {pick && <ExercisePicker onClose={() => setPick(false)} onPick={id => { items(x => [...x, { exerciseId: id, sets: 3, kg: '', reps: '' }]); setPick(false) }} />}
    </Sheet>
  )
}

const HistoryRow = ({ w, onOpen }: { w: Workout; onOpen: (w: Workout) => void }) => (
  <button className="hist" onClick={() => onOpen(w)}>
    <span className="date"><b>{new Date(w.startedAt).getDate()}</b>{day(w.startedAt, { weekday: 'short' })}</span>
    <span><b>{w.name}</b><small>{setCount(w.entries)} set · {big(volume(w.entries))} kg toplam</small></span>
  </button>
)

/** Aylık takvim. Güne dokununca o günün antrenmanları altında açılır. */
function Calendar({ ws, onOpen, onAdd }: { ws: Workout[]; onOpen: (w: Workout) => void; onAdd: (date: string) => void }) {
  const today = dayInput(Date.now())
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [sel, setSel] = useState<string | null>(null)
  const go = (n: number) => { setMonth(m => new Date(m.getFullYear(), m.getMonth() + n, 1)); setSel(null) }
  const byDay = new Map<string, Workout[]>()
  for (const w of ws) { const k = dayInput(w.startedAt); byDay.set(k, [...(byDay.get(k) ?? []), w]) }
  const days = monthDays(month.getFullYear(), month.getMonth())
  const total = days.reduce((a, d) => a + (d ? byDay.get(d)?.length ?? 0 : 0), 0)
  const at = (d: string) => +new Date(d + 'T12:00')
  const mon = weekStart(Date.now())
  const heads = Array.from({ length: 7 }, (_, i) => day(+new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), { weekday: 'short' }))
  return (
    <section className="cal" aria-label="Aylık takvim">
      <header>
        <IconBtn n="back" label="Önceki ay" disabled={month.getFullYear() === 2000 && !month.getMonth()} onClick={() => go(-1)} />
        <div aria-live="polite"><h2>{day(+month, { month: 'long', year: 'numeric' })}</h2><p>{total ? `${total} antrenman` : 'Antrenman yok'}</p></div>
        <IconBtn n="next" label="Sonraki ay" disabled={days.includes(today)} onClick={() => go(1)} />
      </header>
      <div className="days">
        {heads.map(h => <span key={h} aria-hidden="true">{h}</span>)}
        {days.map((d, i) => {
          if (!d) return <i key={i} />
          const n = byDay.get(d)?.length ?? 0
          return (
            <button key={d} className={(n ? 'on' : '') + (d === today ? ' today' : '')} disabled={d > today} aria-pressed={sel === d}
              aria-label={`${day(at(d))}${d === today ? ', bugün' : ''}${n ? `, ${n} antrenman` : ''}`} onClick={() => setSel(sel === d ? null : d)}>
              <b>{Number(d.slice(8))}</b>{n > 1 && <small>{n}</small>}
            </button>
          )
        })}
      </div>
      {sel && <div className="picked">
        <h3>{day(at(sel))}</h3>
        {byDay.has(sel) ? <div className="list">{byDay.get(sel)!.map(w => <HistoryRow key={w.id} w={w} onOpen={onOpen} />)}</div> : <p className="hint">Bu gün kayıtlı antrenman yok.</p>}
        <button className="btn ghost" onClick={() => onAdd(sel)}><Icon n="plus" />Bu güne antrenman ekle</button>
      </div>}
    </section>
  )
}

export function History({ onStart }: { onStart: () => void }) {
  const { data } = useStore()
  const [open, setOpen] = useState<Workout | null>(null)
  const [past, setPast] = useState<{ on?: string } | null>(null)
  const ws = byNewest(data.workouts)
  const months = [...new Set(ws.map(w => day(w.startedAt, { month: 'long', year: 'numeric' })))]
  return (
    <main className="page">
      <h1>Geçmiş</h1>
      <Calendar ws={ws} onOpen={setOpen} onAdd={on => setPast({ on })} />
      <button className="btn ghost" onClick={() => setPast({})}><Icon n="plus" />Geçmiş antrenman ekle</button>
      {!ws.length && <p className="empty">Bitirdiğin antrenmanlar burada görünecek.</p>}
      {months.map(m => <section key={m}><h2>{m}</h2><div className="list">{ws.filter(w => day(w.startedAt, { month: 'long', year: 'numeric' }) === m).map(w => <HistoryRow key={w.id} w={w} onOpen={setOpen} />)}</div></section>)}
      {past && <PastWorkout on={past.on} onStart={onStart} onClose={() => setPast(null)} />}
      {open && <Detail w={open} onClose={() => setOpen(null)} />}
    </main>
  )
}

function Detail({ w, onClose }: { w: Workout; onClose: () => void }) {
  const { data, saveWorkout, deleteWorkout, saveTemplate, say } = useStore()
  const [edit, setEdit] = useState<{ id: string; arms: boolean; sets: { kg: string; reps: string; hold?: boolean }[] }[] | null>(null)
  const [note, setNote] = useState(w.note)
  const [date, setDate] = useState(() => dayInput(w.startedAt))
  const at = date === dayInput(w.startedAt) ? w.startedAt : timeOnDay(date, data.workouts, Date.now())
  const [pick, setPick] = useState(false)
  const name = (id: string) => data.exercises.find(e => e.id === id)?.name ?? 'Silinmiş hareket'
  const parsed = edit?.map(e => ({ exerciseId: e.id, arms: e.arms, sets: e.sets.map(readSet) }))
  const valid = parsed?.every(e => e.sets.every(Boolean)) && parsed.some(e => e.sets.length)
  // Buradaki her set kaydedilir; o yüzden yeni hareket tek setle gelir, gerisi + ile.
  const newSet = (id: string) => { const [s] = draftSets(before(data.workouts, w.startedAt), id, 1); return { kg: s.kg, reps: s.reps, hold: s.hold } }
  const addSet = (i: number) => setEdit(x => x!.map((e, a) => (a === i ? { ...e, sets: [...e.sets, e.sets.at(-1) ?? newSet(e.id)] } : e)))
  const change = (i: number, j: number, p: object | null) => setEdit(x => x!.map((e, a) => a !== i ? e : { ...e, sets: p ? e.sets.map((s, b) => (b === j ? { ...s, ...p } : s)) : e.sets.filter((_, b) => b !== j) }))
  return (
    <Sheet title={w.name} onClose={onClose}>
      <p>{day(w.startedAt, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}</p>
      {!edit ? <>
        {w.entries.map((e, i) => <div className="det" key={i}><b>{name(e.exerciseId)}</b><span>{e.sets.map(s => setText(s, e.arms)).join('  ·  ')}</span></div>)}
        {w.note && <p>Not: {w.note}</p>}
        <button className="btn ghost" onClick={() => setEdit(w.entries.map(e => ({ id: e.exerciseId, arms: !!e.arms, sets: e.sets.map(s => ({ kg: s.kg ? fmtKg(s.kg) : '', reps: String(s.reps), hold: s.hold })) })))}>Düzenle</button>
        <button className="link" onClick={() => {
          const n = data.templates.filter(t => t.name === w.name || t.name.startsWith(w.name + ' ')).length, name = n ? `${w.name} ${n + 1}` : w.name
          saveTemplate({ id: uid(), name, order: Math.max(-1, ...data.templates.map(t => t.order)) + 1, items: itemsFrom(w.entries) })
          say(`${name} programlarına eklendi.`); onClose()
        }}>Program olarak kaydet</button>
        <button className="link danger" onClick={() => { deleteWorkout(w); onClose() }}>Antrenmanı sil</button>
        <MuscleShare items={w.entries.map(e => ({ exerciseId: e.exerciseId, sets: e.sets.length }))} />
      </> : <>
        <DateField id="edit-date" value={date} bad={at === null} onChange={setDate} />
        {edit.map((e, i) => {
          const ex = data.exercises.find(x => x.id === e.id), sided = !!ex && isSided(ex) && !e.arms
          const setArms = (arms: boolean) => setEdit(x => x!.map((y, a) => (a === i ? { ...y, arms } : y)))
          return (
            <section className="entry" key={i}>
              <header><Thumb ex={ex} /><h3>{name(e.id)}</h3></header>
              {ex?.load?.note && <p className="hint">{ex.load.note}</p>}
              <SetHead ex={ex} arms={e.arms} sets={e.sets} />
              {e.sets.map((s, j) => {
                const n = `${name(e.id)} set ${j + 1}`, kg = parseSet(s.kg, '1')?.kg, v = readSet(s)
                return (
                  <div className={'row' + (v ? '' : ' bad')} key={j}>
                    <span className="no">{j + 1}</span>
                    <Stepper label={`${n} kilo`} value={s.kg} bump={d => (ex ? bumpKg(s.kg, d, ex) : s.kg)} onChange={kg => change(i, j, { kg })} inputMode="decimal" placeholder="VA" />
                    <Stepper label={`${n} ${s.hold ? 'son basamak' : 'tekrar'}`} value={s.reps} bump={d => bumpReps(s.reps, d)} onChange={reps => change(i, j, { reps })} inputMode="numeric" placeholder="0" />
                    <IconBtn n="x" label={`${n} sil`} onClick={() => change(i, j, null)} />
                    {s.hold && <span className="old">{holdText(v, e.arms)}</span>}
                    <span className="old">{e.arms ? v && armText(v.kg, totalReps(v)) : kg && (ex?.barbell || sided) ? plateText(kg, sided ? 0 : data.settings.barKg, sided) : null}</span>
                  </div>
                )
              })}
              <EntryFoot ex={ex} name={name(e.id)} sets={e.sets} onHolds={h => setEdit(x => x!.map((y, a) => (a === i ? { ...y, sets: withHolds(y.sets, h) } : y)))} onAdd={() => addSet(i)} onRemove={() => change(i, e.sets.length - 1, null)} onArms={setArms} />
              {ex && isArms(ex) !== e.arms && <button className="link" onClick={() => setArms(!e.arms)}>{e.arms ? 'Bu antrenmanda iki tarafla birlikte yaptım' : 'Bu antrenmanda da tek tek yaptım'}</button>}
            </section>
          )
        })}
        {!valid && <p className="err" role="alert">En az bir set olmalı ve her sette tekrar sayısı (beklemeli sette son basamak) yazmalı.</p>}
        <button className="btn ghost" onClick={() => setPick(true)}><Icon n="plus" />Hareket ekle</button>
        <label>Not<textarea id="edit-note" rows={2} value={note} onChange={e => setNote(e.target.value)} /></label>
        <button className="btn" disabled={!valid || at === null} onClick={() => {
          saveWorkout({ ...w, startedAt: at!, note: note.trim(), entries: parsed!.map(e => ({ exerciseId: e.exerciseId, ...(e.arms ? { arms: true } : {}), sets: e.sets.filter(s => s !== null) })).filter(e => e.sets.length) }); onClose()
        }}>Değişiklikleri kaydet</button>
        {pick && <ExercisePicker onClose={() => setPick(false)} onPick={id => { setEdit(x => [...x!, { id, arms: isArms(data.exercises.find(e => e.id === id)), sets: [newSet(id)] }]); setPick(false) }} />}
      </>}
    </Sheet>
  )
}

export function Progress() {
  const { data } = useStore()
  const used = data.exercises.filter(e => data.workouts.some(w => w.entries.some(x => x.exerciseId === e.id))).sort((a, b) => a.name.localeCompare(b.name, 'tr'))
  const [sel, setSel] = useState('')
  const [mode, setMode] = useState<'kg' | 'rm' | 'hold'>('kg')
  const id = used.some(e => e.id === sel) ? sel : (used.find(e => e.id === 'bench') ?? used[0])?.id
  if (!id) return <main className="page"><h1>İlerleme</h1><p className="empty">İlk antrenmanını bitirdiğinde hareketlerinin grafiği burada çıkacak.</p></main>
  const all = sessions(data.workouts, id), pickSets = (f: (s: WorkoutSet) => boolean) => all.map(s => ({ ...s, sets: s.sets.filter(f) })).filter(s => s.sets.length)
  const normal = pickSets(s => !s.hold), holds = pickSets(s => !!s.hold)
  const seg = !normal.length || (holds.length > 0 && mode === 'hold') ? 'hold' : mode === 'hold' ? 'kg' : mode
  const ss = seg === 'hold' ? holds : normal, sets = ss.flatMap(s => s.sets)
  const assisted = isAssisted(id), body = sets.every(s => s.kg === 0)
  const val = (s: Session) => body || seg === 'hold' ? Math.max(...s.sets.map(x => x.reps)) : assisted ? Math.min(...s.sets.map(x => x.kg)) : seg === 'kg' ? Math.max(...s.sets.map(x => x.kg)) : Math.max(...s.sets.map(e1rm))
  const pts = ss.map(s => ({ at: s.at, v: Math.round(val(s) * 10) / 10 }))
  const top = best(sets, assisted)!, heavy = sets.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a))
  const unit = seg === 'hold' ? 'basamak' : body ? 'tekrar' : 'kg', diff = pts.at(-1)!.v - pts[0].v
  // Kilo artınca basamak düşebilir; o yüzden beklemeli setlerin rekoru kilo kilo gösterilir.
  const steps = [...new Set(sets.map(s => s.kg))].sort((a, b) => (assisted ? a - b : b - a)).slice(0, 6).map(kg => ({ kg, reps: Math.max(...sets.filter(s => s.kg === kg).map(s => s.reps)) }))
  const segs: [typeof seg, string][] = [
    ...(!normal.length ? [] : normal.every(s => s.sets.every(x => x.kg === 0)) ? [['kg', 'En çok tekrar']] : assisted ? [['kg', 'En az destek']] : [['kg', 'En ağır set'], ['rm', 'Tahmini 1RM']]) as [typeof seg, string][],
    ...(holds.length ? [['hold', 'Beklemeli']] : []) as [typeof seg, string][],
  ]
  return (
    <main className="page">
      <h1>İlerleme</h1>
      <label>Hareket<select id="prog-ex" value={id} onChange={e => setSel(e.target.value)}>{used.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
      {segs.length > 1 && <div className="seg" style={{ gridTemplateColumns: `repeat(${segs.length},1fr)` }} role="group" aria-label="Ölçü">{segs.map(([k, t]) => <button key={k} aria-pressed={k === seg || (k === 'kg' && !segs.some(x => x[0] === seg))} onClick={() => setMode(k)}>{t}</button>)}</div>}
      <p className="lead"><strong>{fmtKg(pts.at(-1)!.v)} {unit}</strong>{pts.length > 1 && <> {diff === 0 ? 'ilk kayıtla aynı' : `ilk kayda göre ${diff > 0 ? '+' : '−'}${fmtKg(Math.abs(diff))} ${unit}`}</>}</p>
      <Chart pts={pts} unit={unit} />
      <h2>Rekorlar</h2>
      <dl className="recs">
        {seg === 'hold' ? steps.map(s => <div key={s.kg}><dt>{s.kg ? `${fmtKg(s.kg)} kg${assisted ? ' destek' : ''}` : 'Vücut ağırlığı'}</dt><dd>1→{s.reps}</dd></div>) : body ? <div><dt>En çok tekrar</dt><dd>{top.reps}</dd></div> : assisted ? <div><dt>En az destek</dt><dd>{fmtKg(top.kg)} kg × {top.reps}</dd></div> : <>
          <div><dt>En ağır set</dt><dd>{fmtKg(heavy.kg)} kg × {heavy.reps}</dd></div>
          <div><dt>Tahmini 1RM</dt><dd>{fmtKg(Math.round(e1rm(top) * 10) / 10)} kg</dd></div></>}
        <div><dt>Seans</dt><dd>{ss.length}</dd></div>
      </dl>
      {seg === 'hold' && <p className="hint">Basamak, beklemeli sette tamamladığın en yüksek tekrar ve saniyedir. Bu setler en ağır set ve 1RM hesabına girmez.</p>}
      {assisted && !body && <p className="hint">Buradaki kilo makinenin verdiği destektir. Azaldıkça daha çok kendi ağırlığını çekiyorsun.</p>}
      {!body && !assisted && seg !== 'hold' && <p className="hint">1RM, tek tekrarda kaldırabileceğin ağırlığın tahminidir (Epley formülü). 10 tekrarın üstünde sapması artar.</p>}
    </main>
  )
}

function Chart({ pts, unit }: { pts: { at: number; v: number }[]; unit: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(340)
  const [on, setOn] = useState<number | null>(null)
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect() }, [])
  useEffect(() => setOn(null), [pts.length, unit])
  const H = 220, l = 40, r = 14, t = 30, b = 26
  const vs = pts.map(p => p.v), lo0 = Math.min(...vs), hi0 = Math.max(...vs)
  const span = Math.max(hi0 - lo0, 4), step = [1, 2, 5, 10, 20, 50, 100, 200].find(s => span / s <= 4) ?? 500
  const lo = Math.max(0, Math.floor(lo0 / step) * step - (hi0 === lo0 ? step : 0)), hi = Math.ceil((hi0 + step * 0.2) / step) * step
  const a = pts[0].at, z = pts.at(-1)!.at
  const x = (n: number) => (z === a ? (l + w - r) / 2 : l + ((n - a) / (z - a)) * (w - l - r)), y = (v: number) => t + (1 - (v - lo) / (hi - lo)) * (H - t - b)
  const d = (n: number) => day(n, { day: 'numeric', month: 'short' })
  const i = Math.min(on ?? pts.length - 1, pts.length - 1), p = pts[i]
  const near = (cx: number) => { const px = cx - box.current!.getBoundingClientRect().left; setOn(pts.reduce((m, q, j) => (Math.abs(x(q.at) - px) < Math.abs(x(pts[m].at) - px) ? j : m), 0)) }
  return (
    <div ref={box} className="chart">
      <svg width={w} height={H} role="img" aria-label={`${pts.length} seans, ${fmtKg(pts[0].v)} ${unit} ile başlayıp ${fmtKg(pts.at(-1)!.v)} ${unit} oldu`} onPointerDown={e => near(e.clientX)} onPointerMove={e => near(e.clientX)}>
        {Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, k) => lo + k * step).map(v => <g key={v}><line className="grid" x1={l} x2={w - r} y1={y(v)} y2={y(v)} /><text x={l - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        <polyline points={pts.map(q => `${x(q.at)},${y(q.v)}`).join(' ')} />
        {pts.map((q, j) => <circle key={j} cx={x(q.at)} cy={y(q.v)} r={j === i ? 6 : 3.5} className={j === i ? 'sel' : ''} />)}
        <text x={l} y={H - 6}>{d(a)}</text>{z !== a && <text x={w - r} y={H - 6} textAnchor="end">{d(z)}</text>}
        <text className="val" x={Math.max(l + 50, Math.min(w - r - 50, x(p.at)))} y={14} textAnchor="middle">{d(p.at)}: {fmtKg(p.v)} {unit}</text>
      </svg>
    </div>
  )
}

export function SettingsView() {
  const { data, saveSettings, saveExercise, replace, say } = useStore()
  const file = useRef<HTMLInputElement>(null)
  const [incoming, setIncoming] = useState<ReturnType<typeof parseBackup> | null>(null)
  const [wipe, setWipe] = useState(false)
  const s = data.settings
  const backup = async () => {
    const text = JSON.stringify({ app: 'antreman-defteri', version: 1, exportedAt: new Date().toISOString(), exercises: data.exercises, templates: data.templates, workouts: data.workouts, settings: s }, null, 1)
    if (DEMO) {
      try { await navigator.clipboard.writeText(text); say('Yedek panoya kopyalandı.') } catch { say('Bu önizlemede kopyalanamadı.') }
      return
    }
    const d = new Date(), name = `antreman-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`
    const f = new File([text], name, { type: 'application/json' })
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(f); a.download = name; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
  const read = async (f?: File) => {
    if (!f) return
    try { setIncoming(parseBackup(await f.text())) } catch (e) { say((e as Error).message) }
    file.current!.value = ''
  }
  return (
    <main className="page">
      <h1>Ayarlar</h1>
      <label>Bar ağırlığı<select id="set-bar" value={s.barKg} onChange={e => saveSettings({ ...s, barKg: +e.target.value })}>{[10, 15, 20].map(n => <option key={n} value={n}>{n} kg</option>)}</select></label>
      <h2>Yedek</h2>
      <p>Kayıtların yalnızca bu cihazda. Uygulamayı silersen kaybolur, ara sıra yedek al. Hareketlere eklediğin fotoğraf ve videolar yedeğe girmez.</p>
      <button className="btn" onClick={backup}>{DEMO ? 'Yedeği kopyala' : 'Yedek al'}</button>
      <button className="btn ghost" onClick={() => file.current!.click()}>Yedekten geri yükle</button>
      <input ref={file} id="restore" type="file" accept="application/json,.json" hidden onChange={e => read(e.target.files?.[0])} />
      <h2>Hareketlerim</h2>
      <p>Resme dokunup nasıl yapıldığını görebilir, kendi fotoğraf ve videonu ekleyebilirsin. Gizlediğin hareket seçim listesinden çıkar, geçmiş kayıtları kalır.</p>
      {GROUPS.map(g => ({ g, xs: data.exercises.filter(e => e.group === g).sort((a, b) => a.name.localeCompare(b.name, 'tr')) })).filter(x => x.xs.length).map(({ g, xs }) => <details className="grp" key={g}><summary>{g}<small>{xs.length} hareket</small></summary><div className="list">{xs.map(e => (
        <div className={'exr' + (e.archived ? ' off' : '')} key={e.id}><Thumb ex={e} /><span><b>{e.name}</b><small>{e.group}</small></span><button className="sm" onClick={() => saveExercise({ ...e, archived: !e.archived })}>{e.archived ? 'Göster' : 'Gizle'}</button></div>))}</div></details>)}
      <button className="link danger" onClick={() => setWipe(true)}>Tüm verileri sil</button>
      <p className="hint">Hareket çizimleri: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener noreferrer">Everkinetic</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Yeniden boyutlandırıldı. Destekli barfiks ve makine row çizimleri: <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noopener noreferrer">Workout Guide (Bryl Lim)</a>, aynı lisans. Yeniden boyutlandırıldı, çizgileri temizlendi. Vücut haritası: <a href="https://github.com/hawkbt/muscle-body-map" target="_blank" rel="noopener noreferrer">muscle-body-map (Jaseb Meza)</a>, MIT lisansı.</p>
      {incoming && <Sheet title="Yedeği yükle" onClose={() => setIncoming(null)}>
        <p>Yedekte {incoming.workouts.length} antrenman var. Bu cihazdaki {data.workouts.length} antrenmanın ve ayarların yerine geçecek.</p>
        <button className="btn red" onClick={() => { replace({ ...incoming, active: null }); setIncoming(null); say('Yedek yüklendi.') }}>Değiştir ve yükle</button></Sheet>}
      {wipe && <Sheet title="Tüm veriler silinsin mi?" onClose={() => setWipe(false)}>
        <p>Antrenmanların, programların, eklediğin hareketler, fotoğraflar ve videolar silinir. Yedeğin yoksa geri getiremezsin.</p>
        <button className="btn red" onClick={() => { replace(fresh()); clearMedia().then(() => say('Veriler silindi.'), () => say('Fotoğraf ve videolar silinemedi.')); setWipe(false) }}>Hepsini sil</button></Sheet>}
    </main>
  )
}
