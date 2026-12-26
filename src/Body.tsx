import { useState } from 'react'
import { useStore } from './store.tsx'
import { Sheet } from './ui.tsx'
import { OUTLINE, VIEWS } from './body-shapes.ts'
import { ALL, MUSCLES, cycle, musclesOf, type Muscle, type Worked } from './muscles.ts'
import type { Exercise } from './types.ts'

const names = (xs: Muscle[]) => xs.map(m => MUSCLES[m]).join(', ')
const kind = (w: Worked, m: Muscle | '') => (!m ? undefined : w.main.includes(m) ? 'main' : w.help.includes(m) ? 'help' : undefined)

/** Vücudun önü ve arkası. onTap verilirse kaslara dokunulabilir; aynı iş düğmelerle de yapılabildiği için ekran okuyucuya tek resimdir. */
function BodyMap({ w, onTap }: { w: Worked; onTap?: (m: Muscle) => void }) {
  return (
    <div className={'body' + (onTap ? ' tap' : '')} role="img" aria-label={`Vücut haritası. Ana: ${names(w.main) || 'yok'}. Yardımcı: ${names(w.help) || 'yok'}.`}>
      {VIEWS.map(v => (
        <figure key={v.name}>
          <svg viewBox="12 4 176 414">
            {OUTLINE.map((d, i) => <path key={i} className="skin" d={d} />)}
            {v.parts.map(({ m, d }, i) => <path key={i} className={kind(w, m)} d={d} onClick={m && onTap ? () => onTap(m) : undefined} />)}
          </svg>
          <figcaption>{v.name}</figcaption>
        </figure>
      ))}
    </div>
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
        <BodyMap w={w} />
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
      <BodyMap w={w} onTap={tap} />
      <div className="chips mus" role="group" aria-label="Kaslar">{ALL.map(m => {
        const k = kind(w, m)
        return <button key={m} className={k} aria-label={`${MUSCLES[m]}: ${k === 'main' ? 'ana kas' : k === 'help' ? 'yardımcı kas' : 'seçili değil'}`} onClick={() => tap(m)}>{MUSCLES[m]}{k && <small>{k === 'main' ? 'ana' : 'yardımcı'}</small>}</button>
      })}</div>
      <button className="btn" onClick={() => onSave(w)}>Kaydet</button>
    </Sheet>
  )
}
