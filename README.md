# ⚔️ Neura — Database Toram Online

Web Toram Online berbahasa Indonesia: pencarian item + filter stat, database boss,
event Discord, dye bulan ini, login/register, dan halaman admin untuk update data.
Dibangun dengan **Next.js (App Router) + Tailwind CSS + NextAuth + Supabase**.

## Fitur

- **Beranda** — ringkasan + item Critical Rate tertinggi.
- **Item** (`/item`) — cari nama, kategori, filter stat + nilai minimum, detail lengkap.
  Sumber utama tabel `item_v2` Supabase project **toramrestapi**; bila env Supabase
  kosong, otomatis memakai data lokal `data/items.json` (8.502 item hasil scraping
  HTML Coryn Club).
- **Boss** (`/boss`) — dari tabel `bosdef` Supabase (nama, tipe, elemen, spawn, stat, gambar).
- **Event** (`/event`) — 13 event channel Discord via API Neura
  (`neurapi.neurawiki.my.id`), embed terbaru + terlama.
- **Dye** (`/dye`) — dye senjata bulan berjalan, scraping HTML
  [tanaka0.work](https://tanaka0.work/AIO/en/DyePredictor/ColorWeapon) (atribusi sumber).
- **Login/Register** (`/login`, `/register`) — NextAuth. User tersimpan di tabel
  `web_users` Supabase (password bcrypt). **User pertama yang register otomatis admin.**
  Fallback: admin dari env `ADMIN_USERNAME`/`ADMIN_PASSWORD`, dan GitHub OAuth opsional.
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
   [`supabase/schema.sql`](supabase/schema.sql) (membuat tabel `web_users`).
2. Project Settings → API: salin **Project URL**, **anon key**, **service role key**
   ke env di bawah. Service role key rahasia, hanya dipakai server.

## Deploy ke Vercel

Repo ini siap deploy: import repo GitHub `dimasyoga42/neura-web` di
[vercel.com/new](https://vercel.com/new) (framework terdeteksi Next.js otomatis),
lalu isi **Environment Variables** berikut sebelum/sesudah deploy pertama:

| Env | Wajib | Keterangan |
| --- | --- | --- |
| `NEXTAUTH_SECRET` | ✅ | Secret acak, mis. hasil `openssl rand -base64 32` |
| `NEXTAUTH_URL` | ✅ | URL produksi, mis. `https://neura.vercel.app` |
| `ADMIN_USERNAME` | opsional | Username admin fallback env |
| `ADMIN_PASSWORD` | opsional | Password admin fallback env |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ untuk data Supabase | `https://dpzomyklvfwauezwmdja.supabase.co` |
| `SUPABASE_ANON_KEY` | ✅ untuk baca | Anon/public key project toramrestapi |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ untuk admin/register | Service role key (rahasia) |
| `GITHUB_ID` / `GITHUB_SECRET` | opsional | GitHub OAuth; callback `https://<domain>/api/auth/callback/github` |
| `ADMIN_GITHUB_USERS` | opsional | Username GitHub yang boleh masuk, pisah koma |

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
