import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik,
  errorTidakTersedia, teksParam,
} from "../../../../../../lib/api-publik";
import { cariMusik } from "../../../../../../lib/musik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// Pencarian musik: batas ketat 10/menit/IP + cache hasil 5 menit.
const BATAS_MUSIK = 10;
const cacheCari = new Map(); // q -> { waktu, hasil }
const CACHE_MS = 5 * 60 * 1000;

// GET /api/public/v1/music/search?q=&limit=
// Metadata hasil pencarian saja (judul, kanal, durasi, thumbnail,
// tautan sumber) untuk fitur .play basescript. TIDAK mengunduh,
// meng-hosting, atau mem-proxy audio/video dan bukan downloader.
// Mesin pencarian: youtubei.js (InnerTube, JavaScript murni, tanpa
// API key) — jalan di serverless Vercel, menggantikan yt-dlp yang
// binernya tidak tersedia di sana (dulu menjawab 503 terus).
export async function GET(req) {
  const kena = cekRateLimit(req, BATAS_MUSIK, "musik:");
  if (kena) return errorRateLimit(kena.retryAfter, BATAS_MUSIK);

  const params = req.nextUrl.searchParams;
  const q = teksParam(params, "q", 100);
  if (q.error) return q.error;
  if (q.nilai.length < 2) {
    return errorPublik(400, "Parameter q wajib diisi (minimal 2 karakter).", "parameter_tidak_valid");
  }
  const limitMentah = params.get("limit");
  const limit = limitMentah === null ? 5 : Number(limitMentah);
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
    return errorPublik(400, "Parameter limit harus bilangan bulat 1–10.", "parameter_tidak_valid");
  }

  const kunci = `${q.nilai.toLowerCase()}|${limit}`;
  const tersimpan = cacheCari.get(kunci);
  if (tersimpan && Date.now() - tersimpan.waktu < CACHE_MS) {
    return jsonPublik(tersimpan.hasil, { meta: { total: tersimpan.hasil.length, cached: true }, cache: 300, swr: 600 });
  }
  try {
    const hasil = await cariMusik(q.nilai, limit);
    cacheCari.set(kunci, { waktu: Date.now(), hasil });
    if (cacheCari.size > 200) cacheCari.delete(cacheCari.keys().next().value);
    return jsonPublik(hasil, { meta: { total: hasil.length, cached: false }, cache: 300, swr: 600 });
  } catch (e) {
    console.error("Pencarian musik gagal:", e?.message || e);
    return errorTidakTersedia();
  }
}
