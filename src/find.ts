import type { Exercise } from './types.ts'

/**
 * Anlatarak hareket bulma. Yazılan cümle LEXICON ile etiketlere çevrilir ("göğsümü dayayıp" → destekli),
 * her hareketin TAGS satırıyla karşılaştırılır. İnternet gerekmez.
 */
const LABELS = {
  // Kas
  gogus: 'Göğüs', ustgogus: 'Üst göğüs', altgogus: 'Alt göğüs', sirt: 'Sırt', bel: 'Bel', trapez: 'Trapez',
  omuz: 'Omuz', onomuz: 'Ön omuz', yanomuz: 'Yan omuz', arkaomuz: 'Arka omuz',
  bacak: 'Bacak', onbacak: 'Ön bacak', arkabacak: 'Arka bacak', kalca: 'Kalça', icbacak: 'İç bacak', disbacak: 'Dış kalça', baldir: 'Baldır',
  kol: 'Kol', biceps: 'Ön kol (biceps)', triceps: 'Arka kol (triceps)', bilek: 'Bilek tarafı',
  karin: 'Karın', altkarin: 'Alt karın', yankarin: 'Yan karın',
  // Hareket
  itis: 'İtiş', cekis: 'Kendine çekiş', ustitis: 'Baş üstüne itiş', astcekis: 'Yukarıdan çekiş', astitis: 'Aşağı itiş',
  birlestirme: 'Kolları önde birleştirme', geriacis: 'Kolları geriye açma', yanakaldirma: 'Yana kaldırma', onekaldirma: 'Öne kaldırma',
  bukme: 'Bükme', dogrultma: 'Açıp doğrultma', comelme: 'Çömelme', adim: 'Adım alma', yerden: 'Yerden kaldırma', kalcaitis: 'Kalça itişi',
  bacakacma: 'Bacakları yana açma', bacakkapama: 'Bacakları kapatma', parmakucu: 'Parmak ucunda yükselme', silkme: 'Omuz silkme',
  mekik: 'Mekik', bacakkaldirma: 'Bacak kaldırma', donme: 'Dönme', yanaegilme: 'Yana eğilme', geriitis: 'Bacağı geri itme',
  // Alet
  makine: 'Makine', plakali: 'Plaka takmalı', kablo: 'Kablo', bar: 'Bar', dumbbell: 'Dumbbell', smith: 'Smith makinesi', zbar: 'Z bar',
  vucut: 'Vücut ağırlığı', top: 'Pilates topu', halat: 'Halat', vtutamac: 'V tutamaç',
  // Duruş ve tutuş
  oturarak: 'Oturarak', ayakta: 'Ayakta', sirtustu: 'Sırtüstü', yuzustu: 'Yüzüstü', egimli: 'Eğimli sehpa', tersegimli: 'Baş aşağı eğimli sehpa',
  onegilerek: 'Öne eğilerek', destekli: 'Göğüs destekli', asili: 'Asılarak', scott: 'Scott sehpası', dar: 'Dar', genis: 'Geniş',
  ters: 'Ters tutuş', paralel: 'Avuçlar birbirine bakar', tek: 'Tek taraf', yardimli: 'Makine destekli',
} as const
export type Tag = keyof typeof LABELS
export const tagLabel = (t: Tag) => LABELS[t]

const order = Object.keys(LABELS) as Tag[]
const between = (a: Tag, b: Tag) => new Set(order.slice(order.indexOf(a), order.indexOf(b) + 1))
const WHAT = between('gogus', 'geriitis')
/** Kas ve hareket, alet ve duruştan daha belirleyicidir. */
const weight = (t: Tag) => (t === 'bacak' || t === 'kol' ? 2 : WHAT.has(t) ? 3 : 2)

/** Hazır hareketlerin etiketleri. seed.ts'e hareket eklenince buraya da satır eklenir (testi var). */
const TAGS: Record<string, string> = {
  bench: 'gogus itis bar sirtustu', 'incline-db': 'gogus ustgogus itis dumbbell egimli sirtustu', 'cable-fly': 'gogus birlestirme kablo ayakta',
  dips: 'gogus altgogus triceps astitis itis vucut asili', pushup: 'gogus itis vucut yuzustu',
  'bench-incline': 'gogus ustgogus itis bar egimli sirtustu', 'bench-decline': 'gogus altgogus itis bar tersegimli sirtustu',
  'db-bench': 'gogus itis dumbbell sirtustu', 'db-decline': 'gogus altgogus itis dumbbell tersegimli sirtustu',
  'db-fly': 'gogus birlestirme dumbbell sirtustu', 'db-fly-incline': 'gogus ustgogus birlestirme dumbbell egimli sirtustu',
  'cable-fly-incline': 'gogus ustgogus birlestirme kablo egimli sirtustu', 'pec-deck': 'gogus birlestirme makine oturarak',
  'chest-press': 'gogus itis makine oturarak', 'chest-press-incline': 'gogus ustgogus itis makine oturarak egimli',
  'smith-bench': 'gogus itis bar smith makine sirtustu', 'smith-incline': 'gogus ustgogus itis bar smith makine egimli sirtustu',
  'db-pullover': 'gogus sirt dumbbell sirtustu', 'pushup-feet-up': 'gogus ustgogus itis vucut yuzustu',

  deadlift: 'sirt bel arkabacak kalca yerden bar ayakta', row: 'sirt cekis bar onegilerek ayakta', pulldown: 'sirt astcekis cekis kablo makine oturarak',
  'cable-row': 'sirt cekis kablo makine oturarak', pullup: 'sirt astcekis cekis vucut asili',
  'db-row': 'sirt cekis dumbbell tek onegilerek', 'tbar-row': 'sirt cekis bar plakali onegilerek ayakta', 'row-chest': 'sirt cekis dumbbell destekli egimli yuzustu',
  'row-machine': 'sirt cekis makine oturarak destekli', 'row-plate': 'sirt cekis makine plakali oturarak destekli',
  'body-row': 'sirt cekis vucut sirtustu asili', chinup: 'sirt biceps astcekis cekis vucut asili ters',
  'pullup-assisted': 'sirt astcekis cekis makine asili yardimli', 'pullup-neutral': 'sirt astcekis cekis vucut asili paralel',
  'pullup-wide': 'sirt astcekis cekis vucut asili genis', 'pulldown-wide': 'sirt astcekis cekis kablo makine oturarak genis',
  'pulldown-v': 'sirt astcekis cekis kablo makine oturarak vtutamac dar paralel', 'straight-pulldown': 'sirt astcekis kablo ayakta',
  'sumo-deadlift': 'sirt kalca icbacak yerden bar ayakta genis', 'db-deadlift': 'sirt bel arkabacak kalca yerden dumbbell ayakta',
  'smith-deadlift': 'sirt bel arkabacak kalca yerden bar smith makine ayakta', goodmorning: 'bel arkabacak kalca bar ayakta onegilerek',
  hyperext: 'bel kalca dogrultma vucut yuzustu', superman: 'bel vucut yuzustu',
  'shrug-bar': 'trapez silkme bar ayakta', 'shrug-db': 'trapez silkme dumbbell ayakta',

  ohp: 'omuz onomuz ustitis itis bar ayakta oturarak', lateral: 'omuz yanomuz yanakaldirma dumbbell ayakta', facepull: 'omuz arkaomuz cekis kablo halat ayakta',
  'db-ohp': 'omuz onomuz ustitis itis dumbbell oturarak', 'db-ohp-one': 'omuz onomuz ustitis itis dumbbell tek',
  arnold: 'omuz onomuz ustitis itis donme dumbbell oturarak', 'machine-ohp': 'omuz onomuz ustitis itis makine oturarak',
  'lateral-cable': 'omuz yanomuz yanakaldirma kablo ayakta tek', 'lateral-machine': 'omuz yanomuz yanakaldirma makine oturarak',
  'front-raise': 'omuz onomuz onekaldirma dumbbell ayakta', 'front-raise-cable': 'omuz onomuz onekaldirma kablo ayakta',
  'rear-fly': 'omuz arkaomuz geriacis dumbbell onegilerek', 'rear-incline': 'omuz arkaomuz geriacis dumbbell yuzustu destekli',
  'rear-cable': 'omuz arkaomuz geriacis kablo', 'rear-machine': 'omuz arkaomuz geriacis makine oturarak destekli',
  'rear-row': 'omuz arkaomuz cekis bar onegilerek', 'upright-row': 'omuz yanomuz trapez cekis bar ayakta', 'upright-row-cable': 'omuz yanomuz trapez cekis kablo ayakta',
  'int-rotation': 'omuz donme kablo ayakta tek',

  squat: 'onbacak kalca comelme bar ayakta', rdl: 'arkabacak kalca bel yerden bar ayakta onegilerek', legpress: 'onbacak kalca itis makine plakali oturarak',
  legcurl: 'arkabacak bukme makine yuzustu', legext: 'onbacak dogrultma makine oturarak', calf: 'baldir parmakucu ayakta makine',
  'front-squat': 'onbacak kalca comelme bar ayakta', 'box-squat': 'onbacak kalca comelme bar oturarak', 'overhead-squat': 'onbacak omuz comelme bar ayakta',
  'smith-squat': 'onbacak kalca comelme bar smith makine ayakta', 'hack-squat': 'onbacak comelme makine plakali', 'goblet-squat': 'onbacak kalca comelme dumbbell ayakta',
  'db-squat': 'onbacak kalca comelme dumbbell ayakta', 'sumo-squat': 'icbacak kalca comelme dumbbell ayakta genis', sissy: 'onbacak comelme vucut ayakta',
  'split-squat': 'onbacak kalca comelme adim bar dumbbell tek', 'lunge-bar': 'onbacak kalca adim bar ayakta', 'lunge-db': 'onbacak kalca adim dumbbell ayakta',
  'lunge-walk': 'onbacak kalca adim dumbbell ayakta', 'lunge-rear': 'onbacak kalca adim dumbbell ayakta', 'side-lunge': 'icbacak kalca adim bar ayakta',
  stepup: 'onbacak kalca adim dumbbell ayakta', 'legpress-narrow': 'onbacak itis makine plakali oturarak dar',
  'legcurl-seated': 'arkabacak bukme makine oturarak', 'legcurl-standing': 'arkabacak bukme makine ayakta tek',
  'hip-thrust': 'kalca kalcaitis bar sirtustu', 'glute-bridge': 'kalca kalcaitis vucut sirtustu', 'glute-kickback': 'kalca geriitis kablo ayakta tek',
  abductor: 'disbacak kalca bacakacma makine oturarak', adductor: 'icbacak bacakkapama makine oturarak',
  'calf-seated': 'baldir parmakucu makine plakali oturarak', 'calf-legpress': 'baldir parmakucu itis makine oturarak',
  'calf-bar': 'baldir parmakucu bar ayakta', 'calf-smith': 'baldir parmakucu bar smith makine ayakta',

  curl: 'biceps bukme bar ayakta', hammer: 'biceps bilek bukme dumbbell paralel ayakta', 'db-curl': 'biceps bukme dumbbell ayakta',
  'db-curl-alt': 'biceps bukme dumbbell tek ayakta', 'incline-curl': 'biceps bukme dumbbell egimli oturarak', concentration: 'biceps bukme dumbbell tek oturarak',
  'ez-curl': 'biceps bukme bar zbar ayakta', 'drag-curl': 'biceps bukme bar ayakta', 'preacher-ez': 'biceps bukme bar zbar scott oturarak',
  'preacher-db': 'biceps bukme dumbbell scott tek oturarak', 'preacher-machine': 'biceps bukme makine scott oturarak',
  spider: 'biceps bukme yuzustu egimli destekli', 'cable-curl': 'biceps bukme kablo ayakta', 'rope-hammer': 'biceps bilek bukme kablo halat paralel ayakta',
  'hammer-cross': 'biceps bilek bukme dumbbell paralel tek ayakta', 'reverse-curl': 'bilek biceps bukme dumbbell ters ayakta', zottman: 'biceps bilek bukme donme dumbbell ayakta',

  pushdown: 'triceps astitis dogrultma kablo ayakta', 'bench-close': 'triceps gogus itis bar dar sirtustu', 'pushup-close': 'triceps gogus itis vucut dar yuzustu',
  'pushdown-rope': 'triceps astitis dogrultma kablo halat ayakta', 'pushdown-v': 'triceps astitis dogrultma kablo vtutamac ayakta',
  'pushdown-reverse': 'triceps astitis dogrultma kablo ters ayakta', skullcrusher: 'triceps dogrultma bar zbar sirtustu', 'db-skull': 'triceps dogrultma dumbbell sirtustu',
  'overhead-ext-db': 'triceps dogrultma ustitis dumbbell', 'overhead-ext-bar': 'triceps dogrultma ustitis bar', 'lying-ext-cable': 'triceps dogrultma kablo sirtustu',
  kickback: 'triceps dogrultma dumbbell onegilerek tek', 'bench-dips': 'triceps astitis vucut', 'dips-machine': 'triceps astitis makine oturarak',
  'triceps-machine': 'triceps dogrultma makine oturarak',

  crunch: 'mekik kablo halat', legraise: 'altkarin bacakkaldirma vucut asili', 'crunch-floor': 'mekik vucut sirtustu', 'crunch-decline': 'mekik vucut tersegimli sirtustu',
  'crunch-oblique': 'yankarin mekik donme vucut tersegimli sirtustu', 'crunch-cross': 'yankarin mekik donme vucut sirtustu', 'crunch-ball': 'mekik top sirtustu',
  'air-bike': 'yankarin mekik donme vucut sirtustu', 'hip-raise': 'altkarin mekik bacakkaldirma vucut sirtustu', 'bench-legraise': 'altkarin bacakkaldirma vucut sirtustu',
  'ab-rollout': 'karin yuzustu', 'side-bend': 'yankarin yanaegilme dumbbell ayakta', 'ball-pullin': 'altkarin bacakkaldirma top yuzustu', 'russian-twist': 'yankarin donme oturarak',
}

/**
 * Kök | seçenek, boşluk = ardışık sözcükler (araya en çok iki sözcük girebilir), sonda nokta = yalnız çekim eki alabilir.
 * Üstteki satır önceliklidir: "göğüs destekli" okununca "göğüs" artık kas sayılmaz.
 * "@id" belirli bir hareketin halk arasındaki adıdır.
 */
const LEXICON: [string, string][] = ([
  ['yuz. ustu yat', 'yuzustu'], ['yuzustu|yuzukoyun yat', 'yuzustu'], ['sirt|sirtim ustu yat', 'sirtustu'], ['sirtustu yat', 'sirtustu'], ['yuz. ustu', 'yuzustu'],
  // Belirli hareketlerin bilinen adları
  ['ters|arka kelebek', '@rear-machine arkaomuz geriacis'], ['kelebek|butterfly|kelebegi', '@pec-deck gogus birlestirme'], ['pec. deck', '@pec-deck'],
  ['paralel bar.|barda', '@dips gogus astitis'], ['yuruyen|yuruyerek lunge|adim', '@lunge-walk adim'],
  ['bacak|leg. pres|press|presi', '@legpress bacak itis'], ['bisiklet', '@air-bike karin mekik'], ['kopru', '@glute-bridge kalca kalcaitis'],
  ['tekerlek', '@ab-rollout karin'], ['ters mekik', '@hip-raise altkarin mekik'], ['yuz.|yuze|yuzume|yuzune|alnima dogru cek', '@facepull arkaomuz cekis'], ['yuz.|yuze|yuzume|yuzune cek', '@facepull arkaomuz cekis'],
  ['ayak|ayaklar yuksek|yukarida|sehpada sinav', '@pushup-feet-up'], ['sinav|push. up.|pushup', '@pushup gogus itis vucut'],
  ['alin|alna|alnima|kafa. dogru indir', '@skullcrusher triceps dogrultma'], ['alin|alna|alnima|kafa. indir', '@skullcrusher triceps dogrultma'],
  ['yardimli|destekli|destek|makine|makinede|agirlik|yardimiyla barfiks', '@pullup-assisted yardimli asili astcekis'],
  ['barfiks yardim|destek|makine', '@pullup-assisted yardimli asili astcekis'], ['barfiks', '@pullup asili astcekis'],
  ['t. bar.', '@tbar-row'], ['cift direk|cable cross', '@cable-fly birlestirme kablo'], ['crossover', '@cable-fly birlestirme kablo'],

  // Duruş; kas adı içerenler kas satırlarından önce gelmeli
  ['gogus|gogs|chest destek|daya|yasla|yasli|ped|pedli|yastik|support', 'destekli'], ['ped|yastik gogus|gogs', 'destekli'], ['destek|daya|yasla gogus|gogs', 'destekli'], ['one. yasla|dayan', 'destekli'],
  ['sirt|sirtim|sirti ustu', 'sirtustu'], ['sirtustu|sirtusutu|uzanarak|uzanip', 'sirtustu'], ['sirt|sirtim|sirtimi daya|yasla|destek', 'oturarak'],
  ['sirtim|sirtimi sehpa|bank', 'sirtustu'], ['yuzustu|yuzukoyun', 'yuzustu'], ['bas|basim asagi', 'tersegimli'], ['ters|asagi egim|egik', 'tersegimli'], ['decline', 'tersegimli'],
  ['one|onde|belden egil', 'onegilerek'], ['egilerek|egilip|bent', 'onegilerek'],
  ['yan|yana|yanlara egil', 'yanaegilme yankarin'], ['egimli|egik|incline', 'egimli'],
  ['scott|skot|skat|preacher|larry', 'scott'], ['pazu|biceps|kol|kollar|kolumu|dirsek sehpa|sehpasi|yaslayarak|dayayarak', 'scott biceps'],

  // Hareket kalıpları
  ['bacak|bacag|diz arka|geri|geriye it|tekme|uzat|kaldir', 'geriitis kalca'], ['tekme|kickback', 'geriitis'],
  ['bacak|bacag|diz yan|yana|disa|disari ac|it', 'bacakacma disbacak'], ['bacak|bacag|diz ac|acma kapa', 'bacakacma bacakkapama'],
  ['bacak|bacag|diz kapa|kapat|birles|sik|sikis', 'bacakkapama icbacak'], ['bacak|bacag|diz ac', 'bacakacma dogrultma bacak'],
  ['topuk|topug kalca', 'bukme arkabacak'], ['bacak|bacag it|itt|iti|itm', '@legpress bacak itis'],
  ['karnim|karnin|gobegim|belime|gogsume cek|gotur', 'cekis sirt'], ['bar. omzumda|omuzumda|omuzda|omzuma|omuzlarimda|sirtimda', 'bar'], ['omzumda|omuzumda|omuzda|omzuma|omuzlarimda|sirtimda bar.', 'bar'],
  ['bacak|bacag|diz uzat|dogrult|duzelt', 'dogrultma onbacak'], ['bacak|bacag|diz|topuk|topug buk|kivir|kir|katla|kalcaya', 'bukme arkabacak'], ['leg. curl', 'bukme arkabacak'],
  ['bacak|bacag|diz kaldir|cek|yukari', 'bacakkaldirma karin'], ['parmak uc', 'parmakucu baldir'], ['topuk|topug kaldir|yuksel', 'parmakucu baldir'],
  ['kalca it|kaldir|yukari', 'kalcaitis kalca'], ['omuz silk|kaldirip|cekme|kulag', 'silkme trapez'], ['silkme|shrug', 'silkme trapez'], ['omuz|omuzlar kulak', 'silkme trapez'],
  ['kol|kollar|kolumu yan|yana|yanlara kaldir|ac', 'yanakaldirma omuz'], ['yan|yana|yanlara|yanlardan kaldir|acis|ac', 'yanakaldirma'], ['lateral raise', 'yanakaldirma'],
  ['kol|kollar one|onde|onumde birles|kapa|kavus|bulus', 'birlestirme gogus'], ['one|onde|onumde birles|kapa|kavus|bulus', 'birlestirme'], ['kucakla|saril|sarilma|fly.|flye', 'birlestirme'],
  ['kol|kollar birles|kapa|kavus', 'birlestirme gogus'], ['kol|kollar one|onume kaldir|uzat', 'onekaldirma omuz'], ['one|onume kaldir', 'onekaldirma'], ['front raise', 'onekaldirma'],
  ['ters fly.|acis', 'geriacis arkaomuz'], ['geri|geriye|arkaya ac', 'geriacis arkaomuz'], ['acis', 'birlestirme'],
  ['bas|basim|basimin|kafa|kafamin|tepe ustune|ustunde|uzerine|arkasina|arkasindan|arkasi it|kaldir|bas|uzat', 'ustitis'], ['bas|basim|basimin|kafa|kafamin ustu|uzer|arka', 'ustitis'],
  ['yukari|yukariya it|bas|pres', 'ustitis'], ['yukaridan|yukardan|ustten|tepeden asagi cek|indir', 'astcekis'], ['yukaridan|yukardan|ustten|tepeden cek|indir', 'astcekis'],
  ['asagi|asagiya cek', 'astcekis'], ['pulldown|pull. down.', 'astcekis'], ['asagi|asagiya it|bas|bastir', 'astitis'], ['pushdown|push. down.', 'astitis triceps'],
  ['yerden|yerdeki kaldir|al', 'yerden'], ['deadlift', 'yerden'], ['comel|squat|skuat|cok.|cokme|cokup', 'comelme bacak'], ['otur kalk|kalkip', 'comelme bacak'],
  ['lunge|adim|hamle', 'adim bacak'], ['ice|disa|govde|bel|saga sola|cevir|don|donus|donme|dondur', 'donme'], ['donus|donme|donerek|dondur|cevir|twist', 'donme'],
  ['mekik|crunch|sit. up.', 'mekik karin'],

  // Kas
  ['ust|yukari gogus|gogs', 'gogus ustgogus'], ['alt gogus|gogs', 'gogus altgogus'], ['gogus|gogs|chest|pektoral|meme', 'gogus'],
  ['arka omuz|omz', 'omuz arkaomuz'], ['omuz|omz arka', 'omuz arkaomuz'], ['yan omuz|omz', 'omuz yanomuz'], ['on. omuz|omz', 'omuz onomuz'], ['rear delt', 'omuz arkaomuz'],
  ['omuz|omz|shoulder|deltoid', 'omuz'], ['trapez|trap.|boyun|ense', 'trapez'], ['kurek kemik', 'sirt'], ['kurek|row.|rowing', 'cekis sirt'],
  ['kanat|lat.|sirt|back.', 'sirt'], ['bel.|belim|belimi', 'bel'],
  ['arka bacak|bacag', 'arkabacak'], ['bacak|bacag|baldir arka', 'arkabacak'], ['hamstring', 'arkabacak'], ['on.|ust bacak|bacag', 'onbacak'], ['quad|kuadriseps', 'onbacak'],
  ['ic. bacak|bacag', 'icbacak'], ['dis. bacak|bacag', 'disbacak'], ['baldir|kalf|calf|calves', 'baldir'], ['kalca|popo|glute|gluteus|kic.', 'kalca'], ['bacak|bacag|leg.', 'bacak'],
  ['arka kol|kollar', 'triceps'], ['kol arka', 'triceps'], ['triceps|trisep|traysep', 'triceps'], ['on. kol|kollar', 'biceps'], ['biceps|bisep|baysep|pazu|pazi|curl', 'biceps'], ['bilek|bileg|forearm', 'bilek'],
  ['alt karin|karn', 'karin altkarin'], ['yan karin|karn', 'karin yankarin'], ['oblik', 'karin yankarin'], ['karin|karn|gobek|gobeg|baklava|abs.', 'karin'], ['kol.|kollar', 'kol'],

  // Alet
  ['smith|simit|ray|rayli', 'smith'], ['agirlik|agirlig|plaka|disk tak|yukle|koy', 'plakali makine'], ['tak|takip agirlik|plaka', 'plakali makine'],
  ['sag|saga|sagina|saginda sol|sola|soluna|solunda agirlik|plaka', 'plakali makine'], ['plaka|plate|disk.|diskli|hammer strength', 'plakali'],
  ['z. bar.', 'zbar bar'], ['ez. bar.', 'zbar bar'], ['zbar', 'zbar bar'], ['ip.|halat|rope', 'halat kablo'], ['v. bar.|tutamac|tutus|aparat', 'vtutamac'], ['ucgen', 'vtutamac'],
  ['kablo|cable|makara|istasyon', 'kablo'], ['dumbbell|dumbell|dumbel|dambil|dambel|dumbil|dambill|halter', 'dumbbell'],
  ['duz|uzun|olimpik|demir bar.', 'bar'], ['bar.|barbell', 'bar'], ['pilates|top.', 'top'], ['vucut|kendi agirlik|agirlig|kilo|kilom', 'vucut'], ['aletsiz|ekipmansiz', 'vucut'],
  ['makina|makine|makne|machine|alet', 'makine'],

  // Tutuş ve genel yön; en zayıf ipuçları
  ['cekic|hammer', 'paralel bilek'], ['avuc birbir|karsilikli|ice', 'paralel'], ['paralel|notr|neutral', 'paralel'], ['ters|alttan tut|tutus|tutarak', 'ters'], ['avuc yukari|bana|kendi|yuzume', 'ters'], ['reverse|ters', 'ters'],
  ['dar.|yakin|close|narrow', 'dar'], ['genis|wide', 'genis'], ['tek', 'tek'], ['sirayla|sirasiyla|alternat', 'tek'],
  ['oturarak|oturup|oturur|oturan|oturulan|oturdugum|oturuyor|oturmali|seated', 'oturarak'], ['ayakta|ayakda|standing', 'ayakta'],
  ['yatarak|yatip|yatar|yatiyor|yattigim|lying', 'sirtustu yuzustu'], ['asil', 'asili'],
  ['buk|kivir', 'bukme'], ['dogrult|duzelt|extension', 'dogrultma'], ['cek|kurek|pull.', 'cekis'], ['it.|ite|iti|itm|itt|press|pres.|bastir', 'itis'],
] as [string, string][])

const FOLD: Record<string, string> = { ğ: 'g', ş: 's', ı: 'i', ö: 'o', ü: 'u', ç: 'c', â: 'a', î: 'i', û: 'u' }
/** Türkçe harfler sadeleşir; "gogus" da "göğüs" gibi okunur. */
const fold = (s: string) => s.toLocaleLowerCase('tr-TR').normalize('NFC').replace(/[ğşıöüçâîû]/g, c => FOLD[c]).replace(/\u0307/g, '')
const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean)

const SUFFIX = /^(y|n|s)?(i|u|a|e|in|un|la|le|li|lu|da|de|dan|den|[iu]nda|[iu]ndan|[iu]na|si|su|lar.*|ler.*|im.*|um.*|siz|suz|ma|me)?$/
const near = (a: string, b: string) => {
  if (a === b) return true
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const x = a.slice(i), y = b.slice(i)
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}
type Stem = { s: string; exact: boolean }
const hit = (t: string, { s, exact }: Stem) => t.startsWith(s) && (!exact || SUFFIX.test(t.slice(s.length)))
const RULES = LEXICON.map(([p, out]) => ({
  parts: p.split(' ').map(x => x.split('|').map(s => ({ s: s.replace('.', ''), exact: s.endsWith('.') || s.length < 3 }))),
  out: out.split(' '),
}))
const STEMS = RULES.flatMap(r => r.parts.flat())
/** Hiçbir köke uymayan sözcükte tek harf hatası düzeltilir: "desdekli" → "destek". */
const fix = (t: string) => t.length < 5 || STEMS.some(s => hit(t, s)) ? t
  : STEMS.find(({ s, exact }) => !exact && s.length >= 5 && t[0] === s[0] && [0, 1, -1].some(d => near(t.slice(0, s.length + d), s)))?.s ?? t
const NOT = /^(degil|olmadan|olmayan|olmasin|kullanmadan|yok|haric)/

export type Query = { tags: Set<Tag>; not: Set<Tag>; ids: Set<string>; rest: string[] }
/** Anlatımı etiketlere çevirir.  */
export function understand(text: string): Query {
  const ws = words(text).map(fix), used = ws.map(() => false)
  const q: Query = { tags: new Set(), not: new Set(), ids: new Set(), rest: [] }
  for (const { parts, out } of RULES) for (let i = 0; i < ws.length; i++) {
    const at: number[] = []
    let j = i
    for (const part of parts) {
      const ok = (k: number) => k < ws.length && !used[k] && part.some(s => hit(ws[k], s))
      const k = ok(j) ? j : at.length && ok(j + 1) ? j + 1 : at.length && ok(j + 2) ? j + 2 : -1
      if (k < 0) break
      at.push(k); j = k + 1
    }
    if (at.length < parts.length) continue
    at.forEach(k => { used[k] = true })
    const negative = NOT.test(ws[j] ?? '') || /s[iu]z$/.test(ws[j - 1]) && out.some(o => ws[j - 1].startsWith(o))
    for (const o of out) if (o[0] === '@') { if (!negative) q.ids.add(o.slice(1)) } else (negative ? q.not : q.tags).add(o as Tag)
  }
  for (const t of q.not) q.tags.delete(t)
  q.rest = ws.filter((w, i) => !used[i] && w.length > 2 && !NOT.test(w))
  return q
}

const GROUP_TAG: Record<string, Tag> = { Göğüs: 'gogus', Sırt: 'sirt', Omuz: 'omuz', Bacak: 'bacak', Kol: 'kol', Karın: 'karin' }
/** Hazır hareketlerde tablo, kullanıcının kendi hareketinde yazdığı ad ve tarif kullanılır. */
export function tagsOf(e: Exercise): Set<Tag> {
  const own = TAGS[e.id]?.split(' ') as Tag[] | undefined
  const tags = new Set<Tag>(own ?? understand(`${e.name} ${e.desc ?? ''}`).tags)
  if (GROUP_TAG[e.group]) tags.add(GROUP_TAG[e.group])
  if (!own && e.barbell) tags.add('bar')
  if (e.load?.sides) tags.add('plakali')
  return tags
}
export const hasTags = (id: string) => id in TAGS

export type Match = { ex: Exercise; score: number; tags: { tag: Tag; hit: boolean }[] }
/** Sorulara verilen cevap: seçilen etiket, "hiçbiri" (null) veya "bilmiyorum" (undefined). */
export type Answer = { q: string; tag: Tag | null | undefined }

export type Question = { id: string; text: string; none?: string; tags: Tag[] }
const QUESTIONS: Question[] = [
  { id: 'bolge', text: 'En çok neren çalışıyor?', tags: ['gogus', 'sirt', 'omuz', 'bacak', 'kol', 'karin'] },
  { id: 'kas', text: 'Tam olarak neresi?', tags: ['onomuz', 'yanomuz', 'arkaomuz', 'biceps', 'triceps', 'onbacak', 'arkabacak', 'kalca', 'icbacak', 'baldir'] },
  { id: 'hareket', text: 'Ne yapıyorsun?', tags: ['itis', 'cekis', 'astcekis', 'ustitis', 'astitis', 'birlestirme', 'geriacis', 'yanakaldirma', 'onekaldirma', 'bukme', 'dogrultma', 'comelme', 'adim', 'yerden', 'kalcaitis', 'silkme', 'mekik', 'bacakkaldirma', 'donme'] },
  { id: 'alet', text: 'Neyle yapıyorsun?', tags: ['makine', 'kablo', 'dumbbell', 'bar', 'vucut'] },
  { id: 'durus', text: 'Nasıl duruyorsun?', tags: ['oturarak', 'ayakta', 'sirtustu', 'yuzustu', 'onegilerek', 'asili'] },
  { id: 'agirlik', text: 'Ağırlığı nasıl ayarlıyorsun?', none: 'Pimle, ağırlık bloğundan', tags: ['plakali'] },
  { id: 'sehpa', text: 'Sehpa nasıl?', none: 'Düz veya sehpa yok', tags: ['egimli', 'tersegimli', 'scott'] },
  { id: 'tutus', text: 'Tutuşun nasıl?', none: 'Normal', tags: ['dar', 'genis', 'ters', 'paralel', 'halat', 'vtutamac'] },
]
const MUSCLE = between('gogus', 'yankarin')
/** Soruda "itiş" ve "kendine çekiş" yalnızca düz itiş ve çekiştir; yukarı ve aşağı olanlar ayrı seçenektir. */
const isOption = (tags: Set<Tag>, t: Tag) => tags.has(t) && !(t === 'itis' && (tags.has('ustitis') || tags.has('astitis'))) && !(t === 'cekis' && tags.has('astcekis'))
const fits = (e: Exercise, tags: Set<Tag>, a: Answer) => {
  if (a.tag === undefined) return true
  const none = !QUESTIONS.find(q => q.id === a.q)!.tags.some(t => tags.has(t))
  // Kullanıcının kendi hareketinde bu bilgi yazmıyorsa elenmez.
  return a.tag ? isOption(tags, a.tag) || (none && !hasTags(e.id)) : none
}
/** Eşitlikte salonda en sık yapılanlar öne geçer. */
const COMMON = new Set(['bench', 'db-bench', 'pushup', 'deadlift', 'row', 'pulldown', 'cable-row', 'pullup', 'ohp', 'lateral', 'squat', 'rdl', 'legpress', 'legcurl', 'legext', 'calf', 'curl', 'hammer', 'pushdown', 'crunch-floor'])

export function findByDescription(exercises: Exercise[], text: string, answers: Answer[] = []): Match[] {
  const q = understand(text), typed = words(text), picked = answers.flatMap(a => a.tag ?? [])
  const known = new Set([...q.tags, ...picked])
  if (!known.size && !q.ids.size && !q.rest.length) return []
  const all = exercises.filter(e => !e.archived).flatMap(ex => {
    const tags = tagsOf(ex)
    if (!answers.every(a => fits(ex, tags, a))) return []
    const own = words(`${ex.name} ${ex.desc ?? ''}`)
    const inOwn = (w: string) => own.some(n => n.startsWith(w) || (n.length > 3 && w.startsWith(n)))
    let score = 3 * picked.length + (q.ids.has(ex.id) ? 5 : 0) + (typed.length && typed.every(inOwn) ? 6 : 0), good = score > 0
    for (const t of q.tags) if (tags.has(t)) { score += weight(t); good = true } else score -= weight(t) / 2
    for (const t of q.not) if (tags.has(t)) score -= 4
    for (const w of q.rest) if (inOwn(w)) { score += 3; good = true }
    if (COMMON.has(ex.id)) score += 0.4
    // Anlatılmayan ayrıntısı az olan hareket öne geçer.
    for (const t of tags) if (!known.has(t)) score -= WHAT.has(t) ? 0.1 : 0.15
    const shown = order.filter(t => tags.has(t) && !(t === 'kol' && (tags.has('biceps') || tags.has('triceps')))
      && !(t === 'bacak' && tags.size > 2) && !(t === 'makine' && !known.has(t) && (tags.has('plakali') || tags.has('smith'))))
    return good ? [{ ex, score, tags: shown.map(tag => ({ tag, hit: known.has(tag) })) }] : []
  }).sort((a, b) => b.score - a.score || a.ex.name.localeCompare(b.ex.name, 'tr'))
  const top = all[0]?.score ?? 0
  return all.filter(m => m.score > 0 && m.score >= top * 0.45)
}

const ENOUGH = 4
/**
 * Birbirine yakın çok sonuç varsa onları en iyi ayıran soru; gerek yoksa null.
 * Hiç sonuç yoksa (anlatım çözülemediyse) bütün listeyi daraltmaya başlar.
 */
export function nextQuestion(exercises: Exercise[], text: string, answers: Answer[] = []): (Question & { options: Tag[] }) | null {
  if (!text.trim()) return null
  const found = findByDescription(exercises, text, answers), top = found[0]?.score ?? 0
  const pool = found.length ? found.filter(m => m.score >= top * 0.7).map(m => m.ex)
    : exercises.filter(e => !e.archived && answers.every(a => fits(e, tagsOf(e), a)))
  if (pool.length <= ENOUGH) return null
  const said = understand(text).tags, sets = pool.map(tagsOf)
  let best: (Question & { options: Tag[] }) | null = null, cost = pool.length * 0.85
  for (const q of QUESTIONS) {
    if (answers.some(a => a.q === q.id) || q.tags.some(t => said.has(t)) || (q.id === 'bolge' && [...said].some(t => MUSCLE.has(t)))) continue
    const counts = q.tags.map(t => sets.filter(s => isOption(s, t)).length)
    const none = sets.filter(s => !q.tags.some(t => s.has(t))).length
    const options = q.tags.filter((_, i) => counts[i] > 0)
    if (options.length > 8 || options.length + (none && q.none ? 1 : 0) < 2) continue
    // Cevaptan sonra kalması beklenen hareket sayısı.
    const all = [...counts, none], c = all.reduce((a, n) => a + n * n, 0) / all.reduce((a, n) => a + n, 0) * (q.id === 'tutus' ? 1.3 : 1)
    if (c < cost) { cost = c; best = { ...q, none: none ? q.none : undefined, options } }
  }
  return best
}

/** Yeni hareket açılırken önerilecek kas grubu. */
export function guessGroup(text: string): string | undefined {
  const { tags } = understand(text)
  const parent: Partial<Record<Tag, string>> = {
    trapez: 'Sırt', bel: 'Sırt', onbacak: 'Bacak', arkabacak: 'Bacak', kalca: 'Bacak', icbacak: 'Bacak', disbacak: 'Bacak', baldir: 'Bacak', biceps: 'Kol', triceps: 'Kol', bilek: 'Kol',
  }
  for (const t of tags) { const g = parent[t] ?? Object.keys(GROUP_TAG).find(k => GROUP_TAG[k] === t); if (g) return g }
}
