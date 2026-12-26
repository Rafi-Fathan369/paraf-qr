# Paraf QR V4

**Ekstrak ZIP lalu buka MULAI.html di browser.** Panduan ini bisa membuat SQL lengkap dari UID admin. Buka **BUAT_QR_OFFLINE.html** untuk langsung membuat dan mengunduh QR teks tanpa koneksi. File ini mandiri, termasuk font dan logo LPKA.

## Pilih mode

| Mode | Cara membuka | Hasil pindai | Riwayat |
| --- | --- | --- | --- |
| Online | Masuk di beranda setelah Supabase terhubung | Tautan ke catatan publik dengan ID acak | Tersimpan di Supabase per admin dan bisa dibatalkan |
| Teks | Pilih **Buat QR teks** atau buka versi offline | Nama, dokumen, tanggal, jam dan zona waktu sebagai teks | Sementara selama halaman terbuka |
| Demo | Pilih **Coba mode demo** saat belum dikonfigurasi atau tambahkan `?mode=demo` ke beranda | Contoh berlabel simulasi yang datanya ikut di tautan | Sementara selama halaman terbuka |

Halaman **Periksa QR** bisa dibuka tanpa akun untuk memeriksa tautan atau ID lengkap. Enam template gambar tersedia di semua mode, yaitu Paraf, Polos, Klasik, Surat, Stempel dan LPKA.

## 1. Siapkan Supabase satu kali

1. Buka [Supabase Dashboard](https://supabase.com/dashboard) dan buat **New project** khusus Paraf. Tunggu sampai aktif. Simpan kata sandi database di tempat pribadi.
2. Buka **Authentication › Users › Add user › Create new user**. Masukkan email dan kata sandi admin aplikasi. Pilih **Auto Confirm User** jika tersedia atau konfirmasi email. Salin **User UID** dari baris pengguna yang baru dibuat. Akun ini digunakan untuk login di Paraf.
3. Biarkan login email aktif. Sebaiknya matikan **Allow new users to sign up** pada pengaturan Authentication bila proyek ini hanya dipakai oleh admin. Akun yang UID-nya belum didaftarkan tidak punya hak pengelolaan.
4. Pastikan Data API aktif untuk skema `public`. Jangan tambahkan skema `paraf_private` ke Exposed schemas.
5. Di **MULAI.html** tempel UID dan tekan **Salin SQL lengkap**. Buka **SQL Editor › New query**, tempel hasilnya dan klik **Run**. Periksa hasil `jumlah_admin` minimal 1. Hanya UID yang diperlukan di formulir ini.
6. Sebagai alternatif manual, jalankan isi **supabase/01_setup.sql** di SQL Editor. Di tab baru, tempel **supabase/02_admin.sql** dan ganti teks `GANTI_DENGAN_UID` di antara tanda petik dengan UID admin. Klik **Run**. Biarkan file di repositori berisi placeholder. Anda cukup memilih satu cara pemasangan.
7. Bila perlu jalankan **supabase/03_cek.sql**. Hasilnya seharusnya versi 4, jumlah admin minimal 1, publik_bisa_periksa bernilai true, publik_bisa_baca dan publik_bisa_buat bernilai false.
8. Salin **Project URL** dari Connect dan **Publishable key** dari Settings › API Keys untuk tahap berikutnya.

## 2. Pilih tempat hosting

### Vercel dengan GitHub

1. Buat repositori GitHub. Untuk Vercel, boleh gunakan repositori privat. Pilih **Add file › Upload files** atau unggah dengan Git. Commit **isi** ZIP yang sudah diekstrak dengan susunan folder tetap utuh. Berkas `vercel.json`, `package.json`, `build.mjs` dan folder `docs` harus terlihat di akar proyek. Jika memilih folder saat mengunggah, komputer biasanya lebih mudah digunakan.
2. Buka [Vercel New Project](https://vercel.com/new) dan hubungkan akun GitHub. Pilih **Import** di repositori tadi. Biarkan Root Directory di akar repositori. Preset **Other**, Build Command **node build.mjs**, dan Output Directory **dist** sudah diatur di vercel.json.
3. Di **Environment Variables**, masukkan dua nilai pertama berikut untuk **Production**. Kolom ketiga opsional.

| Nama variabel | Isi |
| --- | --- |
| `SUPABASE_URL` | Project URL standar, misalnya `https://contoh.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key asli dari proyek yang sama, berawalan `sb_publishable_` |
| `PUBLIC_SITE_URL` | Opsional. Alamat final aplikasi, misalnya `https://contoh.vercel.app/`. Kosongkan agar QR otomatis menggunakan alamat halaman pembuatnya. |

4. Klik **Deploy** lalu buka alamat **Production**. Jika variabel baru ditambah setelah build, lakukan **Redeploy**. Untuk preview tanpa variabel, aplikasi menampilkan mode demo dan teks.
5. Di Supabase, Anda dapat mengisi **Authentication › URL Configuration › Site URL** dengan alamat Production bila memakai alur email. Login aplikasi menggunakan email dan kata sandi langsung.
6. Buka halaman verifikasi di tab samaran. Pastikan **Deployment Protection** tidak mewajibkan login Vercel untuk domain Production. Pertahankan proteksi untuk alamat preview bila diinginkan.

**Kedua nilai koneksi dipakai browser dan bisa dilihat pengunjung.** Jangan masukkan `service_role`, kunci `sb_secret_`, kata sandi database, kata sandi admin, atau token akun ke aplikasi atau repositori. Untuk proyek lama, kunci JWT dengan peran `anon` juga didukung. Gunakan publishable key untuk proyek baru.

### Vercel langsung dari komputer

Jika ingin tanpa repositori, gunakan bagian GitHub Pages di MULAI.html untuk mengunduh config.js lalu ganti `docs/config.js`. Setelah Node.js terpasang, dari folder yang berisi vercel.json jalankan perintah berikut dan ikuti petunjuk Vercel. Gunakan folder saat ini untuk root.

```sh
npx vercel --prod
```

### GitHub Pages

1. Gunakan bagian GitHub Pages di MULAI.html untuk membuat **config.js**, lalu ganti **docs/config.js** dengan hasilnya. Alternatifnya, isi dua kolom kosong yang sesuai di file tersebut. GitHub Pages memakai file ini secara langsung.
2. Unggah dan commit semua isi paket ke GitHub. Pada GitHub Free gunakan repositori publik. Buka **Settings › Pages › Deploy from a branch**, pilih **main** dan **/docs**, lalu **Save**.
3. Buka alamat akhir Pages yang tertera setelah publikasi. Semua tautan relatif, sehingga halaman verifikasi mengikuti subfolder repositori. Hindari perubahan nama repositori setelah QR disebarkan.

## 3. Buat dan uji QR

1. Buka alamat situs yang akan dipakai seterusnya. Masuk sebagai admin, tulis nama dan judul dokumen bila perlu, lalu pilih WIB, WITA atau WIT. Waktu online ditentukan database saat penerbitan. Waktu pada mode teks dan demo mengikuti perangkat.
2. Pilih desain dan klik **Buat & unduh PNG**. Untuk meninjau dahulu klik **Buat QR**. Pilihan **Salin gambar** dan **Bagikan** muncul jika didukung browser. Tersedia pula tombol salin tautan untuk mode online dan demo.
3. Di Word, gunakan **Sisipkan › Gambar**. Pada editor PDF gunakan tambah gambar. Jaga proporsi dan bidang putih di keliling QR. Coba ukuran kotak QR sekitar 3–4 cm lalu uji dari dokumen akhir atau cetakan.
4. Pindai dengan Google Lens dan ketuk tautan. Bandingkan nama, dokumen, tanggal dan jam. Pilih **Riwayat** untuk mengunduh ulang tanpa mengubah waktu atau ID. Mengganti template saat unduh ulang hanya mengubah gambar.
5. Untuk uji pembatalan, gunakan QR percobaan di mode online. Di Riwayat pilih tanda silang dan konfirmasi. Saat QR dipindai kembali atau halaman dimuat ulang, statusnya berubah jadi dibatalkan. Pembatalan permanen.

## Privasi dan pengelolaan

- QR online hanya mengandung URL dan ID acak. Siapa pun yang memegang tautan bisa membaca nama, judul, tanggal serta jam. Hindari data sensitif. Berkas Word maupun PDF tidak diunggah.
- Paraf hanya menunjukkan catatan yang dibuat admin. Tidak ada pemeriksaan identitas penanda tangan maupun pengikatan ke isi file. Gambar QR bisa disalin ke dokumen lain. Aplikasi ini tidak menyediakan tanda tangan elektronik tersertifikasi.
- Mode teks dan demo tetap bisa diakses tanpa login. Keduanya tidak dapat menerbitkan atau membatalkan catatan online. Gunakan data fiktif untuk demo. Pakai logo LPKA hanya jika Anda berwenang.
- Admin baru dapat ditambahkan dengan membuat akun dan mengulang 02_admin.sql untuk UID yang baru. Riwayat tiap admin terpisah. Untuk menonaktifkan akses, pemilik proyek bisa menghapus baris UID terkait dari `paraf_private.admins` melalui Dashboard. Catatan lama tetap ada. Batalkan QR yang perlu dinonaktifkan sebelum mencabut akses.
- Beri akses tulis repositori dan proyek hanya kepada pengelola tepercaya. Keluar setelah memakai perangkat bersama. Simpan cadangan database dan pertahankan domain. QR lama V3 tetap memakai situs dan database V3. Paket ini tidak memindahkan data lama atau mengubah alamat dalam gambar terdahulu.

## Jika ada kendala

| Gejala | Yang perlu diperiksa |
| --- | --- |
| Hanya muncul mode demo | Pasang kedua variabel di Production, deploy ulang dan buka domain Production. Pada Pages, periksa docs/config.js. |
| Fungsi belum ditemukan | Pastikan Data API aktif, skema public tersedia dan 01_setup.sql berhasil di proyek yang sama. |
| Akun belum menjadi admin | Cocokkan UID dari Authentication › Users dengan 02_admin.sql. Periksa juga konfirmasi email. |
| Tautan meminta login Vercel | Gunakan alamat Production yang dapat diakses publik. Jangan membuat QR final dari alamat preview. |
| QR membuka 404 | Periksa keberadaan verifikasi.html di lokasi terbit dan apakah domain atau nama repositori berubah. |
| Status belum bisa diperiksa | Cek jaringan dan status proyek Supabase. Halaman membedakan kegagalan koneksi dari ID yang tidak ditemukan. |
| PNG sulit dipindai | Gunakan PNG asli, pertahankan tepi putih, perbesar bagian kotak QR atau pilih Polos. |
| Situs mandek saat dibuka dari folder lokal | Untuk pemakaian langsung pilih BUAT_QR_OFFLINE.html. Modul di docs perlu disajikan melalui web server. |

## Susunan berkas

| Lokasi | Fungsi |
| --- | --- |
| MULAI.html | Panduan interaktif, pembuat SQL dan config.js |
| BUAT_QR_OFFLINE.html | Pembuat QR teks mandiri |
| Mentahan/Logo-LPKA.webp | Logo asli yang diberikan pengguna |
| docs/index.html, docs/start.js | Beranda, login dan pilihan mode |
| docs/app.js, docs/record.js | Editor, riwayat, template dan ekspor PNG |
| docs/verifikasi.html, docs/verify.js | Pemeriksaan ID dan hasil pemindaian publik |
| docs/config.js, docs/settings.js, docs/cloud.js | Konfigurasi, validasi dan akses Supabase |
| docs/style.css, docs/verify.css, docs/fonts, docs/vendor | Gaya visual, font, pustaka lokal dan lisensi |
| supabase/ | Pemasangan PostgreSQL, pemberian hak admin dan pemeriksaan izin |
| vercel.json, build.mjs, package.json | Konfigurasi Vercel dan build |

Aplikasi menggunakan HTML, CSS, JavaScript, Supabase Auth, PostgreSQL dan fungsi SQL/PLpgSQL. Pustaka QR dan Supabase JS sudah disertakan dalam docs/vendor. Build memakai Node.js tanpa mengunduh dependensi tambahan. Untuk memeriksa build di komputer, jalankan `npm run build`. Hanya isi docs yang diterbitkan Vercel. Versi offline adalah salinan mandiri yang sudah dikemas.

## Rujukan

- [Supabase API Keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Akses Data API Supabase](https://supabase.com/docs/guides/api/securing-your-api)
- [Pengaturan akun Supabase](https://supabase.com/docs/guides/auth/general-configuration)
- [Impor proyek Vercel](https://vercel.com/docs/getting-started-with-vercel)
- [Environment Variables Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables)
- [Akses publik Vercel](https://vercel.com/docs/deployment-protection)
- [Sumber publikasi GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
