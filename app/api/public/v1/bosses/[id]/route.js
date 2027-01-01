import { getSupabase } from "../../../../../../lib/supabase";
import { readOverrides } from "../../../../../../lib/store";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik, errorServer, bossPublik, KOLOM_BOSS,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/bosses/{id}
export async function GET(req, { params }) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);

  const { id } = await params;
  if (!/^[\w-]{1,40}$/.test(String(id))) {
    return errorPublik(400, "Id boss tidak valid.", "parameter_tidak_valid");
  }

  try {
    const ov = readOverrides().bosses;
    const tambahan = ov.added.find((b) => String(b.id) === String(id));
    if (tambahan) return jsonPublik(bossPublik(tambahan, req.nextUrl.origin), { cache: 300, swr: 600 });
    if (ov.deleted.map(String).includes(String(id))) {
      return errorPublik(404, `Boss dengan id ${id} tidak ditemukan.`, "tidak_ditemukan");
    }
    const sb = getSupabase();
    if (sb && /^\d+$/.test(String(id))) {
      const { data, error } = await sb.from("bosdef").select(KOLOM_BOSS).eq("id", Number(id)).maybeSingle();
      if (!error && data) {
        return jsonPublik(bossPublik({ ...data, ...(ov.edited[String(id)] || {}) }, req.nextUrl.origin), { cache: 300, swr: 600 });
      }
      if (error) return errorServer();
    }
    return errorPublik(404, `Boss dengan id ${id} tidak ditemukan.`, "tidak_ditemukan");
  } catch {
    return errorServer();
  }
}
