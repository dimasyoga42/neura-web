import { searchItems, STATS } from "../../../../../lib/items";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik, errorServer,
  parsePagination, metaPagination, teksParam, itemPublik,
} from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/items?q=&category=&stat=&min=&page=&limit=
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);

  const params = req.nextUrl.searchParams;
  const hal = parsePagination(params);
  if (hal.error) return hal.error;
  const q = teksParam(params, "q");
  if (q.error) return q.error;
  const category = teksParam(params, "category", 60);
  if (category.error) return category.error;
  const stat = teksParam(params, "stat", 60);
  if (stat.error) return stat.error;
  if (stat.nilai && !STATS.includes(stat.nilai)) {
    return errorPublik(400, `Parameter stat tidak dikenal. Pilihan: ${STATS.join(", ")}.`, "parameter_tidak_valid");
  }
  const minMentah = params.get("min");
  const min = minMentah === null ? 0 : Number(minMentah);
  if (!Number.isFinite(min) || min < 0 || min > 100000) {
    return errorPublik(400, "Parameter min harus angka 0–100000.", "parameter_tidak_valid");
  }

  try {
    const hasil = await searchItems({
      q: q.nilai, category: category.nilai, stat: stat.nilai, min,
      page: hal.page, perPage: hal.limit,
    });
    return jsonPublik(hasil.items.map((it) => itemPublik(it, req.nextUrl.origin)), {
      meta: { ...metaPagination(hal.page, hal.limit, hasil.total), source: hasil.source },
      cache: 300, swr: 600,
    });
  } catch {
    return errorServer();
  }
}
