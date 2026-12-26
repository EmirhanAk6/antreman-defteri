import { useState } from 'react'
import { useStore } from './store.tsx'
import { Bar, ExercisePicker, Icon, IconBtn, Sheet } from './ui.tsx'
import { Thumb } from './Media.tsx'
import { LoadSheet } from './Load.tsx'
import { before, bumpKg, bumpReps, dayInput, draftSets, finishDraft, fmtKg, isAssisted, isRecord, isSided, parseSet, sessions, stepOf, uid } from './logic.ts'
import type { DraftEntry, DraftSet } from './types.ts'

type StepperProps = { label: string; value: string; bump: (dir: 1 | -1) => string; onChange: (v: string) => void; inputMode: 'decimal' | 'numeric'; placeholder: string }
function Stepper({ label, value, bump, onChange, inputMode, placeholder }: StepperProps) {
  const less = bump(-1), more = bump(1)
  return (
    <div className="step">
      <button aria-label={`${label} azalt`} disabled={less === value} onClick={() => onChange(less)}><Icon n="minus" /></button>
      <input inputMode={inputMode} autoComplete="off" aria-label={label} placeholder={placeholder} value={value} onFocus={e => e.target.select()} onChange={e => onChange(e.target.value)} />
      <button aria-label={`${label} artır`} disabled={more === value} onClick={() => onChange(more)}><Icon n="plus" /></button>
    </div>
  )
}

function EntryCard({ entry, index, count }: { entry: DraftEntry; index: number; count: number }) {
  const { data, updateActive, say } = useStore()
  const [bad, setBad] = useState<string | null>(null)
  const [load, setLoad] = useState(false)
  const ex = data.exercises.find(e => e.id === entry.exerciseId)
  const earlier = before(data.workouts, data.active!.startedAt)
  const past = sessions(earlier, entry.exerciseId), last = past.at(-1)
  const day = last && new Date(last.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
  const edit = (f: (e: DraftEntry) => DraftEntry) => updateActive(d => ({ ...d, entries: d.entries.map(e => (e.id === entry.id ? f(e) : e)) }))
  const change = (s: DraftSet, p: Partial<DraftSet>) => {
    setBad(null)
    edit(e => ({ ...e, sets: e.sets.map(x => {
      if (x.id !== s.id) return x
      const n = { ...x, ...p }
      return { ...n, done: n.done && !!parseSet(n.kg, n.reps) }
    }) }))
  }
  const toggle = (s: DraftSet) => {
    if (s.done) return change(s, { done: false })
    if (!parseSet(s.kg, s.reps)) { setBad(s.id); return }
    change(s, { done: true })
  }
  const move = (by: number) => updateActive(d => {
    const e = [...d.entries]; [e[index], e[index + by]] = [e[index + by], e[index]]
    return { ...d, entries: e }
  })
  const removeEntry = () => {
    updateActive(d => ({ ...d, entries: d.entries.filter(e => e.id !== entry.id) }))
    say(`${ex?.name} çıkarıldı.`, () => updateActive(d => ({ ...d, entries: [...d.entries.slice(0, index), entry, ...d.entries.slice(index)] })))
  }
  const addSet = () => edit(e => {
    const l = e.sets.at(-1)
    return { ...e, sets: [...e.sets, l ? { ...l, id: uid(), done: false } : draftSets(earlier, e.exerciseId, 1)[0]] }
  })
  // Plaka gösterimi sıradaki dolu seti, yoksa son dolu seti izler.
  const filled = entry.sets.filter(s => s.kg.trim()), current = filled.find(s => !s.done) ?? filled.at(-1)
  const kg = current && parseSet(current.kg, '1')?.kg
  const doneBefore = (i: number) => entry.sets.slice(0, i).filter(s => s.done).map(s => parseSet(s.kg, s.reps)!)
  return (
    <section className="entry">
      <header>
        <Thumb ex={ex} />
        <h2>{ex?.name ?? 'Silinmiş hareket'}</h2>
        <IconBtn n="up" label={`${ex?.name} yukarı`} onClick={() => move(-1)} disabled={index === 0} />
        <IconBtn n="down" label={`${ex?.name} aşağı`} onClick={() => move(1)} disabled={index === count - 1} />
        <IconBtn n="x" label={`${ex?.name} çıkar`} onClick={removeEntry} />
      </header>
      {ex?.barbell && kg ? <Bar kg={kg} bar={data.settings.barKg} /> : ex && isSided(ex) && kg ? <Bar kg={kg} bar={0} machine /> : null}
      {ex?.load?.note && <p className="hint">{ex.load.note}</p>}
      <div className="row head"><span>Set</span><span>{isAssisted(entry.exerciseId) ? 'Destek (kg)' : ex && isSided(ex) ? 'Toplam kg' : 'kg'}</span><span>Tekrar</span><span /></div>
      {entry.sets.map((s, i) => {
        const v = s.done ? parseSet(s.kg, s.reps) : null, old = last?.sets[i], n = `${ex?.name} set ${i + 1}`
        return (
          <div key={s.id} className={'row' + (s.done ? ' done' : '') + (bad === s.id ? ' bad' : '')}>
            <span className="no">{i + 1}</span>
            <Stepper label={`${n} kilo`} value={s.kg} bump={d => (ex ? bumpKg(s.kg, d, ex) : s.kg)} onChange={kg => change(s, { kg })} inputMode="decimal" placeholder="VA" />
            <Stepper label={`${n} tekrar`} value={s.reps} bump={d => bumpReps(s.reps, d)} onChange={reps => change(s, { reps })} inputMode="numeric" placeholder="0" />
            <button className="tick" aria-label={`${n} tamam`} aria-pressed={s.done} onClick={() => toggle(s)}><Icon n="check" /></button>
            <span className="old">{v && isRecord(past, doneBefore(i), v, isAssisted(entry.exerciseId)) && <b className="pr">Rekor</b>}{old ? `${day}: ${old.kg ? fmtKg(old.kg) : 'VA'} × ${old.reps}` : null}</span>
          </div>
        )
      })}
      {bad && <p className="err" role="alert">Tekrar sayısını gir. Kilo boşsa vücut ağırlığı (VA) sayılır.</p>}
      <div className="mini">
        <div className="sets">
          <button aria-label={`${ex?.name} son seti sil`} disabled={entry.sets.length < 2} onClick={() => edit(e => ({ ...e, sets: e.sets.slice(0, -1) }))}><Icon n="minus" /></button>
          <span>{entry.sets.length} set</span>
          <button aria-label={`${ex?.name} set ekle`} onClick={addSet}><Icon n="plus" /></button>
        </div>
        {ex && <button className="loadbtn" aria-label={`${ex.name} ağırlık ayarı`} onClick={() => setLoad(true)}><Icon n="gear" />{ex.load?.list ? 'Kilo listesi' : `± ${fmtKg(stepOf(ex))} kg`}</button>}
      </div>
      {load && ex && <LoadSheet ex={ex} onClose={() => setLoad(false)} />}
    </section>
  )
}

export function ActiveWorkout({ onDone }: { onDone: (saved: boolean) => void }) {
  const { data, updateActive, setActive, finish, say } = useStore()
  const [pick, setPick] = useState(false)
  const [ask, setAsk] = useState<'finish' | 'cancel' | null>(null)
  const a = data.active!
  const all = a.entries.flatMap(e => e.sets), done = all.filter(s => s.done).length
  const save = () => {
    const w = finishDraft(a)
    if (!w) return
    finish(w); onDone(true)
  }
  const cancel = () => { setActive(null); onDone(false); say('Antrenman iptal edildi.', () => setActive(a)) }
  return (
    <div className="active">
      <header className="ahead">
        <div><h1>{a.name}</h1><p>{dayInput(a.startedAt) !== dayInput(Date.now()) && `${new Date(a.startedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} · `}{done}/{all.length} set tamam</p></div>
        <button className="btn light" onClick={() => setAsk('finish')}>Bitir</button>
      </header>
      <main>
        {a.entries.map((e, i) => <EntryCard key={e.id} entry={e} index={i} count={a.entries.length} />)}
        {!a.entries.length && <p className="empty">İlk hareketini ekleyerek başla.</p>}
        <button className="btn ghost" onClick={() => setPick(true)}><Icon n="plus" />Hareket ekle</button>
        <label className="note">Not<textarea id="note" rows={2} value={a.note} placeholder="Nasıl geçti?" onChange={e => updateActive(d => ({ ...d, note: e.target.value }))} /></label>
        <button className="link danger" onClick={() => setAsk('cancel')}>Antrenmanı iptal et</button>
      </main>
      {pick && <ExercisePicker onClose={() => setPick(false)} onPick={id => {
        updateActive(d => ({ ...d, entries: [...d.entries, { id: uid(), exerciseId: id, sets: draftSets(before(data.workouts, a.startedAt), id, 3) }] }))
        setPick(false)
      }} />}
      {ask === 'finish' && <Sheet title="Antrenmanı bitir" onClose={() => setAsk(null)}>
        <p>{done === 0 ? 'Henüz işaretlenmiş set yok. Yaptığın setleri ✓ ile işaretle, yalnızca onlar kaydedilir.'
          : done < all.length ? `${done} set kaydedilecek. İşaretlemediğin ${all.length - done} set kaydedilmeyecek.` : `${done} setin tamamı kaydedilecek.`}</p>
        <button className="btn" disabled={!done} onClick={save}>Kaydet ve bitir</button>
      </Sheet>}
      {ask === 'cancel' && <Sheet title="İptal edilsin mi?" onClose={() => setAsk(null)}>
        <p>Bu antrenmanda girdiğin setler kaydedilmeyecek.</p>
        <button className="btn red" onClick={cancel}>Kaydetmeden çık</button>
      </Sheet>}
    </div>
  )
}
