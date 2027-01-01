import { getSupabase } from "../../../../../lib/supabase";
import { readOverrides } from "../../../../../lib/store";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorServer,
  parsePagination, metaPagination, teksParam, bossPublik, KOLOM_BOSS,
} from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/bosses?q=&page=&limit=
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);

  const params = req.nextUrl.searchParams;
  const hal = parsePagination(params);
  if (hal.error) return hal.error;
  const q = teksParam(params, "q");
  if (q.error) return q.error;

  try {
    const ov = readOverrides().bosses;
    const tambahan = ov.added.filter((b) => !q.nilai || b.name.toLowerCase().includes(q.nilai.toLowerCase()));
    const sb = getSupabase();
    let rows = tambahan;
    let total = tambahan.length;
    let source = "lokal";
    if (sb) {
      let query = sb.from("bosdef").select(KOLOM_BOSS, { count: "exact" }).order("name");
      if (q.nilai) query = query.ilike("name", `%${q.nilai}%`);
      const { data, count, error } = await query.range(0, 999);
      if (!error && data) {
        const deleted = new Set(ov.deleted.map(String));
        const dariDb = data
          .filter((r) => !deleted.has(String(r.id)))
          .map((r) => ({ ...r, ...(ov.edited[String(r.id)] || {}) }));
        rows = [...tambahan, ...dariDb];
        total = rows.length;
        source = "supabase";
        void count;
      }
    }
    const mulai = (hal.page - 1) * hal.limit;
    return jsonPublik(rows.slice(mulai, mulai + hal.limit).map((b) => bossPublik(b, req.nextUrl.origin)), {
      meta: { ...metaPagination(hal.page, hal.limit, total), source },
      cache: 300, swr: 600,
    });
  } catch {
    return errorServer();
  }
}
