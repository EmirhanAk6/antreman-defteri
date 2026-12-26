import { useRef, useState } from 'react'
import { useStore } from './store.tsx'
import { Icon, Sheet } from './ui.tsx'
import { Thumb } from './Media.tsx'
import { GROUPS } from './seed.ts'
import { uid } from './logic.ts'
import { understand, findByDescription, guessGroup, nextQuestion, tagLabel, type Answer } from './find.ts'
import { MuscleSheet } from './Body.tsx'
import { MUSCLES, musclesOf, type Worked } from './muscles.ts'
import type { Exercise } from './types.ts'

/** Listede olmayan hareketi ekler. Ad verilmezse kullanıcıdan istenir. Tarifte plaka geçiyorsa sağa ve sola plaka ayarı açık başlar. */
export function NewExercise({ name: given, group: init, desc, onAdd }: { name?: string; group?: string; desc?: string; onAdd: (id: string) => void }) {
  const { data, saveExercise } = useStore()
  const [typed, setTyped] = useState('')
  const [chosen, setGroup] = useState<string>()
  const [barbell, setBarbell] = useState(false)
  const [muscles, setMuscles] = useState<Worked>()
  const [pick, setPick] = useState(false)
  const name = (given ?? typed).trim(), group = chosen ?? init ?? GROUPS[0]
  const taken = data.exercises.some(e => !e.archived && e.name.toLocaleLowerCase('tr-TR') === name.toLocaleLowerCase('tr-TR'))
  const shown: Worked = muscles ?? musclesOf({ id: '', name, group, desc })
  const add = () => {
    const sides = !barbell && !!desc && understand(desc).tags.has('plakali')
    const e: Exercise = { id: uid(), name, group, barbell, ...(desc ? { desc } : {}), ...(sides ? { load: { sides } } : {}), ...(muscles ? { muscles } : {}) }
    saveExercise(e); onAdd(e.id)
  }
  return (
    <div className="newex">
      {given ? <p>Yeni hareket: <b>{given}</b></p>
        : <label>Hareketin adı<input id="ex-name" value={typed} placeholder="Örneğin Göğüs destekli çekiş" onChange={e => setTyped(e.target.value)} /></label>}
      <label>Kas grubu<select id="ex-group" value={group} onChange={e => setGroup(e.target.value)}>{GROUPS.map(g => <option key={g}>{g}</option>)}</select></label>
      <label className="chk"><input id="ex-bar" type="checkbox" checked={barbell} onChange={e => setBarbell(e.target.checked)} />Bar ile yapılıyor (plaka hesabı göster)</label>
      <div className="musrow"><span><b>Çalışan kaslar</b><small>{[...shown.main, ...shown.help].map(m => MUSCLES[m]).join(', ') || 'Seçilmedi'}</small></span><button className="sm" onClick={() => setPick(true)}>Seç</button></div>
      {pick && <MuscleSheet init={shown} onClose={() => setPick(false)} onSave={w => { setMuscles(w); setPick(false) }} />}
      {taken && <p className="err" role="alert">Bu adda bir hareket zaten var.</p>}
      <button className="btn" disabled={!name || taken} onClick={add}>Ekle</button>
    </div>
  )
}

const FIRST = 6
/** Kullanıcı hareketi kendi sözleriyle anlatır; çok sonuç çıkarsa sorularla daraltılır. */
export function Describe({ initial, onPick, onBack, onClose }: { initial: string; onPick: (id: string) => void; onBack: () => void; onClose: () => void }) {
  const { data } = useStore()
  const [text, setText] = useState(initial)
  const [answers, setAnswers] = useState<(Answer & { label: string })[]>([])
  const [more, setMore] = useState(false)
  const [own, setOwn] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  const said = text.trim()
  const found = said ? findByDescription(data.exercises, text, answers) : []
  const question = nextQuestion(data.exercises, text, answers)
  const write = (v: string) => { setText(v); setAnswers([]); setMore(false) }
  const answer = (tag: Answer['tag'], label: string) => {
    box.current?.blur()
    setAnswers(a => [...a, { q: question!.id, tag, label }]); setMore(false)
  }
  return (
    <Sheet title="Hareketi anlat" onClose={onClose}>
      <label>Nasıl bir hareket?<textarea ref={box} id="ex-desc" rows={3} value={text} onChange={e => write(e.target.value)}
        placeholder="Örneğin: göğsümü dayayıp kendime çektiğim, sağına soluna plaka taktığım sırt makinesi" /></label>
      {!said && <p className="hint">Neren çalışıyor, neyle yapıyorsun, oturuyor musun, itiyor musun çekiyor musun? Aklına geleni yaz, adını bilmen gerekmiyor.</p>}
      {answers.some(a => a.tag !== undefined) && <div className="chips" role="group" aria-label="Cevapların">{answers.map((a, i) => a.tag !== undefined &&
        <button key={a.q} aria-label={`${a.label} cevabını kaldır`} onClick={() => setAnswers(x => x.slice(0, i))}>{a.label} ×</button>)}</div>}
      {question && <div className="ask" role="group" aria-label={question.text}>
        <h3>{question.text}</h3>
        {!found.length && <p>Anlattığından hareketi çıkaramadım, sorularla bulalım.</p>}
        <div className="chips">
          {question.options.map(t => <button key={t} onClick={() => answer(t, tagLabel(t))}>{tagLabel(t)}</button>)}
          {question.none && <button onClick={() => answer(null, question.none!)}>{question.none}</button>}
          <button className="skip" onClick={() => answer(undefined, '')}>Bilmiyorum</button>
        </div>
      </div>}
      {found.length > 0 && <div className="found" aria-live="polite">
        <h3>{found.length === 1 ? 'Bunu buldum' : 'Hangisi?'}</h3>
        {found.slice(0, more ? undefined : FIRST).map(({ ex, tags }) => (
          <div className="opt" key={ex.id}>
            <Thumb ex={ex} />
            <div><b>{ex.name}</b><p>{tags.map((t, i) => <span key={t.tag}>{i > 0 && ', '}{t.hit ? <mark>{tagLabel(t.tag)}</mark> : tagLabel(t.tag)}</span>)}</p></div>
            <button className="sm fill" aria-label={`${ex.name} ekle`} onClick={() => onPick(ex.id)}>Ekle</button>
          </div>
        ))}
        <p className="hint">Resme dokununca nasıl yapıldığını görürsün.</p>
        {!more && found.length > FIRST && <button className="link" onClick={() => setMore(true)}>{found.length - FIRST} seçenek daha göster</button>}
      </div>}
      {said && !found.length && !question && <p>Uyan hareket bulamadım. Başka sözlerle anlatabilir veya aşağıdan kendin ekleyebilirsin.</p>}
      {said && !own && <button className="btn ghost" onClick={() => setOwn(true)}><Icon n="plus" />Hiçbiri değil, kendi hareketim olarak ekle</button>}
      {said && own && <NewExercise group={guessGroup(text) ?? found[0]?.ex.group} desc={said} onAdd={onPick} />}
      <button className="link" onClick={onBack}>Hareket listesine dön</button>
    </Sheet>
  )
}
