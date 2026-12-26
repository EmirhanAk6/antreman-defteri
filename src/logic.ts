import type { Data, Draft, Entry, Exercise, Settings, TemplateItem, Workout, WorkoutSet } from './types.ts'

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)

/** Arama ve ad karşılaştırması: büyük/küçük harf ve i/ı farkı yok sayılır, çünkü adların çoğu İngilizce. */
export const searchKey = (s: string) => s.trim().toLocaleLowerCase('tr-TR').replaceAll('ı', 'i')

/** "62,5" ve "62.5" kabul edilir. Boş kilo = 0 (vücut ağırlığı). Geçersizse null. */
export function parseSet(kg: string, reps: string): WorkoutSet | null {
  const k = kg.trim() === '' ? 0 : /^\d+([.,]\d+)?$/.test(kg.trim()) ? Number(kg.trim().replace(',', '.')) : NaN
  const r = /^\d+$/.test(reps.trim()) ? Number(reps.trim()) : NaN
  if (!(k >= 0 && k <= 1000) || !(r >= 1 && r <= 1000)) return null
  return { kg: k, reps: r }
}

/** Set kutularını türüyle birlikte okur. */
export function readSet(s: { kg: string; reps: string; hold?: boolean }): WorkoutSet | null {
  const v = parseSet(s.kg, s.reps)
  return v && s.hold ? { ...v, hold: true } : v
}

/** Beklemeli sette 1 + 2 + … + son basamak, normal sette yazılan tekrar. */
export const totalReps = (s: WorkoutSet) => (s.hold ? (s.reps * (s.reps + 1)) / 2 : s.reps)

/** Türü değişen setin tekrarı silinir, çünkü 10 tekrar ile 10. basamak aynı şey değildir. */
export const withHolds = <T extends { reps: string; hold?: boolean }>(sets: T[], holds: boolean[]): T[] =>
  sets.map((s, i) => (!!s.hold === holds[i] ? s : { ...s, hold: holds[i], reps: '' }))

export const fmtKg = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2, useGrouping: false })

/** "10 × 8", beklemeli sette "10 × 1→8 beklemeli". */
export function setText(s: WorkoutSet, arms = false) {
  const kg = s.kg ? fmtKg(s.kg) : 'VA'
  return s.hold ? `${kg} × 1→${s.reps} beklemeli${arms ? ' (her taraf)' : ''}` : `${kg} × ${arms ? `${s.reps}+${s.reps}` : s.reps}`
}

/** Tahmini tek tekrar maksimumu (Epley). */
export const e1rm = (s: WorkoutSet) => (s.reps === 1 ? s.kg : s.kg * (1 + s.reps / 30))

/** Yazılan kilonun yük değil makinenin verdiği destek olduğu hareketler: kilo azaldıkça zorlaşır. */
const ASSISTED = new Set(['pullup-assisted'])
export const isAssisted = (exerciseId: string) => ASSISTED.has(exerciseId)

/** Destek ağırlığı kaldırılan yük olmadığı için toplama girmez. Tek tek yapılan set iki taraf için sayılır. */
export const volume = (entries: Entry[]) =>
  entries.filter(e => !isAssisted(e.exerciseId)).reduce((a, e) => a + e.sets.reduce((b, s) => b + s.kg * totalReps(s) * (e.arms ? 2 : 1), 0), 0)

export const setCount = (entries: Entry[]) => entries.reduce((a, e) => a + e.sets.length, 0)

export const byNewest = (ws: Workout[]) => [...ws].sort((a, b) => b.startedAt - a.startedAt)

/** Tarih kutusunun değeri (YYYY-AA-GG), yerel saatle. */
export function dayInput(t: number) {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Seçilen güne yazılacak antrenmanın zamanı. Bugünse şu an, geçmişse öğlen;
 * o günde kayıt varsa onlardan sonraya gelir. Boş, gelecek veya 2000 öncesi tarihte null.
 */
export function timeOnDay(value: string, ws: Workout[], now: number): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m || +m[1] < 2000) return null
  const noon = +new Date(+m[1], +m[2] - 1, +m[3], 12)
  if (dayInput(noon) !== value || value > dayInput(now)) return null
  if (value === dayInput(now)) return now
  return Math.max(noon, ...ws.filter(w => dayInput(w.startedAt) === value).map(w => w.startedAt + 1))
}

/** Geçmişe kayıt girilirken "önceki" değerler ve rekorlar yalnızca o tarihten öncesine bakar. */
export const before = (ws: Workout[], t: number) => ws.filter(w => w.startedAt < t)

export type Session = { at: number; sets: WorkoutSet[] }
/** Bir hareketin tüm seansları, eskiden yeniye. */
export function sessions(ws: Workout[], exerciseId: string): Session[] {
  return byNewest(ws).reverse().flatMap(w => {
    const sets = w.entries.filter(e => e.exerciseId === exerciseId).flatMap(e => e.sets)
    return sets.length ? [{ at: w.startedAt, sets }] : []
  })
}

/** Vücut ağırlığı hareketlerinde (0 kg) ölçü tekrar sayısıdır. */
export const better = (a: WorkoutSet, b: WorkoutSet, assisted = false) =>
  assisted ? a.kg < b.kg || (a.kg === b.kg && a.reps > b.reps)
  : a.kg === 0 && b.kg === 0 ? a.reps > b.reps : e1rm(a) > e1rm(b) + 1e-9

export const best = (sets: WorkoutSet[], assisted = false) =>
  sets.reduce<WorkoutSet | null>((m, s) => (!m || better(s, m, assisted) ? s : m), null)

/** Önceki kayıtları (ve bu antrenmandaki önceki setleri) geçiyorsa rekor. İlk seans sayılmaz. Beklemeli set yalnızca beklemeli setlerle karşılaştırılır. */
export function isRecord(history: Session[], earlier: WorkoutSet[], s: WorkoutSet, assisted = false) {
  const same = (x: WorkoutSet) => !!x.hold === !!s.hold
  const old = best(history.flatMap(h => h.sets).filter(same), assisted)
  return !!old && [old, ...earlier.filter(same)].every(x => better(s, x, assisted))
}

/** Ağırlığı sağa ve sola plaka takılarak ayarlanan hazır hareketler; kullanıcı değiştirebilir. */
const SIDED = new Set(['row-plate'])
export const isSided = (e: Exercise) => !e.barbell && !isAssisted(e.id) && (e.load?.sides ?? SIDED.has(e.id))
/** Sağ ve sol ayrı ayrı çalışan hareket. */
export const isArms = (e?: Exercise) => !!e?.load?.arms && !isSided(e) && !isAssisted(e.id)
/** Plakalı makinede 5 kg, her tarafa 2,5 kg demektir. */
export const stepOf = (e: Exercise) => e.load?.step ?? (isSided(e) ? 5 : 2.5)

/** + veya − sonrası kilo kutusu. Gidilecek yer yoksa veya kutu okunamıyorsa aynı metin döner. */
export function bumpKg(kg: string, dir: 1 | -1, e: Exercise): string {
  const cur = parseSet(kg, '1')?.kg
  if (cur === undefined) return kg
  const list = e.load?.list
  const next = list ? (dir > 0 ? list.find(x => x > cur) : list.filter(x => x < cur).at(-1))
    : Math.min(1000, Math.max(0, Math.round((cur + dir * stepOf(e)) * 100) / 100))
  return next === undefined || next === cur ? kg : next ? fmtKg(next) : ''
}
export function bumpReps(reps: string, dir: 1 | -1): string {
  const cur = reps.trim() === '' ? 0 : parseSet('', reps)?.reps
  if (cur === undefined) return reps
  const next = cur + dir
  return next < 1 || next > 1000 ? reps : String(next)
}

/** "5 12,5 20" veya "5, 10, 15". Virgül ondalık da olabildiği için ayraç sayılması boşluk ister. En az iki kilo yoksa null. */
export function parseList(text: string): number[] | null {
  const xs = text.split(/[\s;]+/).map(x => x.replace(/,$/, '')).filter(Boolean).map(x => parseSet(x, '1')?.kg ?? 0)
  const out = [...new Set(xs)].sort((a, b) => a - b)
  return out.length > 1 && out[0] > 0 ? out : null
}

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25]
/** Barın tek tarafına takılacak plakalar; tam çıkmıyorsa rest > 0. */
export function platesFor(total: number, bar: number) {
  let rest = (total - bar) / 2
  const plates: number[] = []
  if (rest < 0) return { plates, rest }
  for (const p of PLATES) while (rest >= p - 1e-9) { plates.push(p); rest -= p }
  return { plates, rest: Math.max(0, Math.round(rest * 1000) / 1000) }
}

/** Programa yazılan hedef önceliklidir, boş bırakılan alan son antrenmandan dolar. Hedef normal setler içindir, beklemeli set son seferki gibi gelir. */
export function draftSets(ws: Workout[], exerciseId: string, count: number, target: { kg?: number; reps?: number } = {}) {
  const last = sessions(ws, exerciseId).at(-1)?.sets
  return Array.from({ length: count }, (_, i) => {
    const s = last && (last[i] ?? last[last.length - 1])
    const t = s?.hold ? {} : target, kg = t.kg ?? s?.kg, reps = t.reps ?? s?.reps
    return { id: uid(), kg: kg ? fmtKg(kg) : '', reps: reps ? String(reps) : '', done: false, ...(s?.hold ? { hold: true } : {}) }
  })
}

/** Yapılmış bir antrenmandan program: her hareketin en iyi normal seti hedef olur. Hepsi beklemeliyse hedef yazılmaz, setler son seferden gelir. */
export const itemsFrom = (entries: Entry[]): TemplateItem[] =>
  entries.map(e => {
    const b = best(e.sets.filter(s => !s.hold), isAssisted(e.exerciseId))
    if (!b) return { exerciseId: e.exerciseId, sets: e.sets.length }
    return { exerciseId: e.exerciseId, sets: e.sets.length, ...(b.kg ? { kg: b.kg } : {}), reps: b.reps }
  })

export function finishDraft(d: Draft, exercises: Exercise[]): Workout | null {
  const entries = d.entries.map(e => ({
    exerciseId: e.exerciseId, ...(isArms(exercises.find(x => x.id === e.exerciseId)) ? { arms: true } : {}),
    sets: e.sets.filter(s => s.done).map(readSet).filter(s => s !== null),
  })).filter(e => e.sets.length)
  if (!entries.length) return null
  return { id: d.id, name: d.name, templateId: d.templateId, startedAt: d.startedAt, note: d.note.trim(), entries }
}

/** Haftanın pazartesisi, yerel saatle. */
export function weekStart(now: number) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

/** Ayın günleri (YYYY-AA-GG); pazartesiyle başlayan takvimde ilk günden önceki boş kutular null. */
export function monthDays(year: number, month: number): (string | null)[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7, count = new Date(year, month + 1, 0).getDate()
  return [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => dayInput(+new Date(year, month, i + 1)))]
}

export function nextTemplateId(data: Pick<Data, 'templates' | 'workouts'>) {
  const t = [...data.templates].sort((a, b) => a.order - b.order)
  const last = byNewest(data.workouts).find(w => t.some(x => x.id === w.templateId))
  if (!last) return t[0]?.id
  return t[(t.findIndex(x => x.id === last.templateId) + 1) % t.length]?.id
}

type Rec = Record<string, unknown>
const obj = (x: unknown): x is Rec => typeof x === 'object' && x !== null && !Array.isArray(x)
const str = (x: unknown): x is string => typeof x === 'string'
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0
const arr = (x: unknown, f: (y: unknown) => boolean) => Array.isArray(x) && x.every(f)

const loadOk = (l: unknown) => l === undefined || (obj(l) &&
  [l.sides, l.arms].every(x => x === undefined || typeof x === 'boolean') && (l.step === undefined || (num(l.step) && l.step > 0)) &&
  (l.list === undefined || (arr(l.list, num) && (l.list as number[]).length > 1)) && (l.note === undefined || str(l.note)))

const musclesOk = (m: unknown) => m === undefined || (obj(m) && arr(m.main, str) && arr(m.help, str))

/** Yedek dosyasını doğrular. Bozuksa hata fırlatır, mevcut veriye dokunulmaz. */
export function parseBackup(text: string): Omit<Data, 'active'> {
  let j: unknown
  try { j = JSON.parse(text) } catch { throw new Error('Bu dosya bir yedek değil.') }
  const ok = obj(j) && j.app === 'antreman-defteri' && obj(j.settings) &&
    num(j.settings.barKg) &&
    arr(j.exercises, e => obj(e) && str(e.id) && str(e.name) && str(e.group) && loadOk(e.load) && musclesOk(e.muscles)) &&
    arr(j.templates, t => obj(t) && str(t.id) && str(t.name) && num(t.order) &&
      arr(t.items, i => obj(i) && str(i.exerciseId) && num(i.sets) && (i.kg === undefined || num(i.kg)) && (i.reps === undefined || num(i.reps)))) &&
    arr(j.workouts, w => obj(w) && str(w.id) && str(w.name) && num(w.startedAt) && str(w.note) &&
      arr(w.entries, e => obj(e) && str(e.exerciseId) && (e.arms === undefined || typeof e.arms === 'boolean') && arr(e.sets, s => obj(s) && num(s.kg) && num(s.reps) && (s.hold === undefined || typeof s.hold === 'boolean'))))
  if (!ok) throw new Error('Yedek dosyası eksik veya bozuk.')
  const d = j as unknown as Omit<Data, 'active'>
  return { exercises: d.exercises, templates: d.templates, workouts: d.workouts, settings: d.settings as Settings }
}
