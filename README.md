# Antreman Defteri

Salonda set, kilo ve tekrar kaydı için çevrimdışı çalışan PWA. React, TypeScript, Vite, IndexedDB.

## Çalıştırma

```
npm install
npm run dev
npm test
npm run build     # çıktı: dist/
```

## Yayınlama ve iPhone'a kurma

1. `main` dalına gönderilen her değişikliği `.github/workflows/pages.yml` test edip GitHub Pages'te yayınlar: https://emirhanak6.github.io/antreman-defteri/. Repo ayarlarında Pages kaynağı "GitHub Actions" olmalı. Yol değişirse `vite.config.ts` içindeki `BASE` da değişmeli.
2. Adresi iPhone'da Safari ile aç, Paylaş > Ana Ekrana Ekle.
3. Kayıtlar adrese bağlıdır. Adres değişirse önce Ayarlar > Yedek al.
4. `emirhanak6.github.io` altındaki bütün siteler tarayıcıda aynı depolama alanını paylaşır. IndexedDB (`antreman-defteri`) ve önbellek adları diğer sitelerinkiyle çakışmamalı; `caches.keys()` ile gelen her önbelleği silme.

## Yapı

- `src/types.ts` veri modeli
- `src/logic.ts` hesaplar ve yedek doğrulama (saf fonksiyonlar, testli)
- `src/db.ts` IndexedDB. Sunucu senkronu eklenecekse yer burası.
- `src/store.tsx` uygulama durumu
- `src/Workout.tsx` süren antrenman, `src/Views.tsx` diğer ekranlar
- Aylık takvim: `src/Views.tsx` içindeki `Calendar` (Geçmiş sekmesi), günleri `logic.ts`'teki `monthDays` verir
- `src/Load.tsx` hareketin makine ayarı (kademe, kilo listesi, sağ-sol plaka, tek tek, beklemeli setler, not)
- `src/seed.ts` hazır hareketler ve programlar

Beklemeli set (`WorkoutSet.hold`): 1 tekrar + 1 sn, 2 tekrar + 2 sn… diye çıkılan merdiven. `reps` son basamaktır, süre tutulmaz. Tekrar toplayan her hesap `totalReps` kullanmalı; rekor ve 1RM'de normal setlerle karıştırılmaz.

Setler ayrı tabloda değil, antrenman kaydının içinde tutulur; böylece bir antrenman tek işlemde yazılır.
- `src/Media.tsx` hareket çizimleri, kullanıcının fotoğraf ve videoları

## Çalışan kaslar

`src/muscles.ts` her hazır hareketin ana ve yardımcı kaslarını tutar; `seed.ts`'e hareket eklenince `TABLE`'a da satır eklenmeli (testi var). Kullanıcının kendi hareketinde seçimi `Exercise.muscles` içinde saklanır, seçim yoksa ad ve tariften tahmin edilir. `muscleShare` bir programın veya kayıtlı antrenmanın setlerini kaslara dağıtır (ana 1, yardımcı yarım set). Çizim `src/body-shapes.ts`, ekran `src/Body.tsx`.

## Lisans

Hareket çizimleri Everkinetic'ten, üçü Workout Guide'dan (Bryl Lim), CC BY-SA 4.0. Vücut haritası muscle-body-map'ten (Jaseb Meza), MIT. Ayrıntı: `src/media/LICENSE.md`. Uygulamadaki kaynak satırını kaldırma.

## Anlatarak hareket bulma

`src/find.ts` anlatımı telefonda, internetsiz eşleştirir. `seed.ts`'e hareket eklenince `TAGS` tablosuna da satır eklenmeli (testi var). Bulunamayan bir anlatım için `LEXICON`'a sözcük eklemek yeterli. Ekran: `src/Describe.tsx`.
