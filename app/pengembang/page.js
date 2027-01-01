import Link from "next/link";

export const metadata = {
  title: "API Publik — Neura Sigma",
  description: "Dokumentasi API publik read-only Neura Sigma untuk website dan bot komunitas Toram Online.",
};

const ENDPOINTS = [
  ["GET /api/public/v1", "Indeks API: daftar endpoint, batas rate, dan atribusi."],
  ["GET /api/public/v1/items", "Daftar/pencarian item. Parameter: q, category, stat, min, page, limit. Icon kategori lokal disertakan (image_url absolut)."],
  ["GET /api/public/v1/items/{id}", "Detail item berdasarkan id Coryn Club."],
  ["GET /api/public/v1/items/stats", "Pilihan stat & kategori untuk filter item (setara .itemfilter/.statsxtal basescript)."],
  ["GET /api/public/v1/bosses", "Daftar boss. Parameter: q, page, limit."],
  ["GET /api/public/v1/bosses/{id}", "Detail boss, termasuk image_url dan label elemen Bahasa Indonesia."],
  ["GET /api/public/v1/events", "Daftar 13 channel event Toram yang terpantau."],
  ["GET /api/public/v1/events/{id}", "Embed event terbaru dan terlama dari satu channel."],
  ["GET /api/public/v1/dye", "Prakiraan dye bulan berjalan per boss (sumber tanaka0.work)."],
  ["GET /api/public/v1/blog", "Artikel blog terbit. Parameter: page, limit."],
  ["GET /api/public/v1/blog/{id}", "Detail artikel blog terbit."],
  ["GET /api/public/v1/builds", "Build publik komunitas. Parameter: page, limit."],
  ["GET /api/public/v1/builds/{id}", "Detail build publik (konfigurasi equipment/stat/crysta)."],
  ["GET /api/public/v1/skills", "Daftar 36 skill tree Toram + URL icon dan jumlah skill per tree (snapshot Raffy Club)."],
  ["GET /api/public/v1/skills/{tree}", "Daftar skill satu tree (mis. blade, dual-sword). Parameter: page, limit. Tiap skill membawa icon sprite sheet (sheet_url absolut + koordinat x/y sel 40×40), tier, MP cost, tipe, elemen, dan deskripsi."],
  ["GET /api/public/v1/skills/search", "Pencarian skill lintas tree berdasarkan nama/alias/nama tree. Parameter: q (wajib), page, limit."],
  ["GET /api/public/v1/music/search", "Pencarian lagu untuk .play: metadata saja (judul, durasi, thumbnail, tautan). Parameter: q, limit (maks 10). Batas 10 permintaan/menit/IP."],
  ["GET /api/public/v1/music/metadata", "Metadata video YouTube. Parameter: video_id atau url."],
  ["GET /api/public/v1/news", "Berita terbaru dari situs resmi Toram Online (ASOBIMO): judul, tanggal, kategori, dan tautan artikel resmi. Isi artikel tidak disalin. Parameter: limit (1–10, bawaan 8)."],
];

// Contoh respons nyata (item id 1 dari data Neura), dipersingkat.
const CONTOH = `GET /api/public/v1/items/1

{
  "data": {
    "id": 1,
    "name": "Ancient Coin",
    "category": "Material",
    "sell_price": 7,
    "effects": "…",
    "coryn_url": "https://coryn.club/item.php?id=1",
    "image_url": "https://neura-web-sigma.vercel.app/icons/kategori/material.png",
    "category_icon_url": "https://neura-web-sigma.vercel.app/icons/kategori/material.png"
  }
}`;

const CONTOH_DAFTAR = `GET /api/public/v1/items?category=Katana&limit=2

{
  "data": [ { "id": …, "name": "…", "category": "Katana", … } ],
  "meta": { "page": 1, "limit": 2, "total": 293, "total_pages": 147, "source": "supabase" }
}`;

// Contoh nyata dari snapshot skill (Rampage, tree Blade), dipersingkat.
const CONTOH_SKILL = `GET /api/public/v1/skills/search?q=rampage

{
  "data": [
    {
      "id": "skill:blade:rampage",
      "name": "Rampage",
      "tree": "blade",
      "tree_name": "Blade",
      "tier": 3,
      "group": "weapon",
      "icon": {
        "sheet_url": "https://neura-web-sigma.vercel.app/icons/skill/sheet-1.webp",
        "x": 0, "y": 40, "size": 40,
        "sheet_width": 320, "sheet_height": 120
      },
      "description": "Furiously and consecutively attack a target. …",
      "activation_type": "Active",
      "damage_type": "Physical",
      "mp_cost": 500,
      "element": "Neutral",
      "source_url": "https://coryn.club/skill.php?tree=Blade"
    }
  ],
  "meta": { "page": 1, "limit": 24, "total": 1, "total_pages": 1, "q": "rampage", "source": "Raffy Club" }
}

Icon ditampilkan sebagai sprite: elemen 40×40 px dengan
background-image: url(sheet_url) dan background-position: -x px -y px.`;

export default function PengembangPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-10">
      <div className="page-head">
        <p className="label">Pengembang</p>
        <h1 className="page-title mt-1">API Publik Neura Sigma</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-zinc-600">
          API read-only untuk website dan bot komunitas (termasuk basescript). Tanpa API key,
          CORS terbuka untuk GET, dan semua respons berbentuk JSON.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold tracking-tight">Aturan pakai</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-zinc-700">
          <li>Hanya GET (dan OPTIONS untuk CORS). Tidak ada endpoint tulis di API publik.</li>
          <li>Batas 60 permintaan per menit per IP; pencarian/metadata musik lebih ketat, 10 per menit per IP. Melewati batas menjawab 429 dengan header Retry-After.</li>
          <li>Endpoint daftar memakai page (mulai 1) dan limit (bawaan 24, maksimum 100), dengan meta pagination.</li>
          <li>Error berbentuk {"{ \"error\": \"pesan Bahasa Indonesia\", \"code\": \"…\" }"} dengan status 400/404/429/500/503.</li>
          <li>Respons memakai Cache-Control; hormati cache dan jangan polling lebih cepat dari yang perlu.</li>
          <li>API musik hanya metadata dan tautan sumber. API ini tidak mengunduh, meng-hosting, atau mem-proxy audio/video.</li>
          <li>Data pribadi (email, akun, chat global, pesan pribadi) tidak pernah diekspos.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold tracking-tight">Endpoint</h2>
        <dl className="divide-y divide-[#e6e4dc] border-y border-[#e6e4dc]">
          {ENDPOINTS.map(([path, desc]) => (
            <div key={path} className="py-3.5">
              <dt className="font-mono text-[13px] font-semibold text-[#1c1c1a]">{path}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-zinc-600">{desc}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-zinc-600">
          Indeks yang bisa dibaca mesin ada di{" "}
          <Link href="/api/public/v1" className="font-medium underline decoration-[#a97a2f]/60 underline-offset-4 hover:decoration-[#a97a2f]">
            /api/public/v1
          </Link>.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold tracking-tight">Contoh respons</h2>
        <pre className="overflow-x-auto rounded-lg border border-[#e6e4dc] bg-[#f7f6f2] p-4 font-mono text-[13px] leading-relaxed">{CONTOH}</pre>
        <pre className="overflow-x-auto rounded-lg border border-[#e6e4dc] bg-[#f7f6f2] p-4 font-mono text-[13px] leading-relaxed">{CONTOH_DAFTAR}</pre>
        <pre className="overflow-x-auto rounded-lg border border-[#e6e4dc] bg-[#f7f6f2] p-4 font-mono text-[13px] leading-relaxed">{CONTOH_SKILL}</pre>
      </section>

      <section className="space-y-3 border-t border-[#e6e4dc] pt-6 text-sm leading-relaxed text-zinc-600">
        <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#1c1c1a]">Atribusi</h2>
        <p>
          Neura adalah fan wiki tidak resmi dan tidak berafiliasi dengan ASOBIMO, Inc.
          Toram Online © ASOBIMO, Inc. — (C) ASOBIMO,INC. All rights reserved.
          Data &amp; gambar appearance item: Coryn Club. Icon kategori &amp; skill: Raffy Club.
          Data dye: tanaka0.work. Event: API Neura.
          Pemilik hak dapat meminta penghapusan materi melalui kontak admin.
        </p>
      </section>
    </div>
  );
}
