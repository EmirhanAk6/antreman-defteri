import { useState } from 'react'
import { useStore } from './store.tsx'
import { Sheet } from './ui.tsx'
import { bumpKg, fmtKg, isAssisted, isSided, parseList, parseSet, sessions, stepOf } from './logic.ts'
import type { Exercise, Load } from './types.ts'

const STEPS = [1, 1.25, 2, 2.5, 5, 10]

/** Harekette kullanılan makinenin ayarı. Kayıtlı kilolara dokunmaz. */
export function LoadSheet({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  const { data, saveExercise, say } = useStore()
  const [sides, setSides] = useState(isSided(ex))
  const [mode, setMode] = useState<'step' | 'list'>(ex.load?.list ? 'list' : 'step')
  const [step, setStep] = useState(fmtKg(stepOf(ex)))
  const [list, setList] = useState(ex.load?.list?.map(fmtKg).join('  ') ?? '')
  const [note, setNote] = useState(ex.load?.note ?? '')
  const canSide = !ex.barbell && !isAssisted(ex.id)
  const kgStep = parseSet(step, '1')?.kg || null, kgList = parseList(list)
  const valid = mode === 'step' ? kgStep !== null : kgList !== null
  const load: Load = {
    ...(canSide ? { sides } : {}),
    ...(kgStep ? { step: kgStep } : {}),
    ...(mode === 'list' && kgList ? { list: kgList } : {}),
    ...(note.trim() ? { note: note.trim() } : {}),
  }
  const last = sessions(data.workouts, ex.id).at(-1)?.sets[0].kg || 40
  const next = valid ? parseSet(bumpKg(fmtKg(last), 1, { ...ex, load }), '1')!.kg : last
  const each = (kg: number) => (sides ? ` (her tarafa ${fmtKg(kg / 2)})` : '')
  return (
    <Sheet title="Ağırlık ve makine ayarı" onClose={onClose}>
      <p>{ex.name}. Bu ayar yalnızca bu hareket için geçerli, eski kayıtların değişmez.</p>
      {canSide && <div className="fld"><b>Ağırlık nasıl ayarlanıyor?</b>
        <div className="seg" role="group" aria-label="Ağırlık nasıl ayarlanıyor?">
          <button aria-pressed={!sides} onClick={() => setSides(false)}>Tek ağırlık</button>
          <button aria-pressed={sides} onClick={() => setSides(true)}>Sağa ve sola plaka</button>
        </div>
        {sides && <p className="hint">Kiloyu iki tarafın toplamı olarak yaz. Sağa 20, sola 20 taktıysan 40 yazarsın, uygulama her tarafa düşeni gösterir.</p>}
      </div>}
      <div className="fld"><b>+ ve − nasıl değiştirsin?</b>
        <div className="seg" role="group" aria-label="+ ve − nasıl değiştirsin?">
          <button aria-pressed={mode === 'step'} onClick={() => setMode('step')}>Eşit kademe</button>
          <button aria-pressed={mode === 'list'} onClick={() => setMode('list')}>Kilo listesi</button>
        </div>
      </div>
      {mode === 'step' ? <>
        <div className="chips" role="group" aria-label="Hazır kademeler">{STEPS.map(n => <button key={n} aria-pressed={kgStep === n} onClick={() => setStep(fmtKg(n))}>{fmtKg(n)}</button>)}</div>
        <label className={kgStep ? '' : 'bad'}>{sides ? 'Kademe (iki tarafın toplamı, kg)' : 'Kademe (kg)'}<input id="load-step" inputMode="decimal" autoComplete="off" value={step} onFocus={e => e.target.select()} onChange={e => setStep(e.target.value)} /></label>
        {!kgStep && <p className="err" role="alert">0'dan büyük bir kilo yaz.</p>}
      </> : <>
        <label>{sides ? 'Kilolar (iki tarafın toplamı)' : 'Makinedeki kilolar'}<textarea id="load-list" rows={2} autoComplete="off" placeholder="5  12,5  20  27,5  35" value={list} onChange={e => setList(e.target.value)} /></label>
        {kgList ? <p className="hint">{kgList.length} kilo: {kgList.map(fmtKg).join(' · ')}</p>
          : <p className={list.trim() ? 'err' : 'hint'} role={list.trim() ? 'alert' : undefined}>En az iki kilo yaz, aralarına boşluk bırak.</p>}
      </>}
      {valid && next !== last && <p>Örnek: {fmtKg(last)} kg{each(last)} iken + basınca {fmtKg(next)} kg{each(next)} olur.</p>}
      <label>Makine notu<textarea id="load-note" rows={2} placeholder="Örneğin koltuk 4. delikte, göğüs desteği en önde" value={note} onChange={e => setNote(e.target.value)} /></label>
      <button className="btn" disabled={!valid} onClick={() => { saveExercise({ ...ex, load }); onClose(); say('Makine ayarı kaydedildi.') }}>Kaydet</button>
    </Sheet>
  )
}
