import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Data, Draft, Exercise, Media, Settings, Template, Workout } from './types.ts'
import { demoWorkouts, fresh, withBuiltIns } from './seed.ts'

export const DEMO = import.meta.env.MODE === 'demo'

interface Schema extends DBSchema {
  exercises: { key: string; value: Exercise }
  templates: { key: string; value: Template }
  workouts: { key: string; value: Workout }
  meta: { key: string; value: unknown }
  media: { key: string; value: Media; indexes: { exercise: string } }
}
let conn: Promise<IDBPDatabase<Schema>> | undefined
const db = () => (conn ??= openDB<Schema>('antreman-defteri', 2, {
  upgrade(d, old) {
    if (old < 1) {
      d.createObjectStore('exercises', { keyPath: 'id' })
      d.createObjectStore('templates', { keyPath: 'id' })
      d.createObjectStore('workouts', { keyPath: 'id' })
      d.createObjectStore('meta')
    }
    if (old < 2) d.createObjectStore('media', { keyPath: 'id' }).createIndex('exercise', 'exerciseId')
  },
  // Başka bir sekme yeni sürümü açtıysa güncellemeyi engelleme.
  blocking() { location.reload() },
}))

export async function load(): Promise<Data> {
  const d = await db()
  if (!(await d.get('meta', 'settings'))) {
    const f = fresh()
    if (DEMO) f.workouts = demoWorkouts(Date.now())
    await replaceAll(f)
  }
  const [saved, templates, workouts, active, settings] = await Promise.all([
    d.getAll('exercises'), d.getAll('templates'), d.getAll('workouts'), d.get('meta', 'active'), d.get('meta', 'settings'),
  ])
  // Uygulama güncellenince yeni hazır hareketler eski kayıtların yanına eklenir.
  const exercises = withBuiltIns(saved), added = exercises.slice(saved.length)
  if (added.length) {
    const tx = d.transaction('exercises', 'readwrite')
    added.forEach(e => tx.store.put(e))
    await tx.done
  }
  return { exercises, templates, workouts, active: (active as Draft) ?? null, settings: settings as Settings }
}

export async function replaceAll(x: Data) {
  const tx = (await db()).transaction(['exercises', 'templates', 'workouts', 'meta'], 'readwrite')
  for (const s of ['exercises', 'templates', 'workouts', 'meta'] as const) tx.objectStore(s).clear()
  x.exercises.forEach(e => tx.objectStore('exercises').put(e))
  x.templates.forEach(e => tx.objectStore('templates').put(e))
  x.workouts.forEach(e => tx.objectStore('workouts').put(e))
  tx.objectStore('meta').put(x.settings, 'settings')
  tx.objectStore('meta').put(x.active, 'active')
  await tx.done
}
export const put = async <S extends 'exercises' | 'templates' | 'workouts'>(s: S, v: Schema[S]['value']) => { await (await db()).put(s, v) }
export const remove = async (s: 'templates' | 'workouts', id: string) => (await db()).delete(s, id)
export const putMeta = async (k: 'settings' | 'active', v: unknown) => { await (await db()).put('meta', v, k) }

/** Antrenmanı kaydetmek ve taslağı silmek tek işlemde olur: yarıda kesilirse veri kaybolmaz. */
export async function finish(w: Workout) {
  const tx = (await db()).transaction(['workouts', 'meta'], 'readwrite')
  tx.objectStore('workouts').put(w)
  tx.objectStore('meta').put(null, 'active')
  await tx.done
}

export const mediaOf = async (exerciseId: string) => (await db()).getAllFromIndex('media', 'exercise', exerciseId)
export const addMedia = async (m: Media) => { await (await db()).put('media', m) }
export const removeMedia = async (id: string) => (await db()).delete('media', id)
export const clearMedia = async () => (await db()).clear('media')
