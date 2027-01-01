// Database skill Toram Online — snapshot lokal data Raffy Club
// (data/skills.json, snapshot 2027-01-02 dari
// https://raffy.club/d/5d6fe18f9f3eea34760a.json).
//
// Sengaja snapshot, bukan fetch JSON ber-hash Raffy tiap permintaan:
// nama file sumber bisa berubah dan halaman/API tidak boleh bergantung
// pada ketersediaan raffy.club. Icon sprite sheet juga lokal di
// public/icons/skill/ (sel 40x40, koordinat x/y per skill) dan icon
// tree di public/icons/skill-tree/.
//
// Isi apa adanya dari sumber: nama skill, tier, grup, deskripsi baseline
// Coryn Club, MP cost, tipe aktivasi/damage, elemen, jangkauan, combo.
// Tidak ada nilai yang dikarang; field kosong dari sumber tetap null.
//
// Atribusi: Toram Online © ASOBIMO, Inc. Data & icon skill: Raffy Club.
// Deskripsi: Coryn Club. Neura adalah fan wiki tidak resmi.
import data from "../data/skills.json";

export const META_SKILL = data.meta;
export const TREE_SKILL = data.trees;
export const SEMUA_SKILL = data.skills;

// Label grup tree/skill dalam Bahasa Indonesia (kunci dari Raffy).
export const LABEL_GRUP_SKILL = {
  weapon: "Senjata",
  buff: "Buff",
  assist: "Pendukung",
  other: "Lainnya",
  "community-only": "Komunitas",
};

// Kunci tree Neura memakai tanda hubung (dual-sword); id Raffy tanpa
// (dualsword). Terima keduanya supaya tautan/API lama dan baru jalan.
const ALIAS_TREE = {
  dualsword: "dual-sword",
  darkpower: "dark-power",
  magicblade: "magic-blade",
  barehand: "bare-hand",
};

export function normalisasiKunciTree(kunci) {
  const k = String(kunci || "").trim().toLowerCase();
  return ALIAS_TREE[k] || k;
}

export function cariTree(kunci) {
  const k = normalisasiKunciTree(kunci);
  return TREE_SKILL.find((t) => t.key === k) || null;
}

export function skillPerTree(kunci) {
  const tree = cariTree(kunci);
  if (!tree) return null;
  return SEMUA_SKILL.filter((s) => s.tree === tree.key);
}

const NAMA_TREE = Object.fromEntries(TREE_SKILL.map((t) => [t.key, t.name]));
export function namaTree(kunci) {
  return NAMA_TREE[normalisasiKunciTree(kunci)] || kunci;
}

// Pencarian lintas tree: nama skill, alias, dan nama tree.
// Urutan: nama persis, lalu awalan nama, lalu sisanya (urutan snapshot).
export function cariSkill(q) {
  const kata = String(q || "").trim().toLowerCase();
  if (!kata) return [];
  const cocok = SEMUA_SKILL.filter(
    (s) =>
      s.name.toLowerCase().includes(kata) ||
      (s.aliases || []).some((a) => a.toLowerCase().includes(kata)) ||
      namaTree(s.tree).toLowerCase().includes(kata)
  );
  const skor = (s) => {
    const n = s.name.toLowerCase();
    if (n === kata) return 0;
    if (n.startsWith(kata)) return 1;
    if (n.includes(kata)) return 2;
    return 3;
  };
  return cocok
    .map((s, i) => [skor(s), i, s])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(([, , s]) => s);
}
