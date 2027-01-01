// Registri aset visual Toram Online untuk Neura.
//
// Sumber icon: Raffy Club (raffy.club), diunduh lokal ke public/icons/
// (nama file ber-hash di sumber bisa berubah, jadi tidak hotlink permanen).
// Gambar item per item TIDAK tersedia di Coryn Club (hanya screenshot
// appearance sebagian equipment + placeholder besar yang tidak boleh
// ditampilkan), jadi daftar/pencarian item memakai icon kategori lokal
// untuk semua item. URL appearance tidak pernah ditebak dari id+nama.
//
// Atribusi: Toram Online © ASOBIMO, Inc. Icon kategori & skill: Raffy Club.
// Data & gambar appearance item: Coryn Club. Neura adalah fan wiki
// tidak resmi (lihat footer di app/layout.js).

const K = "/icons/kategori";
const S = "/icons/skill-tree";

// Icon per kategori item. Kunci = nilai Category persis seperti di data
// item (33 kategori pada data lokal/Coryn). Enhancer Crysta semua warna
// memakai icon crysta-normal (tidak ada varian warna terverifikasi).
export const IKON_KATEGORI = {
  "1 Handed Sword": `${K}/one-handed-sword.png`,
  "2 Handed Sword": `${K}/two-handed-sword.png`,
  Additional: `${K}/additional.png`,
  "Additional Crysta": `${K}/crysta-additional.png`,
  Armor: `${K}/armor.png`,
  "Armor Crysta": `${K}/crysta-armor.png`,
  Arrow: `${K}/arrow.png`,
  Bow: `${K}/bow.png`,
  Bowgun: `${K}/bowgun.png`,
  Dagger: `${K}/dagger.png`,
  "Enhancer Crysta (Blue)": `${K}/crysta-normal.png`,
  "Enhancer Crysta (Green)": `${K}/crysta-normal.png`,
  "Enhancer Crysta (Purple)": `${K}/crysta-normal.png`,
  "Enhancer Crysta (Red)": `${K}/crysta-normal.png`,
  "Enhancer Crysta (Yellow)": `${K}/crysta-normal.png`,
  Gem: `${K}/gem.png`,
  Halberd: `${K}/halberd.png`,
  Katana: `${K}/katana.png`,
  Knuckles: `${K}/knuckles.png`,
  "Magic Device": `${K}/magic-device.png`,
  Material: `${K}/material.png`,
  "Ninjutsu Scroll": `${K}/ninjutsu-scroll.png`,
  "Normal Crysta": `${K}/crysta-normal.png`,
  Ore: `${K}/ore.png`,
  Piercer: `${K}/piercer.png`,
  "Refinement Support": `${K}/refinement.png`,
  Registlet: `${K}/registlet.png`,
  Shield: `${K}/shield.png`,
  Special: `${K}/special.png`,
  "Special Crysta": `${K}/crysta-special.png`,
  Staff: `${K}/staff.png`,
  Unknown: `${K}/other.png`,
  Usable: `${K}/usable.png`,
  "Weapon Crysta": `${K}/crysta-weapon.png`,
};

// Icon slot equipment (kalkulator stat + halaman build).
// Kunci sama dengan SLOT_DEFS / BUILD_SLOT_LABELS, plus crysta.
export const IKON_SLOT = {
  weapon: `${K}/one-handed-sword.png`,
  sub: `${K}/shield.png`,
  armor: `${K}/armor.png`,
  additional: `${K}/additional.png`,
  special: `${K}/special.png`,
  crysta: `${K}/crysta-normal.png`,
};

// Icon jenis senjata. Kunci sama dengan WEAPONS di lib/statcalc.js.
// Dual Swords memakai icon pedang satu tangan; Barehand memakai
// icon skill tree Bare Hand (tidak ada icon senjata tangan kosong).
export const IKON_SENJATA = {
  ohs: `${K}/one-handed-sword.png`,
  ds: `${K}/one-handed-sword.png`,
  ths: `${K}/two-handed-sword.png`,
  bow: `${K}/bow.png`,
  bowgun: `${K}/bowgun.png`,
  staff: `${K}/staff.png`,
  md: `${K}/magic-device.png`,
  knuckles: `${K}/knuckles.png`,
  halberd: `${K}/halberd.png`,
  katana: `${K}/katana.png`,
  barehand: `${S}/bare-hand.webp`,
};

// Icon UI umum dari Raffy Club.
export const IKON_UI = {
  item: `${K}/box.png`,
  boss: `${K}/boss.png`,
  spina: `${K}/spina.png`,
  material: `${K}/material.png`,
  kayu: `${K}/mat-wood.png`,
  hadiah: `${K}/gift.png`,
  usable: `${K}/usable.png`,
  refinement: `${K}/refinement.png`,
};

// Icon navigasi utama. Kunci = href menu di components/Nav.jsx.
// Hanya menu dengan icon yang masuk akal; sisanya teks saja.
export const IKON_NAVIGASI = {
  "/item": `${K}/box.png`,
  "/boss": `${K}/boss.png`,
  "/skill": `${S}/blade.webp`,
  "/ava": `${K}/additional.png`,
  "/event": `${K}/gift.png`,
  "/dye": `${K}/armor.png`,
  "/kalkulator": `${K}/refinement.png`,
  "/build": `${K}/crysta-weapon.png`,
};

// Icon skill tree (Raffy Club), 36 tree. Dipakai halaman /skill, API
// publik skills, dan konteks label senjata/build. Icon per skill ada di
// sprite sheet lokal public/icons/skill/ dengan mapping snapshot di
// data/skills.json (lihat lib/skills.js).
export const IKON_SKILL_TREE = {
  blade: `${S}/blade.webp`,
  shot: `${S}/shot.webp`,
  magic: `${S}/magic.webp`,
  martial: `${S}/martial.webp`,
  halberd: `${S}/halberd.webp`,
  mononofu: `${S}/mononofu.webp`,
  "dual-sword": `${S}/dual-sword.webp`,
  crusher: `${S}/crusher.webp`,
  sprite: `${S}/sprite.webp`,
  shield: `${S}/shield.webp`,
  dagger: `${S}/dagger.webp`,
  knight: `${S}/knight.webp`,
  priest: `${S}/priest.webp`,
  hunter: `${S}/hunter.webp`,
  assassin: `${S}/assassin.webp`,
  wizard: `${S}/wizard.webp`,
  guard: `${S}/guard.webp`,
  "dark-power": `${S}/dark-power.webp`,
  "magic-blade": `${S}/magic-blade.webp`,
  "bare-hand": `${S}/bare-hand.webp`,
  ninja: `${S}/ninja.webp`,
  partisan: `${S}/partisan.webp`,
  necromancer: `${S}/necromancer.webp`,
  survival: `${S}/survival.webp`,
  support: `${S}/support.webp`,
  battle: `${S}/battle.webp`,
  minstrel: `${S}/minstrel.webp`,
  dancer: `${S}/dancer.webp`,
  golem: `${S}/golem.webp`,
  smith: `${S}/smith.webp`,
  alchemy: `${S}/alchemy.webp`,
  tamer: `${S}/tamer.webp`,
  scroll: `${S}/scroll.webp`,
  stargem: `${S}/stargem.webp`,
  phalanx: `${S}/phalanx.webp`,
  misc: `${S}/misc.webp`,
};

// Jenis senjata kalkulator -> skill tree yang paling relevan, untuk
// menampilkan icon tree di konteks build/kalkulator.
export const SKILL_TREE_DARI_SENJATA = {
  ohs: "blade",
  ds: "dual-sword",
  ths: "blade",
  bow: "shot",
  bowgun: "shot",
  staff: "magic",
  md: "magic",
  knuckles: "martial",
  halberd: "halberd",
  katana: "mononofu",
  barehand: "bare-hand",
};

// Elemen: tidak ada icon terverifikasi, jadi badge warna CSS + label
// Bahasa Indonesia. Kunci sama dengan ELEMENTS di lib/statcalc.js.
export const ELEMEN = {
  fire: { label: "Api", warna: "#b3402a", latar: "#f9ece8" },
  water: { label: "Air", warna: "#2a5d8a", latar: "#e9f0f6" },
  earth: { label: "Bumi", warna: "#7a5c2e", latar: "#f4efe4" },
  wind: { label: "Angin", warna: "#3d7a52", latar: "#eaf3ec" },
  light: { label: "Cahaya", warna: "#9a7b1e", latar: "#f8f3df" },
  dark: { label: "Gelap", warna: "#4a3d63", latar: "#efecf4" },
  neutral: { label: "Netral", warna: "#5c5c56", latar: "#f0f0ec" },
};

// Normalkan nama elemen dari data (mis. "Fire") ke kunci ELEMEN.
export function kunciElemen(nilai) {
  const k = String(nilai || "").trim().toLowerCase();
  return ELEMEN[k] ? k : null;
}

// Ambil id Coryn Club dari sebuah item (parameter id pada Link lebih dulu,
// baru kolom id numerik; id admin "local-<timestamp>" tidak cocok).
export function idCorynDariItem(item) {
  if (!item) return null;
  const dariLink = String(item.Link || "").match(/item\.php\?id=(\d+)/);
  if (dariLink) return dariLink[1];
  if (item.id != null && /^\d+$/.test(String(item.id))) return String(item.id);
  return null;
}

// Gambar item yang ditampilkan di daftar/detail: icon kategori lokal.
// (Appearance Coryn tidak ditebak; lihat catatan di atas.)
export function gambarItemUrl(itemAtauId, kategori = "") {
  const kat = kategori || (itemAtauId && typeof itemAtauId === "object" ? itemAtauId.Category : "");
  return IKON_KATEGORI[kat] || null;
}

// Ambil URL icon dari salah satu peta di atas; null bila tidak ada.
export function ikonUrl(peta, kunci) {
  if (!peta || kunci == null) return null;
  const url = peta[kunci] ?? peta[String(kunci).toLowerCase()];
  return url ? url : null;
}
