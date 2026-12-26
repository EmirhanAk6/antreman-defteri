import { tagsOf, type Tag } from './find.ts'
import type { Exercise } from './types.ts'

/** Vücut haritasındaki kaslar; adlar anlatarak aramadaki etiketlerle aynı dili kullanır. */
export const MUSCLES = {
  ustgogus: 'Üst göğüs', ortagogus: 'Orta göğüs', altgogus: 'Alt göğüs',
  trapez: 'Trapez', kurek: 'Kürek arası', kanat: 'Kanat (latissimus)', bel: 'Bel',
  onomuz: 'Ön omuz', yanomuz: 'Yan omuz', arkaomuz: 'Arka omuz', rotator: 'Omuz döndürücüler (rotator cuff)',
  biceps: 'Ön kol (biceps)', triceps: 'Arka kol (triceps)', bilek: 'Bilek tarafı',
  karin: 'Karın', yankarin: 'Yan karın', kalcaonu: 'Kalça önü',
  kalca: 'Kalça', diskalca: 'Dış kalça', onbacak: 'Ön bacak', arkabacak: 'Arka bacak', icbacak: 'İç bacak', baldir: 'Baldır',
} as const
export type Muscle = keyof typeof MUSCLES
export const ALL = Object.keys(MUSCLES) as Muscle[]
/** main: hareketin asıl çalıştırdığı, help: yardım eden kaslar. */
export type Worked = { main: Muscle[]; help: Muscle[] }

const GOGUS = 'ustgogus ortagogus altgogus'
/** Hazır hareketler, "ana / yardımcı". seed.ts'e hareket eklenince buraya da satır eklenir (testi var). */
const TABLE: Record<string, string> = {
  bench: 'ortagogus altgogus / ustgogus onomuz triceps', 'incline-db': 'ustgogus / ortagogus onomuz triceps', 'cable-fly': `${GOGUS} / onomuz`,
  dips: 'altgogus triceps / ortagogus onomuz', pushup: 'ortagogus altgogus / ustgogus onomuz triceps karin',
  'bench-incline': 'ustgogus / ortagogus onomuz triceps', 'bench-decline': 'altgogus / ortagogus onomuz triceps',
  'db-bench': 'ortagogus altgogus / ustgogus onomuz triceps', 'db-decline': 'altgogus / ortagogus onomuz triceps',
  'db-fly': `${GOGUS} / onomuz`, 'db-fly-incline': 'ustgogus / ortagogus onomuz', 'cable-fly-incline': 'ustgogus / ortagogus onomuz',
  'pec-deck': `${GOGUS} / onomuz`, 'chest-press': 'ortagogus altgogus / ustgogus onomuz triceps', 'chest-press-incline': 'ustgogus / ortagogus onomuz triceps',
  'smith-bench': 'ortagogus altgogus / ustgogus onomuz triceps', 'smith-incline': 'ustgogus / ortagogus onomuz triceps',
  'db-pullover': 'ortagogus altgogus kanat / triceps', 'pushup-feet-up': 'ustgogus / ortagogus onomuz triceps karin',

  deadlift: 'bel kalca arkabacak / onbacak trapez kanat bilek', row: 'kanat kurek / trapez arkaomuz biceps bel bilek', pulldown: 'kanat / kurek biceps arkaomuz bilek',
  'cable-row': 'kurek kanat / trapez arkaomuz biceps bilek', pullup: 'kanat / kurek biceps arkaomuz bilek',
  'db-row': 'kanat kurek / trapez arkaomuz biceps bilek', 'tbar-row': 'kurek kanat / trapez arkaomuz biceps bel bilek', 'row-chest': 'kurek kanat / trapez arkaomuz biceps bilek',
  'row-machine': 'kurek kanat / trapez arkaomuz biceps bilek', 'row-plate': 'kurek kanat / trapez arkaomuz biceps bilek',
  'body-row': 'kurek kanat / trapez arkaomuz biceps bilek karin', chinup: 'kanat biceps / kurek arkaomuz bilek',
  'pullup-assisted': 'kanat / kurek biceps arkaomuz bilek', 'pullup-neutral': 'kanat / kurek biceps arkaomuz bilek', 'pullup-wide': 'kanat / kurek biceps arkaomuz bilek',
  'pulldown-wide': 'kanat / kurek biceps arkaomuz bilek', 'pulldown-v': 'kanat / kurek biceps arkaomuz bilek', 'straight-pulldown': 'kanat / triceps arkaomuz altgogus',
  'sumo-deadlift': 'kalca icbacak onbacak / arkabacak bel trapez bilek', 'db-deadlift': 'bel kalca arkabacak / onbacak trapez bilek',
  'smith-deadlift': 'bel kalca arkabacak / onbacak trapez bilek', goodmorning: 'arkabacak bel / kalca', hyperext: 'bel / kalca arkabacak', superman: 'bel / kalca arkabacak',
  'shrug-bar': 'trapez / bilek', 'shrug-db': 'trapez / bilek',

  ohp: 'onomuz / yanomuz ustgogus triceps trapez', lateral: 'yanomuz / onomuz trapez', facepull: 'arkaomuz / kurek trapez rotator biceps',
  'db-ohp': 'onomuz / yanomuz ustgogus triceps trapez', 'db-ohp-one': 'onomuz / yanomuz ustgogus triceps trapez yankarin', arnold: 'onomuz / yanomuz ustgogus triceps trapez',
  'machine-ohp': 'onomuz / yanomuz ustgogus triceps trapez', 'lateral-cable': 'yanomuz / onomuz trapez', 'lateral-machine': 'yanomuz / onomuz trapez',
  'front-raise': 'onomuz / yanomuz ustgogus', 'front-raise-cable': 'onomuz / yanomuz ustgogus',
  'rear-fly': 'arkaomuz / kurek trapez rotator', 'rear-incline': 'arkaomuz / kurek trapez rotator', 'rear-cable': 'arkaomuz / kurek trapez rotator', 'rear-machine': 'arkaomuz / kurek trapez rotator',
  'rear-row': 'arkaomuz / kurek trapez kanat biceps', 'upright-row': 'yanomuz trapez / onomuz biceps bilek', 'upright-row-cable': 'yanomuz trapez / onomuz biceps bilek',
  'int-rotation': 'rotator / onomuz ortagogus kanat',

  squat: 'onbacak kalca / icbacak arkabacak bel', rdl: 'arkabacak kalca / bel icbacak bilek', legpress: 'onbacak kalca / icbacak arkabacak',
  legcurl: 'arkabacak / baldir', legext: 'onbacak', calf: 'baldir',
  'front-squat': 'onbacak / kalca icbacak bel karin', 'box-squat': 'onbacak kalca / arkabacak icbacak bel', 'overhead-squat': 'onbacak kalca / icbacak onomuz yanomuz trapez bel karin',
  'smith-squat': 'onbacak kalca / icbacak arkabacak', 'hack-squat': 'onbacak / kalca icbacak', 'goblet-squat': 'onbacak kalca / icbacak karin',
  'db-squat': 'onbacak kalca / icbacak arkabacak bilek', 'sumo-squat': 'icbacak kalca onbacak / arkabacak', sissy: 'onbacak / kalcaonu karin',
  'split-squat': 'onbacak kalca / icbacak arkabacak diskalca', 'lunge-bar': 'onbacak kalca / icbacak arkabacak diskalca', 'lunge-db': 'onbacak kalca / icbacak arkabacak diskalca',
  'lunge-walk': 'onbacak kalca / icbacak arkabacak diskalca', 'lunge-rear': 'onbacak kalca / icbacak arkabacak diskalca', 'side-lunge': 'onbacak icbacak kalca / diskalca arkabacak',
  stepup: 'onbacak kalca / icbacak arkabacak diskalca', 'legpress-narrow': 'onbacak / kalca arkabacak',
  'legcurl-seated': 'arkabacak / baldir', 'legcurl-standing': 'arkabacak / baldir',
  'hip-thrust': 'kalca / arkabacak onbacak', 'glute-bridge': 'kalca / arkabacak', 'glute-kickback': 'kalca / arkabacak',
  abductor: 'diskalca / kalca', adductor: 'icbacak', 'calf-seated': 'baldir', 'calf-legpress': 'baldir', 'calf-bar': 'baldir', 'calf-smith': 'baldir',

  curl: 'biceps / bilek', hammer: 'biceps bilek', 'db-curl': 'biceps / bilek', 'db-curl-alt': 'biceps / bilek', 'incline-curl': 'biceps / bilek', concentration: 'biceps / bilek',
  'ez-curl': 'biceps / bilek', 'drag-curl': 'biceps / bilek arkaomuz', 'preacher-ez': 'biceps / bilek', 'preacher-db': 'biceps / bilek', 'preacher-machine': 'biceps / bilek',
  spider: 'biceps / bilek', 'cable-curl': 'biceps / bilek', 'rope-hammer': 'biceps bilek', 'hammer-cross': 'biceps bilek', 'reverse-curl': 'bilek / biceps', zottman: 'biceps bilek',

  pushdown: 'triceps', 'bench-close': 'triceps / ortagogus altgogus onomuz', 'pushup-close': 'triceps / ortagogus altgogus onomuz karin', 'pushdown-rope': 'triceps', 'pushdown-v': 'triceps',
  'pushdown-reverse': 'triceps / bilek', skullcrusher: 'triceps', 'db-skull': 'triceps', 'overhead-ext-db': 'triceps', 'overhead-ext-bar': 'triceps', 'lying-ext-cable': 'triceps',
  kickback: 'triceps / arkaomuz', 'bench-dips': 'triceps / altgogus onomuz', 'dips-machine': 'triceps / altgogus onomuz', 'triceps-machine': 'triceps',

  crunch: 'karin / yankarin', legraise: 'karin kalcaonu / yankarin bilek', 'crunch-floor': 'karin / yankarin', 'crunch-decline': 'karin / yankarin kalcaonu',
  'crunch-oblique': 'yankarin karin / kalcaonu', 'crunch-cross': 'yankarin karin', 'crunch-ball': 'karin / yankarin', 'air-bike': 'karin yankarin / kalcaonu',
  'hip-raise': 'karin / kalcaonu yankarin', 'bench-legraise': 'karin kalcaonu / yankarin', 'ab-rollout': 'karin / yankarin kanat', 'side-bend': 'yankarin / bel bilek',
  'ball-pullin': 'karin kalcaonu / yankarin onomuz', 'russian-twist': 'yankarin / karin kalcaonu',
}
const list = (s = '') => s.split(' ').filter(Boolean) as Muscle[]
export const hasMuscles = (id: string) => id in TABLE

/** Etiketten kasa. Genel olanlar ("omuz") yalnızca o bölgeden ayrıntılı bir etiket yoksa kullanılır. */
const EXACT: Partial<Record<Tag, string>> = {
  ustgogus: 'ustgogus', altgogus: 'altgogus', bel: 'bel', trapez: 'trapez', onomuz: 'onomuz', yanomuz: 'yanomuz', arkaomuz: 'arkaomuz',
  onbacak: 'onbacak', arkabacak: 'arkabacak', kalca: 'kalca', icbacak: 'icbacak', disbacak: 'diskalca', baldir: 'baldir',
  biceps: 'biceps', triceps: 'triceps', bilek: 'bilek', altkarin: 'karin', yankarin: 'yankarin',
}
const WIDE: [Tag, string, Tag[]][] = [
  ['gogus', GOGUS, ['ustgogus', 'altgogus']], ['sirt', 'kanat kurek', ['bel', 'trapez']], ['omuz', 'onomuz yanomuz arkaomuz', ['onomuz', 'yanomuz', 'arkaomuz', 'trapez']],
  ['bacak', 'onbacak arkabacak kalca', ['onbacak', 'arkabacak', 'kalca', 'icbacak', 'disbacak', 'baldir']], ['kol', 'biceps triceps', ['biceps', 'triceps', 'bilek']], ['karin', 'karin', ['yankarin']],
]

/** Bilinmeyen adlar (ileride değişirse) atlanır; bir kas iki listede birden olmaz. */
const clean = (m: { main: string[]; help: string[] }): Worked => ({
  main: ALL.filter(x => m.main.includes(x)), help: ALL.filter(x => m.help.includes(x) && !m.main.includes(x)),
})
/**
 * Hareketin çalıştırdığı kaslar. Öncelik: kullanıcının seçimi, hazır tablo, ad ve tariften tahmin (`guess`).
 */
export function musclesOf(e: Exercise): Worked & { guess: boolean } {
  if (e.muscles) return { ...clean(e.muscles), guess: false }
  if (hasMuscles(e.id)) {
    const [main, help] = TABLE[e.id].split(' / ')
    return { main: list(main), help: list(help), guess: false }
  }
  const tags = tagsOf(e)
  const main = [...tags].flatMap(t => list(EXACT[t]))
  for (const [t, all, finer] of WIDE) if (tags.has(t) && !finer.some(f => tags.has(f))) main.push(...list(all))
  return { ...clean({ main, help: [] }), guess: true }
}

/** Dokununca sıra: seçili değil, ana kas, yardımcı kas, seçili değil. */
export function cycle(w: Worked, m: Muscle): Worked {
  const main = w.main.filter(x => x !== m), help = w.help.filter(x => x !== m)
  return w.main.includes(m) ? { main, help: [...help, m] } : w.help.includes(m) ? { main, help } : { main: [...main, m], help }
}

/** Kas dağılımında tek satır olan bölgeler. Bir set aynı bölgenin iki kasını çalıştırsa da bölgeye bir kez sayılır. */
const REGIONS: [string, string][] = [
  ['Göğüs', GOGUS], ['Sırt', 'kanat kurek trapez'], ['Bel', 'bel'], ['Omuz', 'onomuz yanomuz arkaomuz rotator'],
  ['Ön kol (biceps)', 'biceps'], ['Arka kol (triceps)', 'triceps'], ['Bilek tarafı', 'bilek'], ['Karın', 'karin yankarin'], ['Kalça önü', 'kalcaonu'],
  ['Kalça', 'kalca diskalca'], ['Ön bacak', 'onbacak'], ['Arka bacak', 'arkabacak'], ['İç bacak', 'icbacak'], ['Baldır', 'baldir'],
]
const HELP = 0.5
export type Share = {
  /** sets: ana kas için 1, yardımcı için yarım sayılan set. pct yuvarlanır, eşit setler eşit yüzde gösterir. muscles: bölgenin çalışan kasları, çoktan aza. */
  rows: { name: string; sets: number; pct: number; muscles: Muscle[] }[]
  /** Tek tek kasların set sayısı; haritanın renk koyuluğu buradan gelir. */
  each: Map<Muscle, number>
  /** Kası bilinmeyen ve hesaba girmeyen hareketler. */
  unknown: string[]
}
/** Antrenmandaki setlerin kaslara dağılımı. Kilo ve tekrar hesaba girmez. */
export function muscleShare(items: { exerciseId: string; sets: number }[], exercises: Exercise[]): Share {
  const each = new Map<Muscle, number>(), sums = REGIONS.map(() => 0), unknown = new Set<string>()
  for (const { exerciseId, sets } of items) {
    const ex = exercises.find(e => e.id === exerciseId), w = ex && musclesOf(ex)
    if (!w || !(w.main.length + w.help.length)) { if (sets) unknown.add(ex?.name ?? 'Silinmiş hareket'); continue }
    for (const m of w.main) each.set(m, (each.get(m) ?? 0) + sets)
    for (const m of w.help) each.set(m, (each.get(m) ?? 0) + sets * HELP)
    REGIONS.forEach(([, ms], i) => { const has = (xs: Muscle[]) => list(ms).some(m => xs.includes(m)); sums[i] += has(w.main) ? sets : has(w.help) ? sets * HELP : 0 })
  }
  const total = sums.reduce((a, b) => a + b, 0)
  const rows = REGIONS.map(([name, ms], i) => ({
    name, sets: sums[i], pct: total ? Math.round(sums[i] / total * 100) : 0,
    muscles: list(ms).filter(m => each.get(m)).sort((a, b) => each.get(b)! - each.get(a)!),
  })).filter(r => r.sets).sort((a, b) => b.sets - a.sets)
  return { rows, each, unknown: [...unknown] }
}
