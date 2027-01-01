import { META_SKILL, cariSkill, namaTree } from "../../../../../../lib/skills";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik,
  parsePagination, metaPagination, teksParam, skillPublik,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/skills/search?q=&page=&limit=
// Pencarian skill lintas tree berdasarkan nama skill, alias, dan nama
// tree. q wajib diisi (maksimal 100 karakter).
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);

  const params = req.nextUrl.searchParams;
  const q = teksParam(params, "q");
  if (q.error) return q.error;
  if (!q.nilai) {
    return errorPublik(400, "Parameter q wajib diisi, mis. /api/public/v1/skills/search?q=rampage.", "parameter_tidak_valid");
  }
  const hal = parsePagination(params);
  if (hal.error) return hal.error;

  const semua = cariSkill(q.nilai);
  const mulai = (hal.page - 1) * hal.limit;
  const origin = req.nextUrl.origin;
  return jsonPublik(
    semua.slice(mulai, mulai + hal.limit).map((s) => skillPublik(s, origin, namaTree(s.tree))),
    {
      meta: {
        ...metaPagination(hal.page, hal.limit, semua.length),
        q: q.nilai,
        source: "Raffy Club",
        snapshot_at: META_SKILL.snapshot_at,
      },
      cache: 3600, swr: 86400,
    }
  );
}
