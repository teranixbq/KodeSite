# KodeSite — halaman asli berasa 3D pixel buku

Versi ini mempertahankan website original persis seperti dev.kodeteks.com:
layout dua kolom, sidebar profil di kiri, konten di kanan, teks, urutan,
dan semua halaman tidak diubah.

Yang ditambahkan hanya kedalaman 3D pixel bertema buku:

- halaman asli tampil seperti buku terbuka (sampul hijau di belakang,
  halaman dengan ketebalan dan bayangan pixel bertingkat, punggung buku
  di garis tengah antara sidebar dan konten);
- kemiringan 3D halus mengikuti gerakan pointer (parallax lembut);
- foto, judul, menu, entri, dan cover proyek terangkat saat hover;
- mode gelap tetap bekerja (meja gelap dengan cahaya lampu);
- ikon kubus 3D di sebelah toggle mode gelap (kanan atas) untuk kembali ke tampilan datar asli;
- `prefers-reduced-motion` mematikan gerakan; versi cetak tetap bersih.

## Berkas yang berubah

- `assets/book3d.css` (baru)
- `assets/book3d.js` (baru)
- `layouts/_default/baseof.html` (+6 baris include CSS/JS)
- `layouts/partials/section-icon.html` (baru: ikon judul halaman, jalur sama dengan ikon nav asli)
- Judul halaman diberi ikon di awal dalam chip (Projects, Certificates, Blog, Paper, detail proyek, 404) dan header popup proyek diberi ikon folder: `layouts/projects/list.html`, `layouts/projects/single.html`, `layouts/certificates/list.html`, `layouts/blog/list.html`, `layouts/paper/list.html`, `layouts/404.html`
- Poles tampilan (tanpa mengubah konsep/perilaku): cover dibungkus frame dengan zoom halus saat hover (`layouts/partials/project-image.html`, `layouts/blog/list.html`), tech stack tampil sebagai chip dan tautan GitHub sebagai tombol (`layouts/projects/single.html`), tag sumber blog, popup dengan backdrop blur, tabel/list prose berpenanda pixel, transisi antarhalaman halus, animasi masuk konten, scrollbar tipis, dan status hover/fokus yang lebih rapi — semuanya di `assets/book3d.css`

Konten, data, config, gambar, dan workflow GitHub Pages tidak diubah.
Konsep dan perilaku asli dipertahankan: popup proyek (backdrop tidak menutup,
Esc/tombol Close menutup, fokus kembali), Certificates grup per issuer,
gelombang shoreline terang↔gelap, pencarian + pagination Blog, tabel Paper.

## Menjalankan

```bash
hugo server --noBuildLock
```

Push ke branch `main` memakai workflow GitHub Pages yang sudah ada.
