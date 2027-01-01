import { META_SKILL, cariTree, skillPerTree } from "../../../../../../lib/skills";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik,
  parsePagination, metaPagination, treeSkillPublik, skillPublik,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/skills/{tree}?page=&limit=
// Daftar skill satu tree (mis. blade, dual-sword; alias Raffy seperti
// dualsword juga diterima). data = array skill, meta.tree = info tree.
export async function GET(req, { params }) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);

  const { tree: kunci } = await params;
  if (!/^[a-z0-9-]{1,40}$/i.test(String(kunci))) {
    return errorPublik(400, "Kunci skill tree tidak valid.", "parameter_tidak_valid");
  }
  const tree = cariTree(kunci);
  if (!tree) {
    return errorPublik(
      404,
      `Skill tree "${kunci}" tidak ditemukan. Lihat daftar tree di /api/public/v1/skills.`,
      "tidak_ditemukan"
    );
  }

  const hal = parsePagination(req.nextUrl.searchParams);
  if (hal.error) return hal.error;

  const semua = skillPerTree(tree.key) || [];
  const mulai = (hal.page - 1) * hal.limit;
  const origin = req.nextUrl.origin;
  return jsonPublik(
    semua.slice(mulai, mulai + hal.limit).map((s) => skillPublik(s, origin, tree.name)),
    {
      meta: {
        ...metaPagination(hal.page, hal.limit, semua.length),
        tree: treeSkillPublik(tree, origin),
        source: "Raffy Club",
        snapshot_at: META_SKILL.snapshot_at,
      },
      cache: 3600, swr: 86400,
    }
  );
}
