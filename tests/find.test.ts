import test from 'node:test'
import assert from 'node:assert/strict'
import { findByDescription, guessGroup, hasTags, nextQuestion, tagLabel, tagsOf, type Answer } from '../src/find.ts'
import { exercises } from '../src/seed.ts'
import { parseBackup } from '../src/logic.ts'
import type { Exercise } from '../src/types.ts'

const ids = (s: string, a: Answer[] = [], xs: Exercise[] = exercises) => findByDescription(xs, s, a).map(m => m.ex.id)

test('her hazır hareketin geçerli etiketleri var', () => {
  for (const e of exercises) {
    assert.ok(hasTags(e.id), e.id + ' için find.ts içinde TAGS satırı yok')
    for (const t of tagsOf(e)) assert.ok(tagLabel(t), `${e.id}: ${t}`)
  }
})
test('anlatılan hareket ilk sırada çıkar', () => {
  const cases: [string, string][] = [
    ['göğüs destekli sırt çekiş makinesi sağ ve sola ağırlık takmalı', 'row-plate'],
    ['göğsümü pede dayayıp kendime doğru çektiğim, iki yanına plaka taktığım makine', 'row-plate'],
    ['gogus destekli sirt cekis makinasi saga sola agirlik takmali', 'row-plate'],
    ['oturup kollarımı önde birleştirdiğim göğüs makinesi', 'pec-deck'], ['kelebek', 'pec-deck'], ['ters kelebek makinesi', 'rear-machine'],
    ['yüzüstü yatıp topuklarımı kalçama çektiğim makine', 'legcurl'], ['oturarak bacakları öne uzatma makinesi', 'legext'],
    ['bacakları yana açma makinesi', 'abductor'], ['bacakları içe doğru kapattığım makine', 'adductor'],
    ['kabloda iple arka kol aşağı itme', 'pushdown-rope'], ['dambılları yana kaldırma omuz', 'lateral'], ['ipi yüzüme çekme', 'facepull'],
    ['sırtım sehpada barı kalçamla yukarı itiyorum', 'hip-thrust'], ['bar omzumda çömelip kalkıyorum', 'squat'],
    ['dirseklerimi sehpaya yaslayıp z barla pazu bükme', 'preacher-ez'], ['makine desteğiyle barfiks', 'pullup-assisted'],
    ['yatarak alnıma doğru indirdiğim bar arka kol', 'skullcrusher'], ['eğilip barı karnıma çekme', 'row'], ['leg press', 'legpress'], ['raylı barda çömelme', 'smith-squat'],
  ]
  for (const [s, id] of cases) assert.equal(ids(s)[0], id, s)
})
test('adı tam yazılan hareket ilk sırada', () => {
  for (const e of exercises) assert.ok(ids(e.name).slice(0, 3).includes(e.id), `${e.name}: ${ids(e.name).slice(0, 4)}`)
})
test('yazım hatası ve olumsuz anlatım', () => {
  assert.ok(ids('gögüs desdekli sirt cekis').slice(0, 3).includes('row-plate'))
  assert.equal(ids('göğüs itiş makine değil dambıl')[0], 'db-bench')
  assert.deepEqual(ids(''), [])
  assert.deepEqual(ids('asdf qwe'), [])
})
test('sorular her hareketi bulunabilir bırakır ve biter', () => {
  for (const text of ['göğüs', 'sırt makinesi', 'kol', 'bacak', 'omuz', 'asdf qwe']) {
    const start = ids(text).length ? ids(text) : exercises.map(e => e.id)
    for (const id of start) {
      const tags = tagsOf(exercises.find(e => e.id === id)!), answers: Answer[] = []
      for (let q = nextQuestion(exercises, text, answers); q; q = nextQuestion(exercises, text, answers)) {
        const tag = q.options.find(t => tags.has(t) && !(t === 'itis' && (tags.has('ustitis') || tags.has('astitis'))) && !(t === 'cekis' && tags.has('astcekis')))
        answers.push({ q: q.id, tag: tag ?? (q.none ? null : undefined) })
        assert.ok(answers.length <= 8)
      }
      if (answers.some(a => a.tag !== undefined)) assert.ok(ids(text, answers).includes(id), `${text} → ${id}: ${JSON.stringify(answers)}`)
    }
  }
  assert.equal(nextQuestion(exercises, 'kelebek'), null)
  assert.equal(nextQuestion(exercises, ''), null)
})
test('kullanıcının anlattığı hareket sonra da bulunur ve yedekte kalır', () => {
  const mine: Exercise = { id: 'x1', name: 'Mavi alet', group: 'Sırt', desc: 'göğsümü dayayıp çektiğim plaka takmalı makine' }
  assert.ok(ids('göğüs destekli plakalı sırt çekiş makinesi', [], [...exercises, mine]).slice(0, 2).includes('x1'))
  assert.equal(guessGroup(mine.desc!), undefined)
  assert.equal(guessGroup('dambılla pazu bükme'), 'Kol')
  const b = parseBackup(JSON.stringify({ app: 'antreman-defteri', settings: { barKg: 20 }, exercises: [mine], templates: [], workouts: [] }))
  assert.equal(b.exercises[0].desc, mine.desc)
})
test('gizlenen hareket önerilmez', () => {
  assert.ok(!ids('kelebek', [], exercises.map(e => e.id === 'pec-deck' ? { ...e, archived: true } : e)).includes('pec-deck'))
})
