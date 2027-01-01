import localItems from "../../../../../../data/items.json";
import { getSupabase } from "../../../../../../lib/supabase";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik, errorServer, itemPublik,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

const KOLOM_ITEM = "id,ItemName,Category,SellPrice,Process,Duration,Effects,ObtainedFrom,RecipeMaterials,Link";

// GET /api/public/v1/items/{id} — id adalah id Coryn Club (angka).
export async function GET(req, { params }) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);

  const { id } = await params;
  if (!/^\d{1,10}$/.test(String(id))) {
    return errorPublik(400, "Id item harus berupa angka (id Coryn Club).", "parameter_tidak_valid");
  }

  try {
    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb.from("item_v2").select(KOLOM_ITEM).eq("id", Number(id)).maybeSingle();
      if (!error && data) return jsonPublik(itemPublik(data, req.nextUrl.origin), { cache: 3600, swr: 86400 });
      if (!error && !data) {
        return errorPublik(404, `Item dengan id ${id} tidak ditemukan.`, "tidak_ditemukan");
      }
      // Supabase error -> jatuh ke salinan lokal di bawah.
    }
    const lokal = localItems.find((it) => String(it.id) === String(id));
    if (!lokal) return errorPublik(404, `Item dengan id ${id} tidak ditemukan.`, "tidak_ditemukan");
    return jsonPublik(itemPublik(lokal, req.nextUrl.origin), { cache: 3600, swr: 86400 });
  } catch {
    return errorServer();
  }
}
