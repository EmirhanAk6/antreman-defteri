import { useState } from 'react'
import { useStore } from './store.tsx'
import { Bar, ExercisePicker, Icon, IconBtn, Sheet } from './ui.tsx'
import { Thumb } from './Media.tsx'
import { before, dayInput, draftSets, finishDraft, fmtKg, isAssisted, isRecord, parseSet, sessions, uid } from './logic.ts'
import type { DraftEntry, DraftSet } from './types.ts'

function EntryCard({ entry, index, count }: { entry: DraftEntry; index: number; count: number }) {
  const { data, updateActive, say } = useStore()
  const [bad, setBad] = useState<string | null>(null)
  const ex = data.exercises.find(e => e.id === entry.exerciseId)
  const earlier = before(data.workouts, data.active!.startedAt)
  const past = sessions(earlier, entry.exerciseId), last = past.at(-1)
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
  const current = entry.sets.find(s => !s.done) ?? entry.sets.at(-1)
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
      {ex?.barbell && kg ? <Bar kg={kg} bar={data.settings.barKg} /> : null}
      <div className="row head"><span>Set</span><span>{last ? new Date(last.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : 'Önceki'}</span><span>{isAssisted(entry.exerciseId) ? 'Destek' : 'kg'}</span><span>Tekrar</span><span /></div>
      {entry.sets.map((s, i) => {
        const v = s.done ? parseSet(s.kg, s.reps) : null, old = last?.sets[i], n = `${ex?.name} set ${i + 1}`
        return (
          <div key={s.id} className={'row' + (s.done ? ' done' : '') + (bad === s.id ? ' bad' : '')}>
            <span className="no">{i + 1}</span>
            <span className="old">{v && isRecord(past, doneBefore(i), v, isAssisted(entry.exerciseId)) ? <b className="pr">Rekor</b> : old ? `${old.kg ? fmtKg(old.kg) : 'VA'} × ${old.reps}` : '–'}</span>
            <input inputMode="decimal" autoComplete="off" aria-label={`${n} kilo`} placeholder="VA" value={s.kg} onFocus={e => e.target.select()} onChange={e => change(s, { kg: e.target.value })} />
            <input inputMode="numeric" autoComplete="off" aria-label={`${n} tekrar`} placeholder="0" value={s.reps} onFocus={e => e.target.select()} onChange={e => change(s, { reps: e.target.value })} />
            <button className="tick" aria-label={`${n} tamam`} aria-pressed={s.done} onClick={() => toggle(s)}><Icon n="check" /></button>
          </div>
        )
      })}
      {bad && <p className="err" role="alert">Tekrar sayısını gir. Kilo boşsa vücut ağırlığı (VA) sayılır.</p>}
      <div className="mini">
        <button onClick={addSet}>Set ekle</button>
        {entry.sets.length > 1 && <button onClick={() => edit(e => ({ ...e, sets: e.sets.slice(0, -1) }))}>Son seti sil</button>}
      </div>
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
