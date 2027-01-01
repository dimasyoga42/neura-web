import { execFile } from "node:child_process";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik,
  errorTidakTersedia, teksParam,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// Pencarian musik: batas ketat 10/menit/IP + cache hasil 5 menit.
const BATAS_MUSIK = 10;
const cacheCari = new Map(); // q -> { waktu, hasil }
const CACHE_MS = 5 * 60 * 1000;

function cariYtDlp(q, limit) {
  return new Promise((resolve, reject) => {
    execFile(
      "yt-dlp",
      ["--dump-json", "--flat-playlist", "--no-warnings", `ytsearch${limit}:${q}`],
      { timeout: 20000, maxBuffer: 2 * 1024 * 1024 },
      (err, stdout) => {
        if (err) return reject(err);
        const hasil = [];
        for (const baris of String(stdout).split("\n")) {
          if (!baris.trim()) continue;
          try {
            const v = JSON.parse(baris);
            if (!v.id) continue;
            hasil.push({
              video_id: v.id,
              title: v.title || null,
              author_name: v.channel || v.uploader || null,
              duration_seconds: Number.isFinite(v.duration) ? Math.round(v.duration) : null,
              thumbnail_url: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
              url: `https://www.youtube.com/watch?v=${v.id}`,
            });
          } catch { /* baris bukan JSON: abaikan */ }
        }
        resolve(hasil);
      }
    );
  });
}

// GET /api/public/v1/music/search?q=&limit=
// Metadata hasil pencarian saja (judul, durasi, thumbnail, tautan sumber)
// untuk fitur .play basescript. TIDAK mengunduh/meng-hosting/mem-proxy
// audio/video dan bukan downloader. Mesin pencarian sama dengan
// basescript (yt-dlp ytsearch, tanpa API key); bila biner yt-dlp tidak
// tersedia di server (mis. Vercel), endpoint menjawab 503 dengan jelas
// dan klien bisa memakai /music/metadata untuk video tertentu.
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
    const hasil = await cariYtDlp(q.nilai, limit);
    cacheCari.set(kunci, { waktu: Date.now(), hasil });
    if (cacheCari.size > 200) cacheCari.delete(cacheCari.keys().next().value);
    return jsonPublik(hasil, { meta: { total: hasil.length, cached: false }, cache: 300, swr: 600 });
  } catch (e) {
    if (e?.code === "ENOENT") {
      return errorTidakTersedia();
    }
    return errorTidakTersedia();
  }
}
