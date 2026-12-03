# HOWS LIFE? 📸
Photobooth online untuk 2–10 orang: semua foto dari tempat masing-masing digabung jadi satu strip, lalu diedit (teks & stiker) sendiri oleh admin atau ramai-ramai.

## Jalankan
```
npm start        # http://localhost:3000  (PORT bisa diubah)
```
Tanpa dependency. Kamera butuh HTTPS (atau localhost).

## Alur
1. **Pesan tiket** (admin): data → pembayaran (coming soon) → syarat & ketentuan → link undangan.
2. **Waiting room**: peserta join lewat link, isi lokasi + negara. Admin mulai saat semua masuk.
3. **Pilih desain strip** lewat carousel swipe (9 desain: strip, grid, polaroid; bentuk foto blob/hati/arch/bulat). Suara terbanyak menang.
4. **Roda putar** menentukan urutan foto.
5. **Foto bergiliran**: "Waiting for A to finish…"; foto yang selesai langsung muncul di strip semua orang. Admin bisa melewati giliran.
6. **Sesi edit** (teks, stiker; ramai-ramai atau admin saja) → **hasil akhir** + unduh PNG.

Logika room ada di `lib/engine.js` (dipakai server dan demo). Demo statis: `node demo/build.js`.

## Catatan prototype
State room disimpan di memori server dan disinkronkan lewat polling 1,5 detik. Untuk produksi: WebSocket, database + storage foto, pembayaran tiket nyata.
