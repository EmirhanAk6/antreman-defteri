import { useState } from 'react'
import { useStore } from './store.tsx'
import { Sheet } from './ui.tsx'
import { OUTLINE, VIEWS } from './body-shapes.ts'
import { ALL, MUSCLES, cycle, muscleShare, musclesOf, type Muscle, type Worked } from './muscles.ts'
import { fmtKg } from './logic.ts'
import type { Exercise } from './types.ts'

const names = (xs: Muscle[]) => xs.map(m => MUSCLES[m]).join(', ')
const kind = (w: Worked, m: Muscle | '') => (!m ? undefined : w.main.includes(m) ? 'main' : w.help.includes(m) ? 'help' : undefined)

type Look = { className?: string; opacity?: number }
/** Vücudun önü ve arkası. onTap verilirse kaslara dokunulabilir; aynı iş düğmelerle de yapılabildiği için ekran okuyucuya tek resimdir. */
function BodyMap({ look, label, onTap }: { look: (m: Muscle) => Look; label: string; onTap?: (m: Muscle) => void }) {
  return (
    <div className={'body' + (onTap ? ' tap' : '')} role="img" aria-label={`Vücut haritası. ${label}`}>
      {VIEWS.map(v => (
        <figure key={v.name}>
          <svg viewBox="12 4 176 414">
            {OUTLINE.map((d, i) => <path key={i} className="skin" d={d} />)}
            {v.parts.map(({ m, d }, i) => {
              const { className, opacity } = m ? look(m) : {}
              return <path key={i} className={className} fillOpacity={opacity} d={d} onClick={m && onTap ? () => onTap(m) : undefined} />
            })}
          </svg>
          <figcaption>{v.name}</figcaption>
        </figure>
      ))}
    </div>
  )
}

const roles = (w: Worked) => ({ look: (m: Muscle) => ({ className: kind(w, m) }), label: `Ana: ${names(w.main) || 'yok'}. Yardımcı: ${names(w.help) || 'yok'}.` })

/** Bir antrenmanın veya programın setlerinin kaslara dağılımı: harita ve yüzdeler. */
export function MuscleShare({ items }: { items: { exerciseId: string; sets: number }[] }) {
  const { data } = useStore()
  const { rows, each, unknown } = muscleShare(items, data.exercises)
  if (!rows.length && !unknown.length) return null
  const top = Math.max(...each.values())
  return (
    <section className="muscles share">
      <h3>Kas dağılımı</h3>
      {rows.length > 0 && <>
        <BodyMap label={rows.map(r => `${r.name} yüzde ${r.pct}`).join(', ')} look={m => (each.has(m) ? { className: 'main', opacity: 0.25 + 0.75 * each.get(m)! / top } : {})} />
        <p className="hint">Renk ne kadar canlıysa o kas o kadar çok set çalışıyor.</p>
        <ul>{rows.map(r => (
          <li key={r.name}>
            <b>{r.name}</b><strong>%{r.pct}</strong>
            <i aria-hidden="true"><i style={{ width: `${r.sets / rows[0].sets * 100}%` }} /></i>
            <small>{fmtKg(r.sets)} set{r.muscles.length > 1 && ` · ${names(r.muscles)}`}</small>
          </li>
        ))}</ul>
        <p className="hint">Her set ana kasa 1, yardımcı kasa yarım set sayılır. Kilo ve tekrar hesaba girmez.</p>
      </>}
      {unknown.length > 0 && <p className="hint">Kasları bilinmediği için hesaba girmeyen: {unknown.join(', ')}. Hareketin resmine dokunup kaslarını seçebilirsin.</p>}
    </section>
  )
}

/** Hareketin ayrıntısındaki bölüm. Kullanıcının kendi hareketinde kaslar değiştirilebilir. */
export function MusclesWorked({ ex: given, own }: { ex: Exercise; own: boolean }) {
  const { data, saveExercise, say } = useStore()
  const [edit, setEdit] = useState(false)
  const ex = data.exercises.find(e => e.id === given.id) ?? given
  const w = musclesOf(ex), any = w.main.length + w.help.length > 0
  return (
    <section className="muscles">
      <h3>Çalışan kaslar</h3>
      {any ? <>
        <BodyMap {...roles(w)} />
        <dl>
          {w.main.length > 0 && <div><dt><i className="main" />Ana</dt><dd>{names(w.main)}</dd></div>}
          {w.help.length > 0 && <div><dt><i className="help" />Yardımcı</dt><dd>{names(w.help)}</dd></div>}
        </dl>
      </> : <p>Bu hareket için kas seçilmemiş.</p>}
      {own && any && w.guess && <p className="hint">Hareketin adından, tarifinden ve kas grubundan tahmin edildi.</p>}
      {own && <button className="btn ghost" onClick={() => setEdit(true)}>{any ? 'Kasları düzenle' : 'Kasları seç'}</button>}
      {edit && <MuscleSheet init={w} onClose={() => setEdit(false)} onSave={muscles => { saveExercise({ ...ex, muscles }); setEdit(false); say('Çalışan kaslar kaydedildi.') }} />}
    </section>
  )
}

export function MuscleSheet({ init, onSave, onClose }: { init: Worked; onSave: (w: Worked) => void; onClose: () => void }) {
  const [w, setW] = useState<Worked>({ main: init.main, help: init.help })
  const tap = (m: Muscle) => setW(x => cycle(x, m))
  return (
    <Sheet title="Çalışan kaslar" onClose={onClose}>
      <p>Vücutta veya listede kasa dokun. Bir dokunuş ana kas, ikinci dokunuş yardımcı kas yapar, üçüncüsü kaldırır.</p>
      <BodyMap {...roles(w)} onTap={tap} />
      <div className="chips mus" role="group" aria-label="Kaslar">{ALL.map(m => {
        const k = kind(w, m)
        return <button key={m} className={k} aria-label={`${MUSCLES[m]}: ${k === 'main' ? 'ana kas' : k === 'help' ? 'yardımcı kas' : 'seçili değil'}`} onClick={() => tap(m)}>{MUSCLES[m]}{k && <small>{k === 'main' ? 'ana' : 'yardımcı'}</small>}</button>
      })}</div>
      <button className="btn" onClick={() => onSave(w)}>Kaydet</button>
    </Sheet>
  )
}
