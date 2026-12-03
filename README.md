# HOWS LIFE? 📸
Photobooth online untuk 2–10 orang: semua foto dari tempat masing-masing digabung jadi satu strip, lalu diedit (teks & stiker) sendiri oleh admin atau ramai-ramai.

## Jalankan
```
npm start        # http://localhost:3000  (PORT bisa diubah)
```
Tanpa dependency. Kamera butuh HTTPS (atau localhost).

## Alur
1. Admin "beli tiket": pilih judul, tema, jumlah peserta (2–10), mode edit (ramai-ramai / admin saja).
2. Peserta gabung lewat link/kode room, foto (hitung mundur 3 detik) atau upload, isi lokasi + negara.
3. Admin mulai sesi edit → tambah teks/stiker, geser di kanvas (sinkron live) → unduh PNG.

## Catatan prototype
State room disimpan di memori server dan disinkronkan lewat polling 1,5 detik. Untuk produksi: WebSocket, database + storage foto, pembayaran tiket nyata.
