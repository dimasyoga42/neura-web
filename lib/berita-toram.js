// Berita resmi Toram Online (ASOBIMO) untuk beranda + API publik.
//
// Sumber: https://en.toram.jp/information/ (halaman daftar berita resmi
// versi Inggris). Hanya judul, tanggal, kategori, dan tautan artikel
// resmi yang diambil — isi artikel tidak disalin; pembaca diarahkan ke
// sumber resmi. Scraping sopan di server: satu fetch dengan cache
// 2 jam, User-Agent jelas, timeout 8 detik. Bila sumber gagal atau
// strukturnya berubah, kembalikan cache lama / daftar kosong supaya
// bagian berita tidak tampil dan beranda tetap normal.

const URL_BERITA = "https://en.toram.jp/information/";
const CACHE_MS = 2 * 60 * 60 * 1000;

let cache = { waktu: 0, data: [] };

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

// Kategori dari nama berkas icon resmi (icon_news_<kategori>.png).
const KATEGORI = {
  event: "Event",
  update: "Update",
  important: "Penting",
  maintenance: "Maintenance",
  other: "Lainnya",
};

function dekodeEntitas(teks) {
  return String(teks || "")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function rapikanTanggal(iso) {
  const cocok = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!cocok) return String(iso || "");
  const [, tahun, bulan, hari] = cocok;
  const namaBulan = BULAN[Number(bulan) - 1];
  return namaBulan ? `${Number(hari)} ${namaBulan} ${tahun}` : iso;
}

export function parseBeritaToram(html) {
  const hasil = [];
  const blok = String(html || "").match(/<li class="news_border">[\s\S]*?<\/li>/g) || [];
  for (const item of blok) {
    const href = item.match(/href="(\/information\/detail\/\?information_id=\d+)"/)?.[1];
    const tanggalIso = item.match(/<time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1] || "";
    const judulMentah = item.match(/<p class="news_title[^"]*">([\s\S]*?)<\/p>/)?.[1] || "";
    const judul = dekodeEntitas(judulMentah.replace(/<[^>]+>/g, ""));
    if (!href || !judul) continue;
    const kunciKategori = item.match(/icon_news_([a-z_]+)\.png/)?.[1] || "";
    hasil.push({
      judul,
      tanggal: rapikanTanggal(tanggalIso),
      tanggal_iso: tanggalIso || null,
      kategori: KATEGORI[kunciKategori] || null,
      url: `https://en.toram.jp${href}`,
    });
    if (hasil.length >= 10) break;
  }
  return hasil;
}

export async function ambilBeritaToram() {
  if (cache.data.length && Date.now() - cache.waktu < CACHE_MS) {
    return cache.data;
  }
  try {
    const res = await fetch(URL_BERITA, {
      next: { revalidate: 7200 },
      signal: AbortSignal.timeout(8000),
      headers: {
        accept: "text/html",
        "user-agent":
          "NeuraSigma/1.0 (fan wiki Toram; +https://neura-web-sigma.vercel.app) Mozilla/5.0",
      },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = parseBeritaToram(await res.text());
    if (data.length) cache = { waktu: Date.now(), data };
    return data.length ? data : cache.data;
  } catch (e) {
    console.error("Gagal mengambil berita resmi Toram:", e?.message || e);
    return cache.data;
  }
}
