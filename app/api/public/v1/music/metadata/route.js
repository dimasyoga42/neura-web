import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik, errorServer,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// Batas lebih ketat daripada endpoint data biasa.
const BATAS_MUSIK = 10;

// Ambil videoId dari parameter video_id atau URL YouTube.
function ambilVideoId(params) {
  const langsung = (params.get("video_id") || "").trim();
  if (/^[A-Za-z0-9_-]{6,20}$/.test(langsung)) return langsung;
  const url = (params.get("url") || "").trim();
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
  return m ? m[1] : null;
}

// GET /api/public/v1/music/metadata?video_id=... | ?url=...
// Metadata saja (judul, kanal, thumbnail, tautan sumber) lewat oEmbed
// resmi YouTube tanpa API key. API ini TIDAK mengunduh, meng-hosting,
// atau mem-proxy audio/video; pemutaran dari sumbernya urusan klien/bot.
export async function GET(req) {
  const kena = cekRateLimit(req, BATAS_MUSIK, "musik:");
  if (kena) return errorRateLimit(kena.retryAfter, BATAS_MUSIK);

  const videoId = ambilVideoId(req.nextUrl.searchParams);
  if (!videoId) {
    return errorPublik(400, "Parameter video_id atau url YouTube yang valid wajib diisi.", "parameter_tidak_valid");
  }
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(10000) }
    );
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      return errorPublik(404, "Video tidak ditemukan atau tidak bisa disematkan.", "tidak_ditemukan");
    }
    if (!res.ok) return errorServer();
    const d = await res.json();
    return jsonPublik(
      {
        video_id: videoId,
        title: d.title || null,
        author_name: d.author_name || null,
        author_url: d.author_url || null,
        thumbnail_url: d.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        url: watchUrl,
      },
      { cache: 3600, swr: 86400 }
    );
  } catch {
    return errorServer();
  }
}
