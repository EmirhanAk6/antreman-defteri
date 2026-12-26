import { useEffect, useRef, useState } from 'react'
import * as db from './db.ts'
import { useStore } from './store.tsx'
import { Icon, IconBtn, Sheet } from './ui.tsx'
import { LoadSheet } from './Load.tsx'
import { MusclesWorked } from './Body.tsx'
import { hasMuscles } from './muscles.ts'
import { uid } from './logic.ts'
import type { Exercise, Media } from './types.ts'

const files = import.meta.glob<string>('./media/*.webp', { eager: true, query: '?url', import: 'default' })
/** Hareketin başlangıç ve bitiş pozu; hazır çizimi yoksa null. */
const poses = (id: string) => {
  const a = files[`./media/${id}-0.webp`], b = files[`./media/${id}-1.webp`]
  return a && b ? [a, b] : null
}
/** Çizim hareketin birebir aynısı değilse kullanıcıya söylenir. */
const NOTES: Record<string, string> = {
  'db-fly': 'Çizim eğimli sehpada yapılışını gösteriyor.',
  'smith-bench': 'Çizim eğimli sehpada yapılışını gösteriyor. Düz sehpada bar göğsün ortasına iner.',
  arnold: 'Çizim avuçların dönüşünü göstermiyor: altta avuçlar sana, üstte karşıya bakar.',
  zottman: 'Çizim dönüşü göstermiyor: yukarıda avuçları aşağı çevirip öyle indir.',
  'split-squat': 'Dumbbell ile de yapılabilir.',
  'glute-kickback': 'Çizimde kablo görünmüyor. Kablo ayak bileğine bağlanır.',
  'ab-rollout': 'Çizim barla yapılışını gösteriyor. Tekerlekle de aynı şekilde yapılır.',
  'crunch-floor': 'Çizimde ayaklar sehpada. Ayaklar yerdeyken de yapılabilir.',
  'row-plate': 'Çizim ağırlık bloklu makineyi gösteriyor. Plakalı makinede hareket aynı, ağırlığı plaka takarak ayarlarsın.',
  'pullup-assisted': 'Yazdığın kilo makinenin verdiği destektir. Kilo azaldıkça hareket zorlaşır; daha az destek rekor sayılır.',
  ohp: 'Çizim oturarak yapılışını gösteriyor.',
  crunch: 'Çizim oturarak yapılışını gösteriyor.',
  row: 'Çizim avuç içi öne bakan (ters) tutuşu gösteriyor.',
  pulldown: 'Çizim ters tutuşu gösteriyor.',
  legcurl: 'Çizim yatarak yapılan makineyi gösteriyor.',
}
const youtube = (name: string) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' nasıl yapılır doğru form')

/** Küçük resim; dokununca hareketin ayrıntısı açılır. */
export function Thumb({ ex }: { ex?: Exercise }) {
  const [open, setOpen] = useState(false)
  if (!ex) return null
  const p = poses(ex.id)
  return <>
    <button className="thumb" aria-label={`${ex.name} nasıl yapılır`} onClick={() => setOpen(true)}>{p ? <img src={p[1]} alt="" loading="lazy" /> : <Icon n="camera" />}</button>
    {open && <ExerciseInfo ex={ex} onClose={() => setOpen(false)} />}
  </>
}

function Motion({ p, name }: { p: string[]; name: string }) {
  const [play, setPlay] = useState(() => !matchMedia('(prefers-reduced-motion:reduce)').matches)
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!play) return
    const t = setInterval(() => setI(x => 1 - x), 1000)
    return () => clearInterval(t)
  }, [play])
  return (
    <div className="motion">
      {play ? <div className="flip">{p.map((s, j) => <img key={s} src={s} alt={j ? '' : `${name} hareketi`} className={j === i ? 'on' : ''} />)}</div>
        : <div className="pair">{p.map((s, j) => <figure key={s}><img src={s} alt={`${name}, ${j ? 'ikinci' : 'ilk'} poz`} /><figcaption>{j ? 'İkinci poz' : 'İlk poz'}</figcaption></figure>)}</div>}
      <button className="sm" onClick={() => setPlay(!play)}>{play ? 'Durdur, pozları yan yana göster' : 'Hareketi oynat'}</button>
    </div>
  )
}

function Item({ m, onRemove }: { m: Media; onRemove: () => void }) {
  const [url, setUrl] = useState('')
  const [ask, setAsk] = useState(false)
  useEffect(() => { const u = URL.createObjectURL(m.blob); setUrl(u); return () => URL.revokeObjectURL(u) }, [m.blob])
  return (
    <div className="media">
      {url && (m.kind === 'video' ? <video src={url} controls playsInline preload="metadata" /> : <img src={url} alt="Eklediğin fotoğraf" />)}
      <div><span>{new Date(m.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
        {ask ? <><button className="sm" onClick={() => setAsk(false)}>Vazgeç</button><button className="sm danger" onClick={onRemove}>Sil</button></> : <IconBtn n="x" label="Sil" onClick={() => setAsk(true)} />}</div>
    </div>
  )
}

/** Telefon fotoğrafları büyük olur; en uzun kenar 1280 piksele indirilir. */
async function shrink(f: File): Promise<Blob> {
  const img = await createImageBitmap(f)
  const k = Math.min(1, 1280 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.85))
}

function ExerciseInfo({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  const { say } = useStore()
  const [items, setItems] = useState<Media[]>([])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [load, setLoad] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { db.mediaOf(ex.id).then(x => setItems(x.sort((a, b) => b.at - a.at))).catch(() => setMsg('Eklediğin dosyalar açılamadı.')) }, [ex.id])
  const add = async (list: FileList | null) => {
    setMsg(''); setBusy(true)
    for (const f of Array.from(list ?? [])) {
      const kind = f.type.startsWith('video/') ? 'video' : f.type.startsWith('image/') ? 'image' : null
      if (!kind) { setMsg('Yalnızca fotoğraf ve video eklenebilir.'); continue }
      if (kind === 'video' && f.size > 100e6) { setMsg('Video 100 MB sınırını aşıyor. Kısaltıp tekrar dene.'); continue }
      let blob: Blob = f
      if (kind === 'image') try { blob = await shrink(f) } catch { setMsg('Bu fotoğraf açılamadı.'); continue }
      const m: Media = { id: uid(), exerciseId: ex.id, kind, blob, at: Date.now() }
      try { await db.addMedia(m); setItems(x => [m, ...x]) } catch { setMsg('Kaydedilemedi. Telefonda yer kalmamış olabilir.') }
    }
    input.current!.value = ''; setBusy(false)
  }
  const drop = (m: Media) => db.removeMedia(m.id).then(() => setItems(x => x.filter(y => y.id !== m.id))).catch(() => say('Silinemedi.'))
  const p = poses(ex.id)
  return (
    <Sheet title={ex.name} onClose={onClose}>
      {p ? <Motion p={p} name={ex.name} /> : <p>Bu hareketin hazır çizimi yok. Videodan bakabilir veya kendi fotoğrafını ekleyebilirsin.</p>}
      {p && NOTES[ex.id] && <p className="hint">{NOTES[ex.id]}</p>}
      {ex.desc && <p>Senin tarifin: {ex.desc}</p>}
      <MusclesWorked ex={ex} own={!hasMuscles(ex.id)} />
      <a className="btn" href={youtube(ex.name)} target="_blank" rel="noopener noreferrer"><Icon n="play" />YouTube'da videolarını bul</a>
      <button className="btn ghost" onClick={() => setLoad(true)}><Icon n="gear" />Ağırlık ve makine ayarı</button>
      <h3>Benim fotoğraf ve videolarım</h3>
      {items.length > 0 && <div className="gallery">{items.map(m => <Item key={m.id} m={m} onRemove={() => drop(m)} />)}</div>}
      <button className="btn ghost" disabled={busy} onClick={() => input.current!.click()}><Icon n="camera" />{busy ? 'Ekleniyor…' : 'Fotoğraf veya video ekle'}</button>
      <input ref={input} id="media-file" type="file" accept="image/*,video/*" multiple hidden onChange={e => add(e.target.files)} />
      {msg && <p className="err" role="alert">{msg}</p>}
      {load && <LoadSheet ex={ex} onClose={() => setLoad(false)} />}
    </Sheet>
  )
}
