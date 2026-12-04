# Tanda Aman
Aplikasi watermark dokumen yang bekerja sepenuhnya di browser. Mendukung JPG, PNG, WebP, dan PDF hingga 25 MB / 100 halaman. Tanpa backend, analitik, unggahan, localStorage, atau penyimpanan dokumen.

## Menjalankan
Node.js 22+: `npm ci`, lalu `npm run dev`. Build: `npm run build`.

## Privasi & hasil
Semua dependensi dibundel bersama aplikasi; tidak ada permintaan ke CDN. Kebijakan CSP memblokir koneksi keluar (`connect-src 'none'`). GitHub Pages hanya melayani aset aplikasi dan dapat mencatat akses halaman sesuai kebijakan GitHub. Dokumen pengguna tidak dikirim ke GitHub atau server mana pun. Muat ulang/tutup tab untuk melepas data dari memori.

Gambar diekspor sebagai PNG (maksimal sisi 5000 piksel). Setiap halaman PDF dirender menjadi gambar ber-watermark dan disusun menjadi PDF baru, sehingga teks tidak lagi dapat dipilih, tautan/formulir/tanda tangan digital tidak dipertahankan. PDF asli tidak diubah. Pratinjau PDF maksimal sisi 2600 piksel. Watermark bukan jaminan pencegahan penyalahgunaan.

Deploy ke GitHub Pages dari folder `docs/` pada branch `main`. Setelah mengubah kode: `npm run build`, salin isi `dist/` ke `docs/`, lalu commit dan push. Tidak menyertakan dokumen pribadi dalam repositori.

## Warna dan steganografi
Pilihan Warna atau Hitam putih (grayscale) berlaku pada pratinjau, PNG, dan seluruh halaman PDF. Area transparan diratakan dengan latar putih.

Steganografi opsional hanya untuk hasil PNG: pesan UTF-8 maksimal 4096 byte disisipkan dalam bit terendah kanal RGB pada piksel opak setelah watermark dan pengubahan warna. Payload TANDASG1 menyertakan panjang pesan dan CRC-32 untuk mendeteksi kerusakan, bukan memverifikasi pengirim. Perubahan kanal maksimal satu tingkat, termasuk pada gambar grayscale. Ini bukan enkripsi, tanda tangan digital, atau jaminan pesan bertahan setelah edit. Kirim sebagai file PNG asli, bukan gambar yang dikompresi layanan pesan. Pembaca pesan bekerja lokal, tidak mengeksekusi isi pesan, dan mendukung penghapusan hasil pemeriksaan. PDF tidak disisipi pesan tersembunyi.
