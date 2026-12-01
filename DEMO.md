# Demo BinarAksara — sekitar 5 menit

Gunakan build production lokal (`npm run build`, lalu `npm run preview`) atau production yang sudah diverifikasi. Mulai dari `/` dengan materi Fotosintesis.

## 1. Profil satu klik — 30 detik

Klik **Standar → Disleksia → ADHD → Low Vision**. Tunjukkan perubahan warna dan tipografi yang langsung terlihat, satu deskripsi aktif, serta tanda **✓ Dipilih**. Kembali ke Standar agar materi berikutnya mudah dibandingkan.

## 2. Before/after Kompleksitas Waktu — 45 detik

Pilih **Kompleksitas Waktu**. Bandingkan **Teks asli** dan **Tampilan adaptif**, lalu tunjukkan meter **Sebelum/Sesudah per kartu**. Jelaskan bahwa angka adalah heuristik struktur teks untuk perbandingan sajian, bukan diagnosis atau pengukuran kemampuan pengguna.

## 3. Kartu, mode fokus, dan ruler — 60 detik

Pilih **Kartu**, navigasikan dengan **Sebelumnya/Selanjutnya**, lalu aktifkan **Mode fokus** dan kembali. Buka **Sesuaikan tampilan → Garis bantu baca**. Gerakkan pointer di atas bacaan, gunakan **Naikkan/Turunkan pita**, dan pilih tinggi 1–3 baris. Tunjukkan bahwa pita tidak tersedia pada **Teks asli**.

## 4. Text-to-speech — 45 detik

Tekan **Putar**, **Jeda**, **Lanjutkan**, lalu **Berhenti**. Ubah **Kecepatan baca** dan putar kembali. Jelaskan bahwa suara dan boundary berasal dari browser/OS. Highlight per kata hanya mengikuti boundary native. Bila voice tidak memberi boundary, aplikasi menandai kartu/bacaan yang sedang dibacakan dan menjelaskan bahwa posisi kata tidak tersedia; tidak ada estimasi kotak kuning per kata.

**Fallback:** jika voice tidak tersedia/error, tunjukkan pesan status dan lanjutkan membaca tanpa suara. Jangan berpura-pura mendengar audio atau menjanjikan voice offline. Untuk materi sensitif, jangan gunakan voice yang tidak diketahui lokal/online-nya.

## 5. Kuis dan materi tempel — 60 detik

Jawab satu soal, tunjukkan feedback benar/salah dan **Soal berikutnya**. Selesaikan kuis untuk melihat skor, lalu tunjukkan **Ulangi kuis** atau **Acak ulang**. Opsional: tempel teks singkat dan tekan **Terapkan materi** untuk menunjukkan pipeline serta reset sesi. Materi, jawaban, dan skor hanya di memori; hanya preferensi yang disimpan.

## 6. Print — 30 detik

Tekan **Cetak / Simpan PDF**. Tunjukkan bahwa seluruh kartu disiapkan dengan preferensi aktif; Low Vision dicetak pada kertas terang tanpa kontrol aplikasi atau highlight TTS.

**Fallback:** jika dialog print tidak tersedia, tunjukkan pratinjau media print pada browser. Jangan mengaku telah memeriksa PDF fisik bila hanya memakai emulasi.

## 7. Tentang dan privasi — 30 detik

Buka **Tentang**, jelaskan pipeline client-side, batasan heuristik, privasi, dan perilaku voice online browser/OS, lalu kembali ke `/`. Sebutkan bahwa materi tidak dikirim oleh backend aplikasi karena backend memang tidak ada.

## Hal yang tidak boleh diklaim

- Akurasi NLP/kuis, diagnosis, efektivitas belajar, atau hasil uji pengguna tanpa bukti.
- Kepatuhan/sertifikasi WCAG penuh; axe 0 violation hanya hasil automated pada cakupan terdokumentasi.
- Semua browser/perangkat, screen reader, audio TTS, atau PDF fisik sudah diuji.
- Voice selalu offline atau resource timing membuktikan TTS offline.
- Penggunaan resmi, afiliasi, atau dukungan institusi; UMN hanya ilustrasi penerapan.
- Materi/jawaban/skor disimpan; kenyataannya hanya preferensi yang disimpan lokal.
