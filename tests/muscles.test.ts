import test from 'node:test'
import assert from 'node:assert/strict'
import { ALL, MUSCLES, cycle, hasMuscles, muscleShare, musclesOf } from '../src/muscles.ts'
import { VIEWS } from '../src/body-shapes.ts'
import { exercises, fresh, withBuiltIns } from '../src/seed.ts'
import { parseBackup } from '../src/logic.ts'
import type { Exercise } from '../src/types.ts'

test('her hazır hareketin geçerli ana kası var, tekrar yok', () => {
  for (const e of exercises) {
    assert.ok(hasMuscles(e.id), e.id + ' için muscles.ts içinde TABLE satırı yok')
    const { main, help, guess } = musclesOf(e), all = [...main, ...help]
    assert.ok(main.length && !guess, e.id)
    assert.equal(new Set(all).size, all.length, e.id)
    for (const m of all) assert.ok(MUSCLES[m], `${e.id}: ${m}`)
  }
})
test('ana kas hareketin kas grubuyla uyumlu', () => {
  const region: Record<string, string> = {
    Göğüs: 'ustgogus ortagogus altgogus', Sırt: 'kanat kurek bel trapez kalca', Omuz: 'onomuz yanomuz arkaomuz rotator',
    Bacak: 'onbacak arkabacak kalca diskalca icbacak baldir', Kol: 'biceps triceps bilek', Karın: 'karin yankarin',
  }
  for (const e of exercises) assert.ok(musclesOf(e).main.some(m => region[e.group].split(' ').includes(m)), e.id)
})
test('her kas vücut haritasında çizili', () => {
  const drawn = new Set(VIEWS.flatMap(v => v.parts.map(p => p.m)))
  assert.deepEqual(ALL.filter(m => !drawn.has(m)), [])
})
test('kullanıcının hareketinde tahmin ve seçim', () => {
  const mine = (x: Partial<Exercise>) => musclesOf({ id: 'x1', name: 'Mavi alet', group: 'Diğer', ...x })
  assert.deepEqual(mine({}), { main: [], help: [], guess: true })
  assert.deepEqual(mine({ group: 'Kol', desc: 'arka kol aşağı itme' }).main, ['triceps'])
  assert.deepEqual(mine({ group: 'Sırt' }).main, ['kurek', 'kanat'])
  assert.deepEqual(mine({ group: 'Sırt', muscles: { main: ['bel', 'yok'], help: ['bel', 'kalca'] } }), { main: ['bel'], help: ['kalca'], guess: false })
  let w = cycle({ main: [], help: [] }, 'bel')
  assert.deepEqual(w, { main: ['bel'], help: [] })
  assert.deepEqual(w = cycle(w, 'bel'), { main: [], help: ['bel'] })
  assert.deepEqual(cycle(w, 'bel'), { main: [], help: [] })
})
test('seçilen kaslar yedekte korunur, kassız eski yedek açılır', () => {
  const { active, ...f } = fresh()
  const back = (muscles: unknown) => withBuiltIns(parseBackup(JSON.stringify({ app: 'antreman-defteri', ...f, exercises: [{ id: 'x1', name: 'Mavi alet', group: 'Sırt', muscles }] })).exercises)[0]
  assert.deepEqual(back({ main: ['bel'], help: [] }).muscles, { main: ['bel'], help: [] })
  assert.equal(back(undefined).muscles, undefined)
  assert.throws(() => back({ main: 'bel' })); assert.throws(() => back({ main: [1], help: [] }))
})
test('kas dağılımı: ana 1, yardımcı yarım set, bölge bir kez, eşit set eşit yüzde', () => {
  const s = muscleShare([{ exerciseId: 'bench', sets: 4 }, { exerciseId: 'pushdown', sets: 2 }], exercises)
  assert.deepEqual(s.rows.map(r => [r.name, r.sets, r.pct]), [['Göğüs', 4, 40], ['Arka kol (triceps)', 4, 40], ['Omuz', 2, 20]])
  assert.deepEqual(s.rows[0].muscles, ['ortagogus', 'altgogus', 'ustgogus'])
  assert.equal(s.each.get('ustgogus'), 2)
  const tie = muscleShare([{ exerciseId: 'bench', sets: 3 }, { exerciseId: 'pulldown', sets: 3 }, { exerciseId: 'lateral', sets: 3 }], exercises).rows.filter(r => r.sets === 1.5)
  assert.ok(tie.length > 1 && tie.every(r => r.pct === tie[0].pct))
})
test('kası bilinmeyen ve silinmiş hareket hesaba girmez, adı söylenir', () => {
  const mine: Exercise = { id: 'x1', name: 'Mavi alet', group: 'Diğer' }
  const s = muscleShare([{ exerciseId: 'x1', sets: 3 }, { exerciseId: 'yok', sets: 3 }, { exerciseId: 'curl', sets: 2 }], [...exercises, mine])
  assert.deepEqual(s.unknown, ['Mavi alet', 'Silinmiş hareket'])
  assert.deepEqual(s.rows.map(r => r.pct), [67, 33])
  assert.deepEqual(muscleShare([], exercises).rows, [])
})
