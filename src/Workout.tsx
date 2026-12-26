import { useState } from 'react'
import { useStore } from './store.tsx'
import { Bar, armText, holdText, ExercisePicker, Icon, IconBtn, Sheet } from './ui.tsx'
import { Thumb } from './Media.tsx'
import { EntryFoot, SetHead, Stepper } from './Load.tsx'
import { before, bumpKg, bumpReps, dayInput, draftSets, finishDraft, isArms, isAssisted, isRecord, isSided, parseSet, readSet, sessions, setText, totalReps, uid, withHolds } from './logic.ts'
import type { DraftEntry, DraftSet } from './types.ts'

function EntryCard({ entry, index, count }: { entry: DraftEntry; index: number; count: number }) {
  const { data, updateActive, say } = useStore()
  const [bad, setBad] = useState<string | null>(null)
  const ex = data.exercises.find(e => e.id === entry.exerciseId)
  const name = ex?.name ?? 'Silinmiş hareket'
  const earlier = before(data.workouts, data.active!.startedAt)
  const past = sessions(earlier, entry.exerciseId), last = past.at(-1)
  const day = last && new Date(last.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
  const edit = (f: (e: DraftEntry) => DraftEntry) => updateActive(d => ({ ...d, entries: d.entries.map(e => (e.id === entry.id ? f(e) : e)) }))
  const change = (s: DraftSet, p: Partial<DraftSet>) => {
    setBad(null)
    edit(e => ({ ...e, sets: e.sets.map(x => {
      if (x.id !== s.id) return x
      const n = { ...x, ...p }
      return { ...n, done: n.done && !!readSet(n) }
    }) }))
  }
  const toggle = (s: DraftSet) => {
    if (s.done) return change(s, { done: false })
    if (!readSet(s)) { setBad(s.id); return }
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
  const armSet = current ? readSet(current) : null
  const doneBefore = (i: number) => entry.sets.slice(0, i).filter(s => s.done).map(s => readSet(s)!)
  return (
    <section className="entry">
      <header>
        <Thumb ex={ex} />
        <h2>{name}</h2>
        <IconBtn n="up" label={`${ex?.name} yukarı`} onClick={() => move(-1)} disabled={index === 0} />
        <IconBtn n="down" label={`${ex?.name} aşağı`} onClick={() => move(1)} disabled={index === count - 1} />
        <IconBtn n="x" label={`${ex?.name} çıkar`} onClick={removeEntry} />
      </header>
      {ex?.barbell && kg ? <Bar kg={kg} bar={data.settings.barKg} /> : ex && isSided(ex) && kg ? <Bar kg={kg} bar={0} machine /> : null}
      {isArms(ex) && armSet && <p className="hint">{armText(armSet.kg, totalReps(armSet))}</p>}
      {ex?.load?.note && <p className="hint">{ex.load.note}</p>}
      <SetHead ex={ex} arms={isArms(ex)} sets={entry.sets} />
      {entry.sets.map((s, i) => {
        const v = s.done ? readSet(s) : null, old = last?.sets[i], n = `${ex?.name} set ${i + 1}`
        return (
          <div key={s.id} className={'row' + (s.done ? ' done' : '') + (bad === s.id ? ' bad' : '')}>
            <span className="no">{i + 1}</span>
            <Stepper label={`${n} kilo`} value={s.kg} bump={d => (ex ? bumpKg(s.kg, d, ex) : s.kg)} onChange={kg => change(s, { kg })} inputMode="decimal" placeholder="VA" />
            <Stepper label={`${n} ${s.hold ? 'son basamak' : 'tekrar'}`} value={s.reps} bump={d => bumpReps(s.reps, d)} onChange={reps => change(s, { reps })} inputMode="numeric" placeholder="0" />
            <button className="tick" aria-label={`${n} tamam`} aria-pressed={s.done} onClick={() => toggle(s)}><Icon n="check" /></button>
            {s.hold && <span className="old">{holdText(readSet(s), isArms(ex))}</span>}
            <span className="old">{v && isRecord(past, doneBefore(i), v, isAssisted(entry.exerciseId)) && <b className="pr">Rekor</b>}{old ? `${day}: ${setText(old)}` : null}</span>
          </div>
        )
      })}
      {bad && <p className="err" role="alert">{entry.sets.find(s => s.id === bad)?.hold ? 'Çıktığın son basamağı gir.' : 'Tekrar sayısını gir.'} Kilo boşsa vücut ağırlığı (VA) sayılır.</p>}
      <EntryFoot ex={ex} name={name} sets={entry.sets} onHolds={h => { setBad(null); edit(e => ({ ...e, sets: withHolds(e.sets, h).map(s => (s.reps ? s : { ...s, done: false })) })) }} onAdd={addSet} onRemove={() => edit(e => ({ ...e, sets: e.sets.slice(0, -1) }))} />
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
    const w = finishDraft(a, data.exercises)
    if (!w) return
    finish(w); onDone(true)
  }
  const cancel = () => { setActive(null); onDone(false); say('Antrenman iptal edildi.', () => setActive(a)) }
  return (
    <div className="active">
      <header className="ahead">
        <div><h1>{a.name}</h1><p>{dayInput(a.startedAt) !== dayInput(Date.now()) && `${new Date(a.startedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} · `}{done}/{all.length} set tamam</p></div>
        <button className="btn line" aria-label="Antrenmanı iptal et" onClick={() => setAsk('cancel')}>İptal et</button>
        <button className="btn light" aria-label="Antrenmanı bitir" onClick={() => setAsk('finish')}>Bitir</button>
      </header>
      <main>
        {a.entries.map((e, i) => <EntryCard key={e.id} entry={e} index={i} count={a.entries.length} />)}
        {!a.entries.length && <p className="empty">İlk hareketini ekleyerek başla.</p>}
        <button className="btn ghost" onClick={() => setPick(true)}><Icon n="plus" />Hareket ekle</button>
        <label className="note">Not<textarea id="note" rows={2} value={a.note} placeholder="Nasıl geçti?" onChange={e => updateActive(d => ({ ...d, note: e.target.value }))} /></label>
      </main>
      {pick && <ExercisePicker onClose={() => setPick(false)} onPick={id => {
        updateActive(d => ({ ...d, entries: [...d.entries, { id: uid(), exerciseId: id, sets: draftSets(before(data.workouts, a.startedAt), id, 3) }] }))
        setPick(false)
      }} />}
      {ask === 'finish' && <Sheet top title="Antrenmanı bitir" onClose={() => setAsk(null)}>
        <p>{done === 0 ? 'Henüz işaretlenmiş set yok. Yaptığın setleri ✓ ile işaretle, yalnızca onlar kaydedilir.'
          : done < all.length ? `${done} set kaydedilecek. İşaretlemediğin ${all.length - done} set kaydedilmeyecek.` : `${done} setin tamamı kaydedilecek.`}</p>
        <button className="btn" disabled={!done} onClick={save}>Kaydet ve bitir</button>
      </Sheet>}
      {ask === 'cancel' && <Sheet top title="Antrenman iptal edilsin mi?" onClose={() => setAsk(null)}>
        <p>Bu antrenmanda girdiğin setler kaydedilmeyecek.</p>
        <button className="btn red" onClick={cancel}>Kaydetmeden çık</button>
      </Sheet>}
    </div>
  )
}
