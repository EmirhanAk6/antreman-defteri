import test from 'node:test'
import assert from 'node:assert/strict'
import * as L from '../src/logic.ts'
import { existsSync, readdirSync } from 'node:fs'
import { GROUPS, demoWorkouts, exercises, fresh, withBuiltIns } from '../src/seed.ts'

test('kilo ve tekrar okuma', () => {
  assert.deepEqual(L.parseSet('62,5', '8'), { kg: 62.5, reps: 8 })
  assert.deepEqual(L.parseSet('', '12'), { kg: 0, reps: 12 })
  for (const [k, r] of [['60', ''], ['60', '0'], ['abc', '8'], ['60', '7,5'], ['-5', '8']]) assert.equal(L.parseSet(k, r), null)
})
test('plaka hesabı', () => {
  assert.deepEqual(L.platesFor(60, 20), { plates: [20], rest: 0 })
  assert.deepEqual(L.platesFor(102.5, 20), { plates: [25, 15, 1.25], rest: 0 })
  assert.deepEqual(L.platesFor(61, 20), { plates: [20], rest: 0.5 })
})
test('1RM ve rekor', () => {
  assert.equal(L.e1rm({ kg: 100, reps: 1 }), 100)
  assert.equal(L.e1rm({ kg: 60, reps: 10 }), 80)
  const h = [{ at: 1, sets: [{ kg: 60, reps: 8 }] }]
  assert.equal(L.isRecord(h, [], { kg: 60, reps: 9 }), true)
  assert.equal(L.isRecord(h, [{ kg: 60, reps: 9 }], { kg: 60, reps: 9 }), false)
  assert.equal(L.isRecord([], [], { kg: 60, reps: 9 }), false)
})
test('destekli barfikste az kilo daha iyidir', () => {
  const h = [{ at: 1, sets: [{ kg: 40, reps: 8 }] }]
  assert.equal(L.isRecord(h, [], { kg: 35, reps: 6 }, true), true)
  assert.equal(L.isRecord(h, [], { kg: 40, reps: 9 }, true), true)
  assert.equal(L.isRecord(h, [], { kg: 45, reps: 12 }, true), false)
  const sets = [{ kg: 40, reps: 8 }, { kg: 30, reps: 5 }]
  assert.equal(L.itemsFrom([{ exerciseId: 'pullup-assisted', sets }])[0].kg, 30)
  assert.equal(L.volume([{ exerciseId: 'pullup-assisted', sets }, { exerciseId: 'row-plate', sets }]), 470)
})
test('yalnızca işaretli setler kaydedilir', () => {
  const d = { id: 'a', name: 'x', startedAt: 1, note: '', entries: [{ id: 'e', exerciseId: 'bench', sets: [{ id: '1', kg: '60', reps: '8', done: true }, { id: '2', kg: '60', reps: '8', done: false }] }] }
  assert.equal(L.setCount(L.finishDraft(d, [])!.entries), 1)
  d.entries[0].sets[0].done = false
  assert.equal(L.finishDraft(d, []), null)
})
test('sıradaki program ve hafta başı', () => {
  const f = fresh()
  assert.equal(L.nextTemplateId(f), 'push')
  f.workouts = demoWorkouts(Date.now()).slice(0, 1)
  assert.equal(L.nextTemplateId(f), 'pull')
  assert.equal(L.weekStart(+new Date(2026, 11, 27, 23)).getDate(), 21)
})
test('aylık takvimin günleri', () => {
  const dec = L.monthDays(2026, 11) // 1 Aralık 2026 salı
  assert.deepEqual(dec.slice(0, 2), [null, '2026-12-01'])
  assert.equal(dec.at(-1), '2026-12-31')
  assert.equal(L.monthDays(2026, 1)[6], '2026-02-01') // pazar, ilk satırın sonu
  assert.equal(L.monthDays(2026, 5)[0], '2026-06-01') // pazartesi, boşluk yok
  assert.equal(L.monthDays(2028, 1).filter(Boolean).length, 29)
  for (let m = 0; m < 12; m++) { const ds = L.monthDays(2015, m).filter(Boolean); assert.equal(new Set(ds).size, ds.length) }
})
test('yedek gidiş dönüş ve bozuk dosya', () => {
  const f = { ...fresh(), workouts: demoWorkouts(Date.now()) }
  const { active, ...rest } = f
  assert.deepEqual(L.parseBackup(JSON.stringify({ app: 'antreman-defteri', ...rest })), rest)
  assert.throws(() => L.parseBackup('{}')); assert.throws(() => L.parseBackup('x'))
})
test('program hedefi son antrenmana göre önceliklidir', () => {
  const ws = [{ id: 'w', name: 'x', startedAt: 1, note: '', entries: [{ exerciseId: 'bench', sets: [{ kg: 60, reps: 8 }] }] }]
  const v = (t?: object) => { const [s] = L.draftSets(ws, 'bench', 1, t); return [s.kg, s.reps] }
  assert.deepEqual(v(), ['60', '8'])
  assert.deepEqual(v({ kg: 72.5 }), ['72,5', '8'])
  assert.deepEqual(v({ kg: 70, reps: 5 }), ['70', '5'])
  assert.deepEqual(L.itemsFrom(ws[0].entries), [{ exerciseId: 'bench', sets: 1, kg: 60, reps: 8 }])
})
test('hazır hareketler tutarlı', () => {
  assert.equal(new Set(exercises.map(e => e.id)).size, exercises.length)
  assert.equal(new Set(exercises.map(e => L.searchKey(e.name))).size, exercises.length)
  assert.ok(exercises.every(e => GROUPS.includes(e.group)))
  const dir = new URL('../src/media/', import.meta.url)
  for (const f of readdirSync(dir).filter(f => f.endsWith('-0.webp'))) {
    assert.ok(exercises.some(e => e.id === f.slice(0, -7)), f)
    assert.ok(existsSync(new URL(f.replace('-0.', '-1.'), dir)), f)
  }
})
test('güncellemede eski liste korunur, yeni hareketler eklenir', () => {
  const old = [{ ...exercises[0], archived: true }, { id: 'benim', name: 'hıp thrust', group: 'Diğer' }]
  const all = withBuiltIns(old)
  assert.deepEqual(all.slice(0, 2), old)
  assert.equal(all.length, exercises.length)
  assert.ok(!all.some(e => e.id === 'hip-thrust'))
  assert.deepEqual(withBuiltIns(all), all)
})
test('geçmiş tarihli kayıt', () => {
  const now = +new Date(2026, 11, 25, 9), w = (id: string, t: number, kg: number) => ({ id, name: 'x', startedAt: t, note: '', entries: [{ exerciseId: 'bench', sets: [{ kg, reps: 8 }] }] })
  const noon = +new Date(2026, 10, 3, 12)
  assert.equal(L.dayInput(noon), '2026-11-03')
  assert.equal(L.timeOnDay('2026-11-03', [], now), noon)
  assert.equal(L.timeOnDay('2026-12-25', [], now), now)
  for (const bad of ['', '2026-12-26', '2026-02-30', '0026-11-03', '1969-01-01']) assert.equal(L.timeOnDay(bad, [], now), null)
  const ws = [w('a', noon, 60), w('b', +new Date(2026, 11, 20), 80)]
  assert.equal(L.timeOnDay('2026-11-03', ws, now), noon + 1)
  // Araya girilen antrenman sonraki kayıtları "önceki" saymaz.
  assert.equal(L.draftSets(L.before(ws, +new Date(2026, 10, 10, 12)), 'bench', 1)[0].kg, '60')
})
test('+ ve − makinenin kademesine uyar', () => {
  const ex = (load?: object, id = 'x') => ({ id, name: 'x', group: 'Sırt', load })
  assert.equal(L.bumpKg('60', 1, ex()), '62,5')
  assert.equal(L.bumpKg('62,5', -1, ex({ step: 1.25 })), '61,25')
  assert.equal(L.bumpKg('', 1, ex({ step: 5 })), '5')
  assert.equal(L.bumpKg('3', -1, ex({ step: 5 })), '')
  assert.equal(L.bumpKg('abc', 1, ex()), 'abc')
  // Plakalı makinede toplam yazılır, varsayılan kademe her tarafa 2,5 kg.
  assert.equal(L.bumpKg('40', 1, ex(undefined, 'row-plate')), '45')
  assert.equal(L.isSided(ex({ sides: false }, 'row-plate')), false)
  const list = { list: [5, 12.5, 20], step: 5 }
  assert.equal(L.bumpKg('5', 1, ex(list)), '12,5')
  assert.equal(L.bumpKg('15', 1, ex(list)), '20')
  assert.equal(L.bumpKg('15', -1, ex(list)), '12,5')
  assert.equal(L.bumpKg('20', 1, ex(list)), '20')
  assert.equal(L.bumpKg('5', -1, ex(list)), '5')
  assert.equal(L.bumpReps('8', 1), '9'); assert.equal(L.bumpReps('1', -1), '1'); assert.equal(L.bumpReps('', 1), '1')
})
test('kilo listesi okuma', () => {
  assert.deepEqual(L.parseList('20 5 12,5 5'), [5, 12.5, 20])
  assert.deepEqual(L.parseList('5, 10, 15'), [5, 10, 15])
  for (const x of ['', '5', '5 x', '0 5', '5,10,15']) assert.equal(L.parseList(x), null)
})
test('makine ayarı yedekte korunur, ayarsız eski yedek açılır', () => {
  const { active, ...f } = fresh()
  const load = { sides: true, step: 5, list: [5, 12.5], note: 'koltuk 4' }
  const back = (l: unknown) => L.parseBackup(JSON.stringify({ app: 'antreman-defteri', ...f, exercises: [{ ...f.exercises[0], load: l }] })).exercises
  assert.deepEqual(back(load)[0].load, load)
  assert.equal(back(undefined)[0].load, undefined)
  assert.deepEqual(withBuiltIns(back(load))[0].load, load)
  assert.throws(() => back({ step: 'x' })); assert.throws(() => back({ list: [5] }))
})
test('tek tek yapılan hareket iki taraf sayılır, eski kayıt değişmez', () => {
  const hammer = exercises.find(e => e.id === 'hammer')!, sets = [{ kg: 7.5, reps: 8 }]
  const d = { id: 'a', name: 'x', startedAt: 1, note: '', entries: [{ id: 'e', exerciseId: 'hammer', sets: [{ id: '1', kg: '7,5', reps: '8', done: true }] }] }
  const w = L.finishDraft(d, [{ ...hammer, load: { arms: true } }])!
  assert.deepEqual(w.entries, [{ exerciseId: 'hammer', arms: true, sets }])
  assert.equal(L.volume(w.entries), 120)
  assert.deepEqual(L.finishDraft(d, [hammer])!.entries, [{ exerciseId: 'hammer', sets }])
  assert.equal(L.volume([{ exerciseId: 'hammer', sets }]), 60)
  assert.equal(L.isArms({ ...hammer, load: { arms: true, sides: true } }), false)
  const { active, ...f } = fresh()
  const file = (arms: unknown) => JSON.stringify({ app: 'antreman-defteri', ...f, workouts: [{ ...w, entries: [{ ...w.entries[0], arms }] }] })
  assert.equal(L.parseBackup(file(true)).workouts[0].entries[0].arms, true)
  assert.equal(L.volume(L.parseBackup(file(undefined)).workouts[0].entries), 60)
  assert.throws(() => L.parseBackup(file('x')))
})
test('beklemeli merdiven seti', () => {
  const hold = (kg: number, reps: number) => ({ kg, reps, hold: true }), n = (kg: number, reps: number) => ({ kg, reps })
  assert.equal(L.totalReps(hold(10, 8)), 36); assert.equal(L.totalReps(n(10, 8)), 8)
  assert.equal(L.volume([{ exerciseId: 'curl', sets: [hold(10, 8), n(10, 8)] }]), 440)
  assert.equal(L.volume([{ exerciseId: 'curl', arms: true, sets: [hold(10, 8)] }]), 720)
  assert.equal(L.setText(hold(10, 8)), '10 × 1→8 beklemeli'); assert.equal(L.setText(n(7.5, 8), true), '7,5 × 8+8')
  // Rekor yalnızca aynı tür setler arasında.
  const h = [{ at: 1, sets: [n(10, 12), hold(10, 7)] }]
  assert.equal(L.isRecord(h, [n(10, 12)], hold(10, 8)), true)
  assert.equal(L.isRecord(h, [hold(10, 8)], hold(10, 8)), false)
  assert.equal(L.isRecord([{ at: 1, sets: [n(10, 5)] }], [], hold(10, 8)), false)
  assert.equal(L.isRecord([{ at: 1, sets: [n(10, 5), hold(10, 12)] }], [], n(10, 6)), true)
  // Kayıt, sonraki antrenman ve program.
  const box = { id: '1', kg: '10', reps: '8', done: true }
  const d = { id: 'a', name: 'x', startedAt: 1, note: '', entries: [{ id: 'e', exerciseId: 'curl', sets: [box, { ...box, hold: true }, { ...box, hold: false }] }] }
  const w = L.finishDraft(d, [])!
  assert.deepEqual(w.entries[0].sets, [n(10, 8), hold(10, 8), n(10, 8)])
  const next = L.draftSets([w], 'curl', 3, { kg: 12, reps: 5 })
  assert.deepEqual(next.map(s => [s.kg, s.reps, !!s.hold]), [['12', '5', false], ['10', '8', true], ['12', '5', false]])
  assert.deepEqual(L.itemsFrom(w.entries), [{ exerciseId: 'curl', sets: 3, kg: 10, reps: 8 }])
  assert.deepEqual(L.itemsFrom([{ exerciseId: 'curl', sets: [hold(10, 8)] }]), [{ exerciseId: 'curl', sets: 1 }])
  assert.deepEqual(L.withHolds([{ reps: '8' }, { reps: '9', hold: true }], [true, true]), [{ reps: '', hold: true }, { reps: '9', hold: true }])
  const { active, ...f } = fresh()
  const file = (x: unknown) => JSON.stringify({ app: 'antreman-defteri', ...f, workouts: [{ ...w, entries: [{ exerciseId: 'curl', sets: [{ kg: 10, reps: 8, hold: x }] }] }] })
  assert.deepEqual(L.parseBackup(file(true)).workouts[0].entries[0].sets, [hold(10, 8)])
  assert.deepEqual(L.parseBackup(file(undefined)).workouts[0].entries[0].sets, [n(10, 8)])
  assert.throws(() => L.parseBackup(file('x')))
})
