import { fetchDye } from "../../../../../lib/dye";
import { readOverrides } from "../../../../../lib/store";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorServer,
} from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/dye — prakiraan dye bulan berjalan (sumber tanaka0.work).
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  try {
    const dye = await fetchDye();
    const rows = [...readOverrides().dye, ...dye.rows].map((r) => ({
      boss: r.boss, code: r.code, hex: r.hex || null,
    }));
    return jsonPublik(
      { month: dye.month || null, dyes: rows },
      { meta: { total: rows.length, source: "tanaka0.work" }, cache: 3600, swr: 86400 }
    );
  } catch {
    return errorServer();
  }
}
