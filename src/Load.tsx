import { useState } from 'react'
import { useStore } from './store.tsx'
import { Icon, Sheet } from './ui.tsx'
import { bumpKg, fmtKg, isArms, isAssisted, isSided, parseList, parseSet, sessions, stepOf } from './logic.ts'
import type { Exercise, Load } from './types.ts'

const STEPS = [1, 1.25, 2, 2.5, 5, 10]

/** Harekette kullanılan makinenin ayarı. Kayıtlı kilolara dokunmaz. `onArms`: açık kayıt, değişen "tek tek" seçimini alır. */
export function LoadSheet({ ex, onClose, onArms }: { ex: Exercise; onClose: () => void; onArms?: (arms: boolean) => void }) {
  const { data, saveExercise, say } = useStore()
  const [how, setHow] = useState<'one' | 'sides' | 'arms'>(isSided(ex) ? 'sides' : isArms(ex) ? 'arms' : 'one')
  const sides = how === 'sides', arms = how === 'arms'
  const [mode, setMode] = useState<'step' | 'list'>(ex.load?.list ? 'list' : 'step')
  const [step, setStep] = useState(fmtKg(stepOf(ex)))
  const [list, setList] = useState(ex.load?.list?.map(fmtKg).join('  ') ?? '')
  const [note, setNote] = useState(ex.load?.note ?? '')
  const canSide = !ex.barbell && !isAssisted(ex.id)
  const kgStep = parseSet(step, '1')?.kg || null, kgList = parseList(list)
  const valid = mode === 'step' ? kgStep !== null : kgList !== null
  const load: Load = {
    ...(canSide ? { sides } : {}), ...(arms ? { arms } : {}),
    ...(kgStep ? { step: kgStep } : {}),
    ...(mode === 'list' && kgList ? { list: kgList } : {}),
    ...(note.trim() ? { note: note.trim() } : {}),
  }
  const last = sessions(data.workouts, ex.id).at(-1)?.sets[0].kg || 40
  const next = valid ? parseSet(bumpKg(fmtKg(last), 1, { ...ex, load }), '1')!.kg : last
  const each = (kg: number) => (sides ? ` (her tarafa ${fmtKg(kg / 2)})` : '')
  return (
    <Sheet title="Ağırlık ve makine ayarı" onClose={onClose}>
      <p>{ex.name}. Bu ayar yalnızca bu hareket için geçerli, {onArms ? '"Tek tek" seçimi açık olan antrenmana da uygulanır, diğer kayıtların değişmez.' : 'eski kayıtların değişmez.'}</p>
      {!isAssisted(ex.id) && <div className="fld"><b>Nasıl yapıyorsun?</b>
        <div className="seg col" role="group" aria-label="Nasıl yapıyorsun?">
          <button aria-pressed={how === 'one'} onClick={() => setHow('one')}>{ex.barbell ? 'İki tarafla birlikte' : 'Tek ağırlık, iki tarafla birlikte'}</button>
          {canSide && <button aria-pressed={sides} onClick={() => setHow('sides')}>Makineye sağa ve sola plaka takarak</button>}
          <button aria-pressed={arms} onClick={() => setHow('arms')}>Tek tek, sağ ve sol ayrı</button>
        </div>
        {arms && <p className="hint">Tek tarafın kilosunu ve tekrarını yaz. 7,5 kg ile sağa 8, sola 8 yaptıysan kiloya 7,5, tekrara 8 yazarsın. Toplam iki tarafı da sayar: 7,5 × 16 = 120 kg.</p>}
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
      <button className="btn" disabled={!valid} onClick={() => { saveExercise({ ...ex, load }); if (arms !== isArms(ex)) onArms?.(arms); onClose(); say('Makine ayarı kaydedildi.') }}>Kaydet</button>
    </Sheet>
  )
}

type StepperProps = { label: string; value: string; bump: (dir: 1 | -1) => string; onChange: (v: string) => void; inputMode: 'decimal' | 'numeric'; placeholder: string }
/** Ortasına yazılabilen − + kutusu. */
export function Stepper({ label, value, bump, onChange, inputMode, placeholder }: StepperProps) {
  const less = bump(-1), more = bump(1)
  return (
    <div className="step">
      <button aria-label={`${label} azalt`} disabled={less === value} onClick={() => onChange(less)}><Icon n="minus" /></button>
      <input inputMode={inputMode} autoComplete="off" aria-label={label} placeholder={placeholder} value={value} onFocus={e => e.target.select()} onChange={e => onChange(e.target.value)} />
      <button aria-label={`${label} artır`} disabled={more === value} onClick={() => onChange(more)}><Icon n="plus" /></button>
    </div>
  )
}

/** Set satırlarının başlığı: kilonun ne anlama geldiği makineye göre değişir. */
export const SetHead = ({ ex, arms, sets }: { ex?: Exercise; arms: boolean; sets: { hold?: boolean }[] }) => (
  <div className="row head"><span>Set</span><span>{ex && isAssisted(ex.id) ? 'Destek (kg)' : arms ? 'Tek taraf kg' : ex && isSided(ex) ? 'Toplam kg' : 'kg'}</span><span>{!sets.some(s => s.hold) ? (arms ? 'Taraf başı tekrar' : 'Tekrar') : sets.every(s => s.hold) ? 'Son basamak' : 'Tekrar / basamak'}</span><span /></div>
)

/** Hangi setlerin beklemeli merdiven olduğunu seçtirir. */
function HoldSheet({ name, sets, onSave, onClose }: { name: string; sets: { hold?: boolean }[]; onSave: (holds: boolean[]) => void; onClose: () => void }) {
  const [holds, setHolds] = useState(() => sets.map(s => !!s.hold))
  const all = holds.every(Boolean)
  return (
    <Sheet title="Beklemeli set" onClose={onClose}>
      <p>{name}. 1 tekrar yapıp 1 saniye, 2 tekrar yapıp 2 saniye beklersin ve yapabildiğin yere kadar çıkarsın.</p>
      <p>Kiloyu ve tamamladığın son basamağı yazman yeterli. 8'e kadar çıktıysan 8 yazarsın, uygulama 1 + 2 + … + 8 = 36 tekrar sayar.</p>
      <div className="fld"><b>Hangi setler beklemeli?</b>
        <div className="chips" role="group" aria-label="Hangi setler beklemeli?">
          {holds.map((h, i) => <button key={i} aria-pressed={h} onClick={() => setHolds(x => x.map((y, j) => (j === i ? !y : y)))}>Set {i + 1}</button>)}
          {holds.length > 1 && <button aria-pressed={all} onClick={() => setHolds(x => x.map(() => !all))}>Hepsi</button>}
        </div>
      </div>
      <p className="hint">Türünü değiştirdiğin setin tekrar kutusu boşalır. Bir sonraki antrenmanda setler aynı türle gelir.</p>
      <button className="btn" onClick={() => { onSave(holds); onClose() }}>Tamam</button>
    </Sheet>
  )
}

/** Set satırlarının altı: set sayısı, beklemeli setler ve makine ayarı. */
export function EntryFoot({ ex, name, sets, onAdd, onRemove, onHolds, onArms }: { ex?: Exercise; name: string; sets: { hold?: boolean }[]; onAdd: () => void; onRemove: () => void; onHolds: (holds: boolean[]) => void; onArms?: (arms: boolean) => void }) {
  const [load, setLoad] = useState(false)
  const [hold, setHold] = useState(false)
  const count = sets.length
  return (
    <div className="mini">
      <div className="sets">
        <button aria-label={`${name} son seti sil`} disabled={count < 2} onClick={onRemove}><Icon n="minus" /></button>
        <span>{count} set</span>
        <button aria-label={`${name} set ekle`} onClick={onAdd}><Icon n="plus" /></button>
      </div>
      <button aria-label={`${name} beklemeli set seç`} disabled={!count} onClick={() => setHold(true)}>Beklemeli</button>
      {ex && <button className="loadbtn" aria-label={`${name} ağırlık ayarı`} onClick={() => setLoad(true)}><Icon n="gear" />{ex.load?.list ? 'Kilo listesi' : `± ${fmtKg(stepOf(ex))} kg`}</button>}
      {hold && <HoldSheet name={name} sets={sets} onSave={onHolds} onClose={() => setHold(false)} />}
      {load && ex && <LoadSheet ex={ex} onArms={onArms} onClose={() => setLoad(false)} />}
    </div>
  )
}
