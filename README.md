# ⚔️ Neura — Database Toram Online

Web Toram Online berbahasa Indonesia: pencarian item + filter stat, database boss,
event Discord, dye bulan ini, login/register, dan halaman admin untuk update data.
Dibangun dengan **Next.js (App Router) + Tailwind CSS + NextAuth + Supabase**.
Tampilan arsip modern: kertas hangat, header/hero/footer tinta gelap, aksen
kuningan + biru baja, tipografi Fraunces (judul) + Inter (UI), minim emoji,
responsif.

## Fitur

- **Beranda** — ringkasan + item Critical Rate tertinggi.
- **Item** (`/item`) — cari nama, kategori, filter stat + nilai minimum, detail lengkap.
  Sumber utama tabel `item_v2` Supabase project **toramrestapi**; bila env Supabase
  kosong, otomatis memakai data lokal `data/items.json` (8.502 item hasil scraping
  HTML Coryn Club).
- **Boss** (`/boss`) — dari tabel `bosdef` Supabase (nama, tipe, elemen, spawn, stat, gambar).
- **Ava** (`/ava`) — galeri avatar dari tabel `avatar` Supabase (cari nama, klik
  gambar untuk besar) + mode **Coba Pakaian 3D**: model karakter Toram
  laki-laki dan perempuan buatan sendiri di **Blender**
  (`tools/blender/buat_model.py` → `public/models/karakter-{perempuan,laki}.glb`,
  bukan aset Toram asli), pilih avatar, pakaian dari tabel `appview`, dan
  additional. Warna model disamakan dengan foto pakaian database: warna
  dominan foto dianalisis di canvas (lewat proxy same-origin
  `/api/ava/image` karena host gambar tanpa header CORS) lalu diterapkan ke
  rambut/torso/rok/lengan/aksen, tekstur torso/rok memakai foto yang sama,
  bentuk mengikuti kategori nama (rok panjang, pelindung bahu, jubah,
  topi/sayap/telinga/mahkota/pita). Representasi saja — gambar layer
  transparan tidak tersedia di database.
- **Event** (`/event`) — 13 event channel Discord via API Neura
  (`neurapi.neurawiki.my.id`), embed terbaru + terlama.
- **Dye** (`/dye`) — dye senjata bulan berjalan, scraping HTML
  [tanaka0.work](https://tanaka0.work/AIO/en/DyePredictor/ColorWeapon) (atribusi sumber).
- **Login/Register** (`/login`, `/register`) — NextAuth. User tersimpan di tabel
  `web_users` Supabase (password bcrypt). **User pertama yang register otomatis admin.**
  Fallback: admin dari env `ADMIN_USERNAME`/`ADMIN_PASSWORD`, dan GitHub OAuth opsional.
- **Build** (`/build`) — simpan konfigurasi Kalkulator Stat sebagai build bernama
  (equipment + senjata + stat + crysta), link publik bisa dibagikan/salin,
  bisa di-like dan dikomentari, dibuka lagi di kalkulator.
- **Forum** (`/forum`) — topik + balasan rich text; tamu hanya membaca, user login
  bisa membuat topik/membalas, admin (atau penulis) bisa menghapus.
- **Blog** (`/blog`) — artikel rich text + sampul opsional untuk user login, bisa
  di-like (toggle, unik per user) dan dikomentari; edit/hapus milik sendiri,
  admin bisa menghapus. Editor tulis/edit artikel, topik/balasan forum,
  deskripsi build, dan komentar memakai editor rich text Quill (WYSIWYG:
  toolbar tebal/miring/judul/daftar/kutipan/blok kode/tautan, tema terang
  arsip wiki; dimuat malas saat editor dibuka). Isi disimpan sebagai HTML
  yang disanitasi daftar putih; konten Markdown lama tetap tampil dan bisa
  diedit.
- **Profil** (`/profil`) — ganti nama + foto profil (unggah gambar terkompresi
  atau URL); avatar tampil di nav, forum, dan blog, fallback inisial nama.
- **Admin** (`/admin`, khusus role admin) — tambah/edit/hapus item, boss, event custom,
  dye custom. Item/boss menulis ke Supabase bila service key terisi, selain itu ke
  `data/overrides.json` lokal.

## Menjalankan lokal

```bash
yarn install
cp .env.example .env   # lalu isi nilainya
yarn dev               # http://localhost:3000
yarn build && yarn start
```

### Set password admin

Pilih salah satu (atau keduanya):

1. **Lewat register** (disarankan): jalankan `supabase/schema.sql` di SQL Editor
   dashboard Supabase project toramrestapi, isi env Supabase, buka `/register`,
   daftar — user pertama otomatis `admin`. Mengubah role user lain:
   `update public.web_users set role='admin' where email='...';`
2. **Lewat env**: isi `ADMIN_USERNAME` dan `ADMIN_PASSWORD` di `.env`, login di
   `/login` memakai username itu (bukan email).

### Supabase

1. Dashboard Supabase project **toramrestapi** → SQL Editor → jalankan isi
   [`supabase/schema.sql`](supabase/schema.sql) (membuat tabel `web_users`), lalu
   [`supabase/forum.sql`](supabase/forum.sql) (kolom `avatar_url`, tabel
   `forum_topics`, `forum_replies`, `blog_posts`, `blog_likes`, `blog_comments`,
   `web_builds`, `build_likes`, `build_comments`).
2. Project Settings → API: salin **Project URL**, **anon key**, **service role key**
   ke env di bawah. Service role key rahasia, hanya dipakai server.

## Deploy ke Vercel

Repo ini siap deploy: import repo GitHub `dimasyoga42/neura-web` di
[vercel.com/new](https://vercel.com/new) (framework terdeteksi Next.js otomatis),
lalu isi **Environment Variables** berikut sebelum/sesudah deploy pertama:

Catatan: data custom event/dye dan override lokal tersimpan di file
`data/overrides.json`; filesystem Vercel bersifat read-only/ephemeral, jadi di
produksi andalkan Supabase untuk item/boss/user. Event/dye custom sebaiknya
ditambah lewat commit file atau dikembangkan ke tabel Supabase berikutnya.

## Struktur

```
app/            halaman (beranda, item, boss, event, dye, login, register, admin) + API routes
components/     Nav, Providers (SessionProvider)
lib/            auth (NextAuth), supabase, items (pencarian+filter stat), events, dye, store
data/           items.json (fallback lokal 8.502 item), overrides.json
supabase/       schema.sql (tabel web_users)
middleware.js   proteksi /admin
```

Deploy produksi: https://neura-web-sigma.vercel.app (push ke `main` memicu redeploy otomatis).
