import { META_SKILL, TREE_SKILL } from "../../../../../lib/skills";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, treeSkillPublik,
} from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/skills — daftar 36 skill tree + icon lokal dan
// jumlah skill per tree (snapshot Raffy Club, lib/skills.js).
// Daftar skill per tree: /api/public/v1/skills/{tree}
// Pencarian lintas tree: /api/public/v1/skills/search?q=
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  const origin = req.nextUrl.origin;
  return jsonPublik(TREE_SKILL.map((t) => treeSkillPublik(t, origin)), {
    meta: {
      total: TREE_SKILL.length,
      total_skills: META_SKILL.skill_count,
      source: "Raffy Club",
      snapshot_at: META_SKILL.snapshot_at,
    },
    cache: 3600, swr: 86400,
  });
}
