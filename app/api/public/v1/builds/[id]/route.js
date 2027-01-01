import { getSupabase } from "../../../../../../lib/supabase";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik, errorServer, errorTidakTersedia, buildPublik, KOLOM_BUILD, tambahHitunganBuild,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/builds/{id}
export async function GET(req, { params }) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) {
    return errorPublik(400, "Id build tidak valid.", "parameter_tidak_valid");
  }
  const sb = getSupabase();
  if (!sb) return errorTidakTersedia();
  try {
    const { data, error } = await sb.from("web_builds").select(KOLOM_BUILD).eq("id", id).maybeSingle();
    if (error) return errorTidakTersedia();
    if (!data) return errorPublik(404, "Build tidak ditemukan.", "tidak_ditemukan");
    const [build] = await tambahHitunganBuild(sb, [data]);
    return jsonPublik(buildPublik(build, req.nextUrl.origin), { cache: 60, swr: 300 });
  } catch {
    return errorServer();
  }
}
