import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, BATAS_RATE, LIMIT_MAKS,
} from "../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// Indeks API publik Neura Sigma v1 (read-only, tanpa API key).
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  return jsonPublik(
    {
      name: "API Publik Neura Sigma",
      version: "v1",
      description: "Data publik Toram Online berbahasa Indonesia untuk website dan bot komunitas. Read-only, tanpa API key.",
      rate_limit: `${BATAS_RATE} permintaan per menit per IP`,
      pagination: `Parameter page (mulai 1) dan limit (bawaan 24, maksimum ${LIMIT_MAKS}) pada endpoint daftar.`,
      endpoints: [
        { method: "GET", path: "/api/public/v1/items", description: "Daftar/pencarian item. Parameter: q, category, stat, min, page, limit." },
        { method: "GET", path: "/api/public/v1/items/{id}", description: "Detail item berdasarkan id Coryn Club." },
        { method: "GET", path: "/api/public/v1/bosses", description: "Daftar boss. Parameter: q, page, limit." },
        { method: "GET", path: "/api/public/v1/bosses/{id}", description: "Detail boss." },
        { method: "GET", path: "/api/public/v1/events", description: "Daftar channel event Toram yang terpantau." },
        { method: "GET", path: "/api/public/v1/events/{id}", description: "Embed event terbaru dan terlama dari satu channel." },
        { method: "GET", path: "/api/public/v1/dye", description: "Prakiraan dye bulan berjalan per boss." },
        { method: "GET", path: "/api/public/v1/blog", description: "Artikel blog terbit. Parameter: page, limit." },
        { method: "GET", path: "/api/public/v1/blog/{id}", description: "Detail artikel blog terbit." },
        { method: "GET", path: "/api/public/v1/builds", description: "Build publik komunitas. Parameter: page, limit." },
        { method: "GET", path: "/api/public/v1/builds/{id}", description: "Detail build publik." },
        { method: "GET", path: "/api/public/v1/items/stats", description: "Pilihan stat & kategori untuk filter item (setara .itemfilter/.statsxtal)." },
        { method: "GET", path: "/api/public/v1/skills", description: "Daftar 36 skill tree Toram + URL icon dan jumlah skill per tree (snapshot Raffy Club)." },
        { method: "GET", path: "/api/public/v1/skills/{tree}", description: "Daftar skill satu tree (mis. blade). Parameter: page, limit. Icon sprite sheet + koordinat x/y disertakan." },
        { method: "GET", path: "/api/public/v1/skills/search", description: "Pencarian skill lintas tree. Parameter: q (wajib), page, limit." },
        { method: "GET", path: "/api/public/v1/music/search", description: "Pencarian lagu (metadata saja) untuk .play. Parameter: q, limit (maks 10). Batas 10 permintaan/menit/IP." },
        { method: "GET", path: "/api/public/v1/music/metadata", description: "Metadata video YouTube (judul, kanal, thumbnail, tautan). Parameter: video_id atau url." },
        { method: "GET", path: "/api/public/v1/news", description: "Berita terbaru Toram Online resmi (ASOBIMO): judul, tanggal, kategori, tautan artikel. Parameter: limit (1–10, bawaan 8)." },
      ],
      attribution: "Toram Online © ASOBIMO, Inc. Data & gambar appearance item: Coryn Club. Icon kategori & skill: Raffy Club. Dye: tanaka0.work. Event: API Neura. Neura adalah fan wiki tidak resmi.",
      documentation: "/pengembang",
    },
    { cache: 3600, swr: 86400 }
  );
}
