import { IKON_SKILL_TREE } from "../../../../../lib/aset-toram";
import { opsiPublik, jsonPublik, cekRateLimit, errorRateLimit } from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

const NAMA_TREE = {
  blade: "Blade", shot: "Shot", magic: "Magic", martial: "Martial",
  halberd: "Halberd", mononofu: "Mononofu", "dual-sword": "Dual Sword",
  crusher: "Crusher", sprite: "Sprite", shield: "Shield", dagger: "Dagger",
  knight: "Knight", priest: "Priest", hunter: "Hunter", assassin: "Assassin",
  wizard: "Wizard", guard: "Guard", "dark-power": "Dark Power",
  "magic-blade": "Magic Blade", "bare-hand": "Bare Hand", ninja: "Ninja",
  partisan: "Partisan", necromancer: "Necromancer", survival: "Survival",
  support: "Support", battle: "Battle",
};

// GET /api/public/v1/skills — daftar skill tree + icon lokal (Raffy Club).
// Data per skill (sprite sheet) belum diekspos: butuh snapshot mapping
// yang terverifikasi, bukan fetch JSON ber-hash tiap permintaan.
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  const origin = req.nextUrl.origin;
  const trees = Object.entries(IKON_SKILL_TREE).map(([key, icon]) => ({
    key,
    name: NAMA_TREE[key] || key,
    icon_url: `${origin}${icon}`,
  }));
  return jsonPublik(trees, {
    meta: { total: trees.length, source: "Raffy Club" },
    cache: 3600, swr: 86400,
  });
}
