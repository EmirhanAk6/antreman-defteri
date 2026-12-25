import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as db from './db.ts'
import { withBuiltIns } from './seed.ts'
import type { Data, Draft, Exercise, Settings, Template, Workout } from './types.ts'

type Toast = { text: string; undo?: () => void }
export type Store = ReturnType<typeof useMakeStore>
const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!

const upsert = <T extends { id: string }>(xs: T[], x: T) => (xs.some(y => y.id === x.id) ? xs.map(y => (y.id === x.id ? x : y)) : [...xs, x])

function useMakeStore(initial: Data) {
  const [data, setData] = useState(initial)
  const ref = useRef(initial)
  const [toast, setToast] = useState<Toast | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [toast])

  const actions = useMemo(() => {
    const apply = (patch: Partial<Data>, write: Promise<unknown>) => {
      ref.current = { ...ref.current, ...patch }
      setData(ref.current)
      write.catch(() => setToast({ text: 'Kaydedilemedi. Telefonda boş yer olduğunu kontrol et.' }))
    }
    const saveWorkout = (w: Workout) => apply({ workouts: upsert(ref.current.workouts, w) }, db.put('workouts', w))
    return {
      say: (text: string, undo?: () => void) => setToast({ text, undo }),
      hideToast: () => setToast(null),
      setActive: (a: Draft | null) => apply({ active: a }, db.putMeta('active', a)),
      updateActive: (f: (d: Draft) => Draft) => {
        const a = ref.current.active
        if (!a) return
        const n = f(a)
        apply({ active: n }, db.putMeta('active', n))
      },
      finish: (w: Workout) => apply({ active: null, workouts: upsert(ref.current.workouts, w) }, db.finish(w)),
      saveWorkout,
      deleteWorkout: (w: Workout) => {
        apply({ workouts: ref.current.workouts.filter(x => x.id !== w.id) }, db.remove('workouts', w.id))
        setToast({ text: 'Antrenman silindi.', undo: () => saveWorkout(w) })
      },
      saveExercise: (e: Exercise) => apply({ exercises: upsert(ref.current.exercises, e) }, db.put('exercises', e)),
      saveTemplate: (t: Template) => apply({ templates: upsert(ref.current.templates, t) }, db.put('templates', t)),
      deleteTemplate: (t: Template) => {
        apply({ templates: ref.current.templates.filter(x => x.id !== t.id) }, db.remove('templates', t.id))
        setToast({ text: `${t.name} silindi.`, undo: () => apply({ templates: upsert(ref.current.templates, t) }, db.put('templates', t)) })
      },
      saveSettings: (s: Settings) => apply({ settings: s }, db.putMeta('settings', s)),
      /** Eski yedeklerde olmayan hazır hareketler de eklenir. */
      replace: (x: Data) => { const d = { ...x, exercises: withBuiltIns(x.exercises) }; apply(d, db.replaceAll(d)) },
    }
  }, [])
  return { data, toast, ...actions }
}

export function Provider({ initial, children }: { initial: Data; children: ReactNode }) {
  return <Ctx.Provider value={useMakeStore(initial)}>{children}</Ctx.Provider>
}
