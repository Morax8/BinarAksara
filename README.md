# BinarAksara

BinarAksara adalah pendamping belajar adaptif berbasis browser untuk menyajikan materi teks dalam tampilan yang dapat disesuaikan. Aplikasi ini berjalan sepenuhnya di sisi klien, tanpa backend, database, login, atau pretrained AI.

## Latar belakang

Pelajar dengan Disleksia, ADHD, dan Low Vision sering menghadapi materi yang sama dalam sajian yang belum sesuai dengan kebutuhan aksesibilitasnya. BinarAksara membantu mengubah materi teks menjadi pengalaman membaca yang lebih dapat disesuaikan tanpa membuat diagnosis atau menggantikan pendampingan profesional.

## Tujuan

BinarAksara bertujuan membantu pelajar mengakses, memahami, dan melatih pemahaman materi melalui profil tampilan satu klik, pembacaan bertahap, text-to-speech, kuis, dan cetak adaptif. Pemrosesan dilakukan di browser untuk mengurangi hambatan penggunaan dan risiko penyimpanan materi pada server aplikasi.

## Cara penggunaan

1. Pilih materi contoh atau tempel teks sendiri, lalu tekan **Terapkan materi**.
2. Pilih profil **Standar**, **Disleksia**, **ADHD**, atau **Low Vision**.
3. Gunakan **Teks utuh** atau **Kartu**, mode fokus, dan garis bantu baca sesuai kebutuhan.
4. Buka **Sesuaikan tampilan** untuk mengatur font, ukuran teks, spasi, dan garis bantu.
5. Gunakan **Putar** untuk mendengarkan materi dengan voice yang tersedia di browser/perangkat.
6. Kerjakan kuis untuk melatih pemahaman dan gunakan **Cetak / Simpan PDF** bila diperlukan.

## Fitur

| Fitur | Status |
| --- | --- |
| Profil Standar, Disleksia, ADHD, dan Low Vision | Tersedia; satu klik mengubah tema dan tipografi |
| Font Sistem, Lexend, dan Atkinson Hyperlegible serta pengaturan tipografi | Tersedia; hanya preferensi yang disimpan lokal |
| Tiga materi contoh dan tempel teks sendiri | Tersedia; materi diproses di memori |
| Teks utuh adaptif, teks asli, kartu, dan mode fokus | Tersedia |
| Reading ruler dengan pointer, tombol naik/turun, dan tinggi 1–3 baris | Tersedia |
| Pipeline kalimat, kartu, token, kata kunci TF, dan estimasi beban heuristik | Tersedia; deterministik, bukan pengukuran medis/klinis |
| Latihan rumpang empat opsi, skor sesi, ulangi, dan acak ulang | Tersedia; kartu tanpa opsi layak dilewati |
| Text-to-speech Web Speech API, highlight kata, dan kecepatan | Tersedia; dukungan bergantung browser/OS |
| Cetak/Simpan PDF seluruh materi adaptif | Tersedia melalui dialog browser |

Pemrosesan teks menggunakan aturan lokal: singkatan akademik dan angka umum dipertahankan, kartu memuat 1–3 kalimat dengan batas sekitar 420 karakter, dan kata kunci diurutkan secara deterministik. Skor “sesudah” adalah rata-rata berbobot per sajian kartu. Ini adalah heuristik struktur teks, bukan diagnosis atau bukti efektivitas belajar.

Font Lexend dan Atkinson Hyperlegible disimpan di repo, dimuat melalui `next/font/local`, dan berlisensi SIL OFL 1.1. Rincian sumber dan lisensi ada di `src/app/fonts/SOURCES.md`. Aplikasi tidak memuat font atau resource aplikasi dari CDN.

## Arsitektur dan privasi

- **UI:** Next.js App Router, React, TypeScript, dan Tailwind CSS v4.
- **Pipeline:** fungsi TypeScript murni di `src/lib/nlp`, dijalankan di browser.
- **State:** materi, posisi kartu, jawaban, dan skor hanya berada di memori React.
- **Persistensi:** hanya key `binaraksara:preferences:v1` di localStorage. Nilai yang rusak atau di luar rentang disanitasi ke fallback aman.
- **Output:** static export ke `out/`; tidak ada API route, server action, atau middleware.

TTS memakai `speechSynthesis` dari browser/sistem operasi. BinarAksara tidak mengoperasikan layanan TTS dan tidak dapat menjamin voice bekerja offline. Jika voice Indonesia tidak tersedia, voice bawaan dapat digunakan dengan peringatan. Voice online dapat mengirim teks melalui browser/OS sesuai implementasinya; resource timing aplikasi tidak dapat membuktikan voice offline. Untuk materi sensitif, gunakan voice lokal bila tersedia atau jangan aktifkan TTS.

Highlight kata menggunakan boundary browser bila tersedia. Jika voice tidak memberikan posisi kata, BinarAksara menampilkan indikator bacaan tanpa highlight per kata agar tidak menyiratkan sinkronisasi yang tidak akurat. Tidak ada autoplay.

## Menjalankan proyek

```bash
npm ci
npm run dev
```

Buka `http://localhost:3000`. Pemeriksaan dan preview static:

```bash
npm run test:run
npm run typecheck
npm run lint
npm run build
npm run preview
```

`typecheck` menjalankan `next typegen` sebelum `tsc --noEmit`, sehingga tidak bergantung pada generated types sisa lokal. Hasil build berada di `out/`. Server preview generik dapat menghasilkan 404 untuk prefetch RSC internal Next meskipun navigasi HTML tetap berhasil; verifikasi production harus memeriksa jalur tersebut pada hosting aktual.

URL production proyek: **https://binar-aksara.vercel.app**. Deployment commit `56add42` telah diverifikasi pada 29 November 2026; rinciannya tersedia di `TESTING.md`. Perubahan setelah commit tersebut perlu diverifikasi kembali.

## Hasil audit terakhir

Audit aksesibilitas **29 November 2026** menggunakan static build lokal, Windows, Chrome 158, Playwright 1.65.1, dan axe-core 4.14.1. Perbaikan hasil QA kemudian diverifikasi kembali pada **1 Desember 2026**:

- 19 test file passed; **95 test passed tanpa test gagal atau todo**.
- Typecheck, ESLint, dan static build berhasil.
- axe ruleset `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`: **0 violation** pada empat profil `/` dan `/tentang`. Ini bukan sertifikasi atau klaim kepatuhan WCAG penuh.
- Alur profil, reader, ruler, materi tempel, reset, kuis, keyboard, print emulation, storage fallback, viewport 320/390 px, zoom 200%, dan reduced motion diperiksa melalui browser DOM.
- Tidak ada request resource aplikasi ke origin eksternal. Materi, jawaban, dan skor tidak disimpan.
- `npm audit`: **0 vulnerabilities** pada saat audit.

Rincian dan batas pengujian tersedia di `TESTING.md`; alur presentasi ada di `DEMO.md`. Audio TTS, dialog/PDF aktual, screen reader, Firefox/Safari, perangkat fisik, dan uji pengguna belum diverifikasi.

## Skenario penerapan

Materi kuliah atau sekolah dapat ditempel, disesuaikan per profil, dan dicetak tanpa menyiapkan salinan teks khusus. Konteks Universitas Multimedia Nusantara pada materi contoh hanyalah **ilustrasi penerapan**, bukan afiliasi, penggunaan resmi, kerja sama, atau hasil uji institusi.
