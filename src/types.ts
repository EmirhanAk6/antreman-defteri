/**
 * Kullanıcının makinesi. Yazılan kilo her zaman toplamdır; `sides` yalnızca her tarafa düşeni gösterir.
 * `list` varsa + ve − o kilolar arasında gezer, yoksa `step` kadar değiştirir.
 * `arms`: sağ ve sol ayrı ayrı çalışır; kilo tek dumbbell, tekrar bir taraf içindir. `sides` ile birlikte olmaz.
 */
export type Load = { sides?: boolean; arms?: boolean; step?: number; list?: number[]; note?: string }
/**
 * desc: kullanıcının kendi hareketini anlattığı metin; anlatarak aramada da kullanılır.
 * muscles: kullanıcının kendi hareketi için seçtiği kaslar (muscles.ts adlarıyla); yoksa tablo veya tahmin kullanılır.
 */
export type Exercise = { id: string; name: string; group: string; barbell?: boolean; archived?: boolean; load?: Load; desc?: string; muscles?: { main: string[]; help: string[] } }
/** kg ve reps isteğe bağlı hedeftir; boşsa son antrenmandaki değerler gelir. */
export type TemplateItem = { exerciseId: string; sets: number; kg?: number; reps?: number }
export type Template = { id: string; name: string; order: number; items: TemplateItem[] }
export type WorkoutSet = { kg: number; reps: number }
/** `arms` kayıt anındaki ayardır; ayar sonradan değişse de bu kaydın toplamı değişmez. */
export type Entry = { exerciseId: string; sets: WorkoutSet[]; arms?: boolean }
export type Workout = {
  id: string; name: string; templateId?: string
  startedAt: number; note: string; entries: Entry[]
}
/** Süren antreman. Kutular yazıldığı gibi (metin) tutulur, bitince sayıya çevrilir. */
export type DraftSet = { id: string; kg: string; reps: string; done: boolean }
export type DraftEntry = { id: string; exerciseId: string; sets: DraftSet[] }
export type Draft = {
  id: string; name: string; templateId?: string; startedAt: number; note: string
  entries: DraftEntry[]
}
export type Settings = { barKg: number }
export type Data = {
  exercises: Exercise[]; templates: Template[]; workouts: Workout[]
  active: Draft | null; settings: Settings
}
/** Kullanıcının eklediği dosya. JSON yedeğine girmez. */
export type Media = { id: string; exerciseId: string; kind: 'image' | 'video'; blob: Blob; at: number }
