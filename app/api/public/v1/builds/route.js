import { getSupabase } from "../../../../../lib/supabase";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorServer, errorTidakTersedia,
  parsePagination, metaPagination, buildPublik, KOLOM_BUILD, tambahHitunganBuild,
} from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/builds?page=&limit= — build publik komunitas.
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  const hal = parsePagination(req.nextUrl.searchParams);
  if (hal.error) return hal.error;

  const sb = getSupabase();
  if (!sb) return errorTidakTersedia();
  try {
    const mulai = (hal.page - 1) * hal.limit;
    const { data, count, error } = await sb
      .from("web_builds")
      .select(KOLOM_BUILD, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(mulai, mulai + hal.limit - 1);
    if (error) return errorTidakTersedia();
    const builds = await tambahHitunganBuild(sb, data || []);
    return jsonPublik(builds.map((b) => buildPublik(b, req.nextUrl.origin)), {
      meta: metaPagination(hal.page, hal.limit, count ?? builds.length),
      cache: 60, swr: 300,
    });
  } catch {
    return errorServer();
  }
}
