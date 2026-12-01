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

## Disclosure setelah Pilih materi — 1 Desember 2026

Disclosure **Sesuaikan tampilan** dipindahkan dari header pratinjau ke kolom kiri. Urutan DOM dan visual pada desktop/mobile adalah **Pilih materi → Sesuaikan tampilan → panel pengaturan**. Header pratinjau hanya berisi judul. Satu kolom kiri tetap tanpa row-span/row-end-3; satu disclosure dan satu instance panel portal dipertahankan. Spacing internal pengaturan dirapatkan tanpa mengurangi target kontrol 44 px.

Audit aktual pada static export melalui HTTP dengan Chrome 158:

| Skenario | Hasil aktual |
| --- | --- |
| 1920×1080 first load | Input x=416/y=329; tombol x=416/y=791 dengan tinggi 44 px; panel tidak ada dan `aria-expanded=false`; paragraf pertama y=762,67–782,67 terlihat penuh 20 px; overflow 0 |
| 1280×800, Spasi kata terbawah | Fokus di `#setting-wordSpacing`; nilai 0,02 em dan computed word-spacing 0,36 px; reader top=−494,20/bottom=279,83 sehingga **279,83 px terlihat**; overflow 0 |
| Mobile 390 px terbuka | Tombol bottom=819,80; panel top=843,80 (jarak 24 px); urutan setelah Pilih materi benar; satu panel/disclosure; overflow 0 |
| Fokus dan lifecycle | Saat fokus panel/disclosure=0. Keluar dengan state terbuka mengembalikan satu panel connected; keluar dengan state tertutup mempertahankan `aria-expanded=false` dan tidak ada panel; buka kembali menghasilkan satu panel |
| Resize mobile→desktop | Panel tetap satu, connected, dan berpindah ke anchor desktop setelah disclosure |
| Kontrol | Font Lexend aktif, ruler dapat dicentang, reset mengembalikan `system`; tidak ada page error |

Screenshot disimpan di luar repo pada `/tmp/binaraksara-disclosure-1920.png`, `/tmp/binaraksara-disclosure-1280-slider.png`, dan `/tmp/binaraksara-disclosure-mobile.png`. Gate final: **95 passed, 1 todo**; typecheck, lint, static build, dan `git diff --check` bersih. Tidak ada dependency baru.

## Perbaikan ruang kosong dan kerapatan pratinjau — 1 Desember 2026

Audit dilakukan pada static export melalui HTTP dengan Chrome 158. `settingsOpen` awal tetap `false`. Grid tidak lagi memakai `row-end-3`: saat tertutup InputPanel dan pratinjau sama-sama mulai di row pertama; saat terbuka panel berada sebelum InputPanel. Disclosure berada di header pratinjau. Satu state dan satu instance `ManualSettings` dipindahkan melalui portal responsif: pada mobile panel langsung setelah disclosure, pada desktop di kolom kiri. Hanya satu `#pengaturan-tampilan` dan satu disclosure yang ada.

| Skenario | Hasil aktual |
| --- | --- |
| 1920×1080 tertutup | Input x=416/y=329; pratinjau x=917,33/y=329; paragraf pertama y=778,67–798,67, terlihat penuh 20 px; overflow 0 |
| 1280×800 tertutup | Input x=96/y=329; pratinjau x=597,33/y=329; paragraf pertama y=778,67–798,67, terlihat penuh 20 px; overflow 0 |
| 1280×800 terbuka | Reader tidak berpindah; paragraf pertama tetap terlihat penuh; panel tunggal berada sebelum InputPanel |
| 1280×800 sampai Spasi kata | Fokus tetap di `#setting-wordSpacing`; nilai 0,02 em dan computed `word-spacing` 0,36 px; reader top=−36,20/bottom=737,83 sehingga **737,83 px terlihat**; paragraf terlihat penuh |
| Mobile 390 px tertutup/terbuka | Overflow 0; panel terbuka mulai y=461, hanya 12 px setelah disclosure bottom=449; satu panel/disclosure |
| Low Vision | Profil aktif `lowVision`; overflow 0 pada mobile dan desktop; pengaturan tetap dapat digunakan |
| Emulasi zoom CSS 200% | Viewport efektif 640×400, panel terbuka dan overflow 0 |
| Mode fokus | Satu kolom; section x=224/lebar=832; InputPanel/pengaturan/disclosure tidak ada; overflow 0; keluar mengembalikan fokus ke **Mode fokus** |

Font, ruler, dan reset diperiksa pada static page: pilihan Lexend aktif, ruler dapat dicentang, reset mengembalikan `system`. Semua tombol/link/select yang terlihat dalam pemeriksaan memiliki tinggi minimum 44 px. Tidak ada page error. Screenshot hanya disimpan di luar repo pada `/tmp/binaraksara-layout-1920.png`, `/tmp/binaraksara-layout-1280-word.png`, `/tmp/binaraksara-layout-mobile-closed.png`, `/tmp/binaraksara-layout-mobile-open.png`, `/tmp/binaraksara-layout-mobile-lowvision.png`, `/tmp/binaraksara-layout-zoom200.png`, dan `/tmp/binaraksara-layout-focus.png`. Audio TTS, screen reader, perangkat fisik, dan zoom browser aktual tidak diverifikasi pada pass ini.

Gate final: **93 passed, 1 todo**; typecheck, lint, dan static build bersih. Tidak ada dependency baru.

## Perbaikan tiga temuan QA — 29 November 2026

### Diagnosis dan TTS

Reproduksi memakai Vitest/jsdom, fake timers, dan mock `SpeechSynthesisUtterance`, pada rate 1× serta cakupan rate 0,75×/1×/1,5×. Pada jalur **timing fallback**, `onstart` tanpa boundary selama 1200 ms memasuki mode timing dan timer mengubah token. Late `onboundary` memetakan `charIndex` ke token native, tetapi `wordTimerRef` lama tetap aktif sehingga estimasi dapat menimpa posisi native. Akar race adalah pembatalan hanya pada timer penunggu awal, bukan timer highlight yang sudah berjalan. Jalur native murni tidak menjalankan timer estimasi.

Perbaikan menghapus highlight estimasi per kata. Fallback kini hanya menandai kartu/bacaan dengan garis aksen dan status “Voice ini tidak memberi posisi kata”; `activeTokenIndex` tetap `null`. Late native boundary membatalkan seluruh timer dan menjadi satu-satunya sumber posisi kata. Regression test membuktikan token tetap pada boundary setelah waktu dimajukan, tidak ada timer tersisa, dan `speak()` hanya sekali. Test juga mencakup pause/resume, stop/reset, `onEnd`, perubahan ketiga rate, dan pesan fallback.

Audit browser Chrome pada static build dengan API TTS mock menghasilkan fallback **0 `.ba-word-active`**, indikator kartu aktif, lalu late boundary menghasilkan tepat satu highlight “Fotosintesis”. Pause/resume menghasilkan `speak=1`, `pause=1`, `resume=1`; stop menghapus highlight dan indikator kartu. Ini bukti DOM/event/timer, **bukan audio**. Kesesuaian suara nyata dan boundary pada voice Chrome/Edge tetap membutuhkan retest manusia.

### Layout dan branding pada static build

Chrome desktop **1280×800**: header setinggi **113 px**; judul reader berada di x=630, y=567 dan tetap dalam viewport saat halaman di posisi atas dengan panel terbuka. Reader dan pengaturan berada pada kolom kanan/kiri. Saat kontrol panel bawah difokuskan, browser dapat men-scroll halaman; bagian akhir reader masih terlihat sampai y=211 pada pengukuran slider spasi huruf, dan perubahan nilai langsung tercermin pada computed style reader.

Mobile **390 px**: computed order adalah Pratinjau (1), Pengaturan (2), Input (3); horizontal overflow **0 px**. Header mobile setinggi **93 px**, memakai satu monogram SVG dekoratif, satu h1 aplikasi, tagline, dan link Tentang. Low Vision dan emulasi zoom CSS **200%** juga menghasilkan overflow **0 px**; pengaturan Low Vision 1,5× menghasilkan font reader 27 px. Screenshot disimpan di luar repo pada `/tmp/binaraksara-desktop-1280.png`, `/tmp/binaraksara-mobile-390.png`, dan `/tmp/binaraksara-lowvision-desktop.png`.

### Gate perubahan

| Perintah | Hasil aktual |
| --- | --- |
| `npm run test:run` | 19 file passed, 1 skipped; **92 passed, 1 todo** |
| `npm run typecheck` | `next typegen` berhasil; `tsc --noEmit` tanpa error |
| `npm run lint` | Tanpa error |
| `npm run build` | Sukses; `/`, `/tentang`, dan `/_not-found` diprarender statis |

Tidak ada dependency baru. Audio TTS, PDF fisik, screen reader, perangkat fisik, dan zoom browser aktual tetap belum diverifikasi.

## Koreksi layout pengaturan dan mode fokus — 29 November 2026

Audit dilakukan pada static build melalui HTTP dengan Chrome 158 pada 1280×800. Slider **Spasi kata** difokuskan, dipusatkan dengan `scrollIntoView({block:"center"})`, lalu diubah dengan ArrowRight.

| Mode | Reader top / bottom | Bagian reader terlihat | Teks bacaan terlihat | Overflow |
| --- | --- | --- | --- | --- |
| Teks utuh | −100,20 / 689,83 px | **689,83 px** | y=156,67–176,67 px | 0 px |
| Kartu | −169,00 / 394,66 px | **394,66 px** | y=160,67–180,67 px | 0 px |

Fokus tetap pada `#setting-wordSpacing`; computed `word-spacing` reader berubah menjadi 0,36 px pada Teks utuh dan 0,72 px pada Kartu sesuai nilai preferensi masing-masing. Pengaturan kini mendahului InputPanel dalam DOM dan desktop; urutan mobile 390 px adalah Pratinjau → Pengaturan → Input dengan overflow 0 px. Low Vision dan emulasi zoom CSS 200% juga menghasilkan overflow 0 px.

Mode fokus Kartu: container max-w-4xl berada di x=192 dengan lebar 896 px termasuk padding; computed grid hanya **satu kolom 832 px**. Section pratinjau x=224, lebar 832 px, tanpa `md:col-start`/row placement; reader x=224, lebar 630,70 px, top=65 px, bottom=628,66 px pada posisi scroll pengujian. Overflow 0 px. Header aplikasi, InputPanel, pengaturan, kuis, dan kontrol non-fokus tidak ada di DOM. Keluar mode fokus mengembalikan fokus ke tombol **Mode fokus**. Screenshot disimpan di luar repo pada `/tmp/binaraksara-focus-corrected.png`.

## Verifikasi posisi pengaturan setelah Pilih materi — 1 Desember 2026

Setelah placeholder syllabification opsional dihapus, hasil test final adalah **19 file passed;
95 test passed tanpa skipped, todo, atau failure**. Tidak ada kode fitur yang dihapus.

Perubahan terakhir lolos retest independen; gate tetap **95 passed** dan seluruh quality
gate bersih. Pada 1920×1080, InputPanel berakhir di y=767 dan disclosure mulai di y=791; panel
tetap absent saat collapsed. Paragraf pertama reader berada di y=811–956 sehingga terlihat tanpa
scroll.

Pada 1280×800 mode Kartu, saat slider Spasi kata paling bawah dipusatkan, **69,45px bagian akhir
reader masih terlihat** (sekitar dua baris). Ini lebih ketat daripada saat pengaturan berada di atas
input, tetapi masih memberi umpan balik visual dan merupakan trade-off posisi yang dipilih user.
Panel tetap satu instance; buka → mode fokus → keluar menghasilkan panel connected/visible dan
`aria-expanded=true`; tutup/buka ulang berhasil.

Pada mobile 390px, panel berada 24px setelah tombol disclosure, visible, satu instance, dan tanpa
horizontal overflow. Tidak ada perubahan logic TTS/reader pada perubahan posisi ini.

## Retest final portal pengaturan — 1 Desember 2026

Bug target detached setelah mode fokus telah diperbaiki. Gate independen: **95 passed, 1 todo**;
typecheck, lint, static build, dan `git diff --check` bersih.

Browser static lokal membuktikan alur pengaturan terbuka → Kartu → Mode fokus → keluar menghasilkan
`aria-expanded=true` dengan tepat satu panel yang `isConnected` dan visible. Panel dapat ditutup
(`aria-expanded=false`, panel hilang) dan dibuka kembali dengan benar. Resize ke 390px memindahkan
portal ke container mobile, lalu kembali ke 1280px memindahkannya ke container desktop; pada kedua
keadaan tetap satu panel, visible, dan tanpa horizontal overflow.

Tidak ada perubahan lanjutan pada TTS/header. Verifikasi ini adalah bukti DOM/layout, bukan retest
audio manusia.

## Retest independen orchestrator Prompt 8 — 1 Desember 2026

Verdict perbaikan QA: **PASS**. Gate independen menghasilkan **93 passed, 1 todo**; typecheck,
lint, static build, dan `git diff --check` bersih.

- TTS mock browser: fallback tanpa boundary menghasilkan 0 `.ba-word-active` dan status posisi kata
  tidak tersedia; late native boundary menghasilkan satu highlight yang stabil, tanpa utterance
  tambahan. Pause/resume tercatat 1× dan stop membersihkan highlight. Ini bukan verifikasi audio.
- Desktop 1280×800, Kartu, slider Spasi kata di tengah viewport: **463px reader masih terlihat**,
  berbeda dari hasil sebelum koreksi yang 0px. Pada Teks utuh terlihat 718px. Nilai word-spacing
  berubah menjadi 2,16px.
- Mode fokus tidak lagi memiliki `md:col-start-2`/row placement; container `max-w-4xl mx-auto`
  berada di x=184,5 dengan lebar 896px pada viewport 1280px. App header, input, dan pengaturan
  hilang; keluar mode fokus mengembalikan fokus ke tombol Mode fokus.
- Mobile 390px mempertahankan order Pratinjau=1, Pengaturan=2, Input=3 tanpa horizontal overflow.
  Low Vision tetap 26,1px. Header memiliki satu h1 aplikasi dan SVG dekoratif `aria-hidden`.
- Axe tidak diulang pada retest ini; hasil axe sebelumnya tidak diperluas menjadi klaim baru.
  Audio TTS pada perubahan terbaru tetap perlu retest manual oleh tester.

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
