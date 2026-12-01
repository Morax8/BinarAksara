# Pengujian BinarAksara

Dokumen ini membedakan automated test, verifikasi browser DOM, dan pemeriksaan manual pengguna. Bagian yang belum dilakukan tetap ditulis **belum diuji**.

## Audit final — 29 November 2026

Lingkungan: Windows, Chrome **158.0.8127.38**, Playwright **1.65.1** sementara melalui npx, axe-core **4.14.1**, dan static export `out/` melalui HTTP. Tidak ada dependency aplikasi yang ditambahkan.

### Quality gate

| Perintah | Hasil aktual |
| --- | --- |
| `npm run test:run` | 19 file passed, 1 skipped; **83 passed, 1 todo** |
| `npm run typecheck` | `next typegen` berhasil membuat route types; `tsc --noEmit` tanpa error |
| `npm run lint` | Tanpa error |
| `npm run build` | Sukses; `/`, `/tentang`, dan `/_not-found` diprarender statis |
| `npm audit` | `found 0 vulnerabilities` |

`out/index.html`, `out/tentang.html`, `out/404.html`, payload Next, CSS dengan `@media print`, dan tiga font lokal tersedia. Ukuran output sekitar **1,2 MB**; media font sekitar **300 KB** pada disk (Atkinson regular/bold masing-masing sekitar 56 KB, Lexend sekitar 172 KB). Tidak ditemukan aset besar yang perlu dioptimasi untuk tahap ini.

### Automated/component test

Suite Vitest/jsdom mencakup NLP, generator kuis dan invariant opsi, sanitasi storage, lifecycle TTS dengan mock, reader, ruler, fokus, print DOM, dan halaman Tentang. Regression test ditambahkan untuk:

- judul sampel diteruskan ke modul;
- rate TTS pada mode teks utuh;
- fokus setelah keluar mode fokus;
- pemetaan boundary pada whitespace asli;
- fokus hasil dan pengulangan kuis.

Assertion regresi utama gagal pada source sebelum perbaikan dan lulus setelah perbaikan. Mock TTS memverifikasi pemanggilan API/timer, **bukan suara atau kualitas audio**.

### Browser DOM pada static build

| Lingkup | Hasil | Batas |
| --- | --- | --- |
| First load | Fotosintesis tampil dengan judul yang benar; error hydration React #418 diperbaiki dan tidak muncul kembali | Server preview masih mencatat 404 prefetch RSC `/tentang` |
| Empat profil | Reader berubah; satu deskripsi aktif; `✓ Dipilih`; arrow native bekerja | Tidak diuji dengan screen reader |
| Reader | Teks asli/adaptif, mode kartu, batas navigasi, heading focus, masuk/keluar mode fokus berfungsi | Pemeriksaan visual menyeluruh belum dilakukan pengguna |
| Ruler | Pointer mengubah posisi; tombol naik/turun satu line-height; tinggi 1–3; `pointer-events:none`; nonaktif pada teks asli | Touch fisik belum diuji |
| Materi | Teks pendek, kosong, singkatan/angka, dan sekitar 90 kalimat diproses; ganti materi mereset reader/kuis/TTS | Materi sangat besar di luar skenario wajar belum diuji |
| TTS | Mock pada static page memverifikasi play/pause/resume/stop, rate 1,5×, cancel saat ganti mode/kartu/unmount | **Tidak ada klaim mendengar audio**; voice/browser nyata belum diuji |
| Kuis | Pilih, feedback, next, skor, retry, reset, fokus, empty state; invariant generator di unit test | Acak ulang deterministik diuji unit/DOM; kualitas pedagogis belum diuji pengguna |
| Print | Semua 3 kartu Fotosintesis ada; app disembunyikan; Low Vision menjadi putih/#111; tidak ada kontrol/highlight | Hanya emulasi `media=print`, bukan PDF fisik/pagination aktual |
| Font/storage | Atkinson dan profil/rate bertahan setelah reload; JSON rusak, tipe/rentang salah jatuh ke fallback | Storage diblokir diuji unit |
| Privasi/jaringan | Hanya `binaraksara:preferences:v1`; materi/jawaban/skor tidak disimpan; 0 resource aplikasi eksternal | Tidak menyimpulkan voice TTS offline dari resource timing |
| Navigasi | Klik Tentang dan kembali berfungsi; direct static HTML tersedia | Production Vercel belum diverifikasi setelah perubahan |

### Aksesibilitas, keyboard, dan responsive

- **axe-core 4.14.1**, ruleset `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`: **0 violation** untuk Standar, Disleksia, ADHD, Low Vision pada `/`, serta `/tentang`. Tidak ada node violation yang dilaporkan. Hasil otomatis ini bukan sertifikasi atau bukti kepatuhan WCAG penuh.
- Skip link menjadi fokus pertama dan menuju `#konten-utama`; tab input mendukung panah; radiogroup native, reader, ruler, TTS, kuis, disclosure, slider/select, dan print dapat dicapai melalui kontrol native. Tidak ditemukan keyboard trap pada alur automation.
- Tombol/link/select memiliki tinggi minimum 44 px. Radio visual 20×20 px berada dalam label yang dapat diklik dengan tinggi minimum 44 px. Label teks nonkontrol tidak dihitung sebagai target terpisah.
- Viewport **320 px dan 390 px** tidak menunjukkan horizontal page overflow. Emulasi zoom CSS **200%** pada desktop juga tidak menambah overflow setelah pengaturan dibuka.
- `prefers-reduced-motion: reduce`: tidak ada animasi aktif pada halaman yang diperiksa; CSS memuat aturan reduced motion.
- Heading, landmark, fieldset/legend, label, status, tanda aktif nonwarna, dan fokus diperiksa melalui DOM/ARIA/computed style.

### Issue yang diperbaiki

| ID | Severity | Reproduksi singkat | Perbaikan |
| --- | --- | --- | --- |
| R-01 | High | Judul semua sampel menjadi “Materi Belajar” | Teruskan judul source melalui `useModule` |
| R-02 | High | Slider rate pada teks utuh kembali ke 1× dan tidak tersimpan | Teruskan `rate`/`onRateChange` melalui `BeforeAfterToggle` |
| R-03 | High | Keluar mode fokus membuat fokus jatuh ke body | Fokuskan tombol pemicu setelah render |
| R-04 | High | Boundary TTS dapat melompat setelah newline/spasi | Cari posisi token pada teks sumber |
| R-05 | High | Fokus hilang saat kuis selesai/diulang | Fokuskan status hasil dan heading soal |
| R-06 | High | React #418 akibat status voice server/client berbeda | State awal TTS konsisten; voice diperbarui setelah mount |

### Backlog dan hal yang sengaja tidak diubah

| Item | Status/alasan |
| --- | --- |
| FOUC tema gelap saat reload | Backlog; perbaikan prepaint berisiko hydration dan bukan blocker fungsi yang tersisa |
| 404 prefetch RSC pada static server generik | Navigasi HTML bekerja; tidak mengubah Next config. Perlu verifikasi pada Vercel aktual |
| Bionic reading dan syllabification | Belum diimplementasikan; tidak ditambahkan pada release audit |
| Materi sangat besar/optimasi mikro | Di luar skenario demo wajar; tidak ada kebutuhan optimasi yang terbukti |
| Aset SVG bawaan kecil | Tidak berdampak material pada ukuran/demo; tidak dihapus |
| Kualitas soal untuk materi arbitrer | Heuristik keyword; perlu tinjauan pengguna, bukan klaim pemahaman semantik |

## Verifikasi independen orchestrator — 29 November 2026

Perubahan final diperiksa ulang dari working tree agent. Gate berjalan hijau: **83 passed,
1 todo**, `next typegen && tsc --noEmit`, ESLint, static build, dan `npm audit --omit=dev`
dengan 0 vulnerability. Tidak ada perubahan dependency, lockfile, next.config, atau Vitest
config; `git diff --check` bersih.

Browser static lokal mengonfirmasi judul sampel benar, slider rate Teks utuh mengubah nilai
dan localStorage menjadi 1,5×, fokus kembali ke tombol Mode fokus, hasil kuis menerima fokus,
Ulangi kuis memfokuskan heading soal, dan hanya key preferensi yang tersimpan. Tidak ada
hydration error overlay. Output `index.html`, `tentang.html`, dan `404.html` tersedia.

Hasil axe pada tabel di atas merupakan hasil automation agent dengan cakupan yang disebutkan;
orchestrator tidak mengulang axe pada pass ini dan tidak mengubahnya menjadi klaim WCAG penuh.

## Verifikasi production Vercel — 29 November 2026

Deployment production `dpl_3nnC6YEMZKWBScbzR3EaLCS14DCc` berstatus **READY** dan menjalankan
commit `56add4238ed1660cdf4242c683079346268dd539`, sama dengan `origin/main`.

- `/` dan `/tentang` merespons 200; URL tidak dikenal merespons 404.
- First load memuat Fotosintesis tanpa hydration error overlay; Low Vision 26.1px/#090D16 dan
  rate 1,5× berfungsi serta bertahan setelah navigasi.
- Direct `/tentang`, kembali ke `/`, metadata, dan 10 seksi berfungsi.
- Prefetch `/tentang` dan kedua payload RSC terkait merespons **200**; 404 prefetch yang hanya
  terjadi pada static server generik tidak muncul di production.
- Print Low Vision tetap putih/#111 dengan 3 kartu; app screen disembunyikan.
- Tidak ada request resource aplikasi eksternal atau error overlay pada alur yang diperiksa.
- Audio TTS, PDF fisik, screen reader, dan perangkat fisik tetap belum diverifikasi.

## Verifikasi manual pengguna — belum diuji

- [ ] Dengarkan TTS dengan voice `id-ID`, jeda/lanjut, rate, dan kualitas highlight pada Chrome/Edge laptop demo.
- [ ] Buka dialog Cetak/Simpan PDF dan periksa pagination serta semua profil.
- [ ] Navigasi lengkap dengan screen reader; Firefox dan Safari.
- [ ] Perangkat fisik Android/iOS, touch ruler, zoom browser aktual, dan tampilan visual seluruh profil.
- [x] Setelah commit/push: production `https://binar-aksara.vercel.app`, direct `/tentang`, kembali ke `/`, prefetch, font lokal, storage, dan alur inti telah diverifikasi pada commit `56add42`.
- [ ] Uji pengguna dan evaluasi dampak belum dilakukan; jangan membuat klaim efektivitas/diagnosis.

## Matriks browser/perangkat

| Lingkungan | Status |
| --- | --- |
| Chrome 158 di Windows, static build + automation DOM | Sudah diuji sesuai cakupan di atas |
| Edge desktop | Belum diuji; penting untuk TTS voice nyata |
| Firefox | Belum diuji |
| Safari | Belum diuji |
| Viewport 320/390/640 dan zoom 200% melalui Chrome | Sudah diuji secara emulasi |
| Perangkat fisik Android/iOS | Belum diuji |
| Screen reader | Belum diuji |
| Production Vercel commit `56add42` | Sudah diuji pada 29 November 2026 sesuai seksi production |
