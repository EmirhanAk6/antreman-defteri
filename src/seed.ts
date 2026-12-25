import type { Data, Exercise, Template, Workout } from './types.ts'
import { searchKey } from './logic.ts'

export const GROUPS = ['Göğüs', 'Sırt', 'Omuz', 'Bacak', 'Kol', 'Karın', 'Kardiyo', 'Diğer']

const E = (id: string, name: string, group: string, barbell = false): Exercise => ({ id, name, group, barbell })
export const exercises: Exercise[] = [
  E('bench', 'Bench Press', 'Göğüs', true), E('incline-db', 'Incline Dumbbell Press', 'Göğüs'),
  E('cable-fly', 'Cable Fly', 'Göğüs'), E('dips', 'Dips', 'Göğüs'), E('pushup', 'Şınav', 'Göğüs'),
  E('deadlift', 'Deadlift', 'Sırt', true), E('row', 'Barbell Row', 'Sırt', true), E('pulldown', 'Lat Pulldown', 'Sırt'),
  E('cable-row', 'Seated Cable Row', 'Sırt'), E('pullup', 'Barfiks', 'Sırt'),
  E('ohp', 'Overhead Press', 'Omuz', true), E('lateral', 'Lateral Raise', 'Omuz'), E('facepull', 'Face Pull', 'Omuz'),
  E('squat', 'Squat', 'Bacak', true), E('rdl', 'Romanian Deadlift', 'Bacak', true), E('legpress', 'Leg Press', 'Bacak'),
  E('legcurl', 'Leg Curl', 'Bacak'), E('legext', 'Leg Extension', 'Bacak'), E('calf', 'Calf Raise', 'Bacak'),
  E('curl', 'Barbell Curl', 'Kol', true), E('hammer', 'Hammer Curl', 'Kol'), E('pushdown', 'Triceps Pushdown', 'Kol'),
  E('crunch', 'Cable Crunch', 'Karın'), E('legraise', 'Hanging Leg Raise', 'Karın'),
  // Göğüs çeşitleri
  E('bench-incline', 'Incline Bench Press', 'Göğüs', true), E('bench-decline', 'Decline Bench Press', 'Göğüs', true),
  E('db-bench', 'Dumbbell Bench Press', 'Göğüs'), E('db-decline', 'Decline Dumbbell Press', 'Göğüs'),
  E('db-fly', 'Dumbbell Fly', 'Göğüs'), E('db-fly-incline', 'Incline Dumbbell Fly', 'Göğüs'),
  E('cable-fly-incline', 'Incline Cable Fly', 'Göğüs'), E('pec-deck', 'Pec Deck (Butterfly)', 'Göğüs'),
  E('chest-press', 'Machine Chest Press', 'Göğüs'), E('chest-press-incline', 'Incline Machine Chest Press', 'Göğüs'),
  E('smith-bench', 'Smith Machine Bench Press', 'Göğüs'), E('smith-incline', 'Smith Machine Incline Press', 'Göğüs'),
  E('db-pullover', 'Dumbbell Pullover', 'Göğüs'), E('pushup-feet-up', 'Ayaklar Yüksekte Şınav', 'Göğüs'),
  // Sırt çeşitleri
  E('db-row', 'One-Arm Dumbbell Row', 'Sırt'), E('tbar-row', 'T-Bar Row', 'Sırt'), E('row-chest', 'Chest-Supported Row', 'Sırt'),
  E('row-machine', 'Machine Row', 'Sırt'), E('row-plate', 'Plakalı Row Makinesi (Plate-Loaded Row)', 'Sırt'),
  E('body-row', 'Inverted Row', 'Sırt'), E('chinup', 'Ters Tutuş Barfiks (Chin-Up)', 'Sırt'),
  E('pullup-assisted', 'Destekli Barfiks (Assisted Pull-Up)', 'Sırt'),
  E('pullup-neutral', 'Paralel Tutuş Barfiks', 'Sırt'), E('pullup-wide', 'Geniş Tutuş Barfiks', 'Sırt'),
  E('pulldown-wide', 'Wide-Grip Lat Pulldown', 'Sırt'), E('pulldown-v', 'V-Bar Lat Pulldown', 'Sırt'),
  E('straight-pulldown', 'Straight-Arm Pulldown', 'Sırt'), E('sumo-deadlift', 'Sumo Deadlift', 'Sırt', true),
  E('db-deadlift', 'Dumbbell Deadlift', 'Sırt'), E('smith-deadlift', 'Smith Machine Deadlift', 'Sırt'),
  E('goodmorning', 'Good Morning', 'Sırt', true), E('hyperext', 'Back Extension', 'Sırt'), E('superman', 'Superman', 'Sırt'),
  E('shrug-bar', 'Barbell Shrug', 'Sırt', true), E('shrug-db', 'Dumbbell Shrug', 'Sırt'),
  // Omuz çeşitleri
  E('db-ohp', 'Dumbbell Shoulder Press', 'Omuz'), E('db-ohp-one', 'One-Arm Dumbbell Shoulder Press', 'Omuz'),
  E('arnold', 'Arnold Press', 'Omuz'), E('machine-ohp', 'Machine Shoulder Press', 'Omuz'),
  E('lateral-cable', 'Cable Lateral Raise', 'Omuz'), E('lateral-machine', 'Machine Lateral Raise', 'Omuz'),
  E('front-raise', 'Dumbbell Front Raise', 'Omuz'), E('front-raise-cable', 'Cable Front Raise', 'Omuz'),
  E('rear-fly', 'Bent-Over Rear Delt Fly', 'Omuz'), E('rear-incline', 'Lying Rear Delt Fly', 'Omuz'),
  E('rear-cable', 'Cable Rear Delt Fly', 'Omuz'), E('rear-machine', 'Reverse Pec Deck', 'Omuz'),
  E('rear-row', 'Barbell Rear Delt Row', 'Omuz', true), E('upright-row', 'Barbell Upright Row', 'Omuz', true),
  E('upright-row-cable', 'Cable Upright Row', 'Omuz'), E('int-rotation', 'Cable Internal Rotation', 'Omuz'),
  // Bacak ve kalça çeşitleri
  E('front-squat', 'Front Squat', 'Bacak', true), E('box-squat', 'Box Squat', 'Bacak', true),
  E('overhead-squat', 'Overhead Squat', 'Bacak', true), E('smith-squat', 'Smith Machine Squat', 'Bacak'),
  E('hack-squat', 'Hack Squat', 'Bacak'), E('goblet-squat', 'Goblet Squat', 'Bacak'), E('db-squat', 'Dumbbell Squat', 'Bacak'),
  E('sumo-squat', 'Dumbbell Sumo Squat', 'Bacak'), E('sissy', 'Sissy Squat', 'Bacak'),
  E('split-squat', 'Bulgarian Split Squat', 'Bacak', true), E('lunge-bar', 'Barbell Lunge', 'Bacak', true),
  E('lunge-db', 'Dumbbell Lunge', 'Bacak'), E('lunge-walk', 'Walking Lunge', 'Bacak'), E('lunge-rear', 'Reverse Lunge', 'Bacak'),
  E('side-lunge', 'Barbell Side Lunge', 'Bacak', true), E('stepup', 'Dumbbell Step-Up', 'Bacak'),
  E('legpress-narrow', 'Narrow-Stance Leg Press', 'Bacak'), E('legcurl-seated', 'Seated Leg Curl', 'Bacak'),
  E('legcurl-standing', 'Standing Leg Curl', 'Bacak'), E('hip-thrust', 'Hip Thrust', 'Bacak', true),
  E('glute-bridge', 'Glute Bridge', 'Bacak'), E('glute-kickback', 'Cable Glute Kickback', 'Bacak'),
  E('abductor', 'Hip Abduction Machine', 'Bacak'), E('adductor', 'Hip Adduction Machine', 'Bacak'),
  E('calf-seated', 'Seated Calf Raise', 'Bacak'), E('calf-legpress', 'Leg Press Calf Raise', 'Bacak'),
  E('calf-bar', 'Barbell Calf Raise', 'Bacak', true), E('calf-smith', 'Smith Machine Calf Raise', 'Bacak'),
  // Biceps ve ön kol çeşitleri
  E('db-curl', 'Dumbbell Curl', 'Kol'), E('db-curl-alt', 'Alternating Dumbbell Curl', 'Kol'),
  E('incline-curl', 'Incline Dumbbell Curl', 'Kol'), E('concentration', 'Concentration Curl', 'Kol'),
  E('ez-curl', 'EZ Bar Curl', 'Kol'), E('drag-curl', 'Drag Curl', 'Kol', true), E('preacher-ez', 'Preacher Curl', 'Kol'),
  E('preacher-db', 'One-Arm Preacher Curl', 'Kol'), E('preacher-machine', 'Machine Preacher Curl', 'Kol'),
  E('spider', 'Spider Curl', 'Kol'), E('cable-curl', 'Cable Curl', 'Kol'), E('rope-hammer', 'Rope Hammer Curl', 'Kol'),
  E('hammer-cross', 'Cross-Body Hammer Curl', 'Kol'), E('reverse-curl', 'Reverse Dumbbell Curl', 'Kol'), E('zottman', 'Zottman Curl', 'Kol'),
  // Triceps çeşitleri
  E('bench-close', 'Close-Grip Bench Press', 'Kol', true), E('pushup-close', 'Dar Tutuş Şınav', 'Kol'),
  E('pushdown-rope', 'Rope Triceps Pushdown', 'Kol'), E('pushdown-v', 'V-Bar Triceps Pushdown', 'Kol'),
  E('pushdown-reverse', 'Reverse-Grip Triceps Pushdown', 'Kol'), E('skullcrusher', 'Skull Crusher', 'Kol', true),
  E('db-skull', 'Dumbbell Skull Crusher', 'Kol'), E('overhead-ext-db', 'Dumbbell Overhead Triceps Extension', 'Kol'),
  E('overhead-ext-bar', 'Barbell Overhead Triceps Extension', 'Kol', true), E('lying-ext-cable', 'Lying Cable Triceps Extension', 'Kol'),
  E('kickback', 'Triceps Kickback', 'Kol'), E('bench-dips', 'Bench Dips', 'Kol'), E('dips-machine', 'Machine Dips', 'Kol'),
  E('triceps-machine', 'Machine Triceps Extension', 'Kol'),
  // Karın çeşitleri
  E('crunch-floor', 'Crunch', 'Karın'), E('crunch-decline', 'Decline Crunch', 'Karın'), E('crunch-oblique', 'Decline Oblique Crunch', 'Karın'),
  E('crunch-cross', 'Cross-Body Crunch', 'Karın'), E('crunch-ball', 'Stability Ball Crunch', 'Karın'), E('air-bike', 'Bicycle Crunch', 'Karın'),
  E('hip-raise', 'Reverse Crunch', 'Karın'), E('bench-legraise', 'Lying Leg Raise', 'Karın'), E('ab-rollout', 'Ab Rollout', 'Karın'),
  E('side-bend', 'Dumbbell Side Bend', 'Karın'), E('ball-pullin', 'Stability Ball Knee Tuck', 'Karın'), E('russian-twist', 'Russian Twist', 'Karın'),
]
/**
 * Kayıtlı listeye eksik hazır hareketleri ekler; var olan kayıtlara (gizlilik, grup) dokunmaz.
 * Kullanıcı aynı adla kendi hareketini açtıysa ikincisi eklenmez.
 */
export function withBuiltIns(saved: Exercise[]): Exercise[] {
  const ids = new Set(saved.map(e => e.id)), names = new Set(saved.map(e => searchKey(e.name)))
  return [...saved, ...exercises.filter(e => !ids.has(e.id) && !names.has(searchKey(e.name)))]
}
const T = (id: string, name: string, order: number, items: [string, number][]): Template =>
  ({ id, name, order, items: items.map(([exerciseId, sets]) => ({ exerciseId, sets })) })
export const templates: Template[] = [
  T('push', 'Push', 0, [['bench', 4], ['ohp', 3], ['incline-db', 3], ['lateral', 3], ['pushdown', 3]]),
  T('pull', 'Pull', 1, [['deadlift', 3], ['pulldown', 3], ['row', 3], ['facepull', 3], ['curl', 3]]),
  T('legs', 'Legs', 2, [['squat', 4], ['rdl', 3], ['legpress', 3], ['legcurl', 3], ['calf', 4]]),
]
export const fresh = (): Data => ({ exercises, templates, workouts: [], active: null, settings: { barKg: 20 } })

/** Yalnızca demo derlemesinde kullanılan örnek geçmiş. */
export function demoWorkouts(now: number): Workout[] {
  const base: Record<string, [number, number]> = {
    bench: [50, 2.5], ohp: [30, 2.5], 'incline-db': [16, 1], lateral: [7, 0.5], pushdown: [20, 1.25],
    deadlift: [80, 5], pulldown: [45, 2.5], row: [45, 2.5], facepull: [15, 1.25], curl: [22.5, 1.25],
    squat: [65, 5], rdl: [55, 2.5], legpress: [100, 10], legcurl: [30, 2.5], calf: [40, 5],
  }
  return Array.from({ length: 18 }, (_, i) => {
    const t = templates[i % 3], cycle = Math.floor(i / 3)
    const d = new Date(now)
    d.setDate(d.getDate() - Math.round((17 - i) * 2.3) - 1)
    d.setHours(18, 30, 0, 0)
    return {
      id: 'demo-' + i, name: t.name, templateId: t.id, startedAt: +d, note: '',
      entries: t.items.map(it => {
        const [b, step] = base[it.exerciseId]
        const kg = b + step * (cycle === 3 ? 2 : cycle)
        return { exerciseId: it.exerciseId, sets: Array.from({ length: it.sets }, (_, k) => ({ kg, reps: (cycle === 3 ? 10 : 8) - (k > 1 ? 1 : 0) })) }
      }),
    }
  })
}
