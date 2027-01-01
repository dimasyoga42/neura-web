import { ambilBeritaToram } from "../../../../../lib/berita-toram";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik, errorTidakTersedia,
} from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/news — berita terbaru dari situs resmi Toram Online
// (ASOBIMO): judul, tanggal, kategori, dan tautan artikel resmi.
// Isi artikel tidak disalin. Parameter: limit (1–10, bawaan 8).
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);

  const limitMentah = req.nextUrl.searchParams.get("limit");
  const limit = limitMentah === null ? 8 : Number(limitMentah);
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
    return errorPublik(400, "Parameter limit harus bilangan bulat 1–10.", "parameter_tidak_valid");
  }

  const berita = await ambilBeritaToram();
  if (!berita.length) return errorTidakTersedia();

  return jsonPublik(
    berita.slice(0, limit).map((b) => ({
      title: b.judul,
      date: b.tanggal_iso,
      date_label: b.tanggal,
      category: b.kategori,
      url: b.url,
    })),
    {
      meta: {
        total: Math.min(limit, berita.length),
        source: "Toram Online resmi (ASOBIMO)",
        source_url: "https://en.toram.jp/information/",
      },
      cache: 3600,
      swr: 7200,
    }
  );
}
