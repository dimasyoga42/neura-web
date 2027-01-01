// Mesin hitung stat Toram Online (fungsi murni, tanpa React/DOM).
// Formula dari riset komunitas (Coryn Club, POTUM.ID, VeneNako) — bukan
// rilis resmi Asobimo. Bagian perkiraan ditandai di UI kalkulator.

export const WEAPONS = {
  ohs: { label: "One-Hand Sword", atk: { STR: 2, DEX: 2 }, matk: { INT: 3, DEX: 1 }, baseAspd: 100, aspdAgi: 4.2, stability: { STR: 0.025, DEX: 0.075 } },
  ds: { label: "Dual Swords", atk: { STR: 1, DEX: 2 }, matk: { INT: 3, DEX: 1 }, baseAspd: 100, aspdAgi: 4.2, stability: { STR: 0.025, DEX: 0.075 } },
  ths: { label: "Two-Handed Sword", atk: { STR: 3, DEX: 1 }, matk: { INT: 3 }, baseAspd: 50, aspdAgi: 2.1, stability: { DEX: 0.1 } },
  bow: { label: "Bow", atk: { STR: 1, DEX: 3 }, matk: { INT: 3, DEX: 1 }, baseAspd: 75, aspdAgi: 3.1, stability: { STR: 0.05 } },
  bowgun: { label: "Bowgun", atk: { DEX: 4 }, matk: { INT: 3, DEX: 1 }, baseAspd: 50, aspdAgi: 2.2, stability: { STR: 0.05 } },
  staff: { label: "Staff", atk: { STR: 3, INT: 1 }, matk: { INT: 4, DEX: 1 }, baseAspd: 60, aspdAgi: 1.8, stability: { STR: 0.05 } },
  md: { label: "Magic Device", atk: { AGI: 2 }, matk: { INT: 4, DEX: 1 }, baseAspd: 90, aspdAgi: 4.0, stability: { DEX: 0.1 } },
  knuckles: { label: "Knuckles", atk: { AGI: 2, DEX: 0.5 }, matk: { INT: 3 }, baseAspd: 120, aspdAgi: 4.6, stability: { DEX: 0.025 } },
  halberd: { label: "Halberd", atk: { STR: 2.5, AGI: 1.5, DEX: 1.5 }, matk: { INT: 3 }, baseAspd: 25, aspdAgi: 3.5, stability: { STR: 0.05 } },
  katana: { label: "Katana", atk: { STR: 1.5, DEX: 2.5 }, matk: { INT: 3, DEX: 1 }, baseAspd: 200, aspdAgi: 3.9, stability: { STR: 0.075, DEX: 0.025 } },
  barehand: { label: "Barehand", atk: { STR: 1 }, matk: { INT: 3 }, baseAspd: 1000, aspdAgi: 9.6, stability: {} },
};

export const ARMOR_TYPES = {
  none: { label: "Tanpa armor", def: (lv, vit) => lv * 0.4 + vit / 10, mdef: (lv, int) => lv * 0.4 + int / 10, flee: (lv, agi) => 75 + lv * 1.5 + agi * 2 },
  normal: { label: "Normal", def: (lv, vit) => lv + vit, mdef: (lv, int) => lv + int, flee: (lv, agi) => lv + agi },
  light: { label: "Light", def: (lv, vit) => lv * 0.8 + vit / 4, mdef: (lv, int) => lv * 0.8 + int / 4, flee: (lv, agi) => 30 + lv * 1.25 + agi * 1.75 },
  heavy: { label: "Heavy", def: (lv, vit) => lv * 1.2 + vit * 2, mdef: (lv, int) => lv * 1.2 + int * 2, flee: (lv, agi) => -15 + lv / 2 + agi * 0.75 },
};

// Nama stat di Effects -> kunci kanonis [flat, persen].
const STAT_KEYS = {
  atk: ["atk", "atkPct"], "weapon atk": ["weaponAtkFlat", "weaponAtkPct"],
  matk: ["matk", "matkPct"], def: ["def", "defPct"], mdef: ["mdef", "mdefPct"],
  str: ["str", "strPct"], int: ["int", "intPct"], vit: ["vit", "vitPct"],
  agi: ["agi", "agiPct"], dex: ["dex", "dexPct"],
  maxhp: ["maxHp", "maxHpPct"], "max hp": ["maxHp", "maxHpPct"],
  maxmp: ["maxMp", "maxMpPct"], "max mp": ["maxMp", "maxMpPct"],
  aspd: ["aspd", "aspdPct"], cspd: ["cspd", "cspdPct"],
  accuracy: ["accuracy", "accuracyPct"], dodge: ["dodge", "dodgePct"], flee: ["dodge", "dodgePct"],
  "critical rate": ["critRate", "critRatePct"],
  "critical damage": ["critDmg", "critDmgPct"],
  "physical pierce": ["physPierce", "physPierce"],
  "magic pierce": ["magPierce", "magPierce"],
  "physical resistance": ["physRes", "physRes"],
  "magic resistance": ["magRes", "magRes"],
  "short range damage": ["srd", "srd"], "long range damage": ["lrd", "lrd"],
  "unsheathe attack": ["unsheathe", "unsheathePct"],
  anticipate: ["anticipate", "anticipate"],
  "guard power": ["guardPower", "guardPower"],
  "guard recharge": ["guardRecharge", "guardRecharge"],
  "evasion recharge": ["evasionRecharge", "evasionRecharge"],
  "guard break": ["guardBreak", "guardBreak"],
  "ailment resistance": ["ailmentRes", "ailmentRes"],
  aggro: ["aggro", "aggro"],
  "attack mp recovery": ["ampr", "amprPct"],
  "natural hp regen": ["hpRegen", "hpRegenPct"],
  "natural mp regen": ["mpRegen", "mpRegenPct"],
  "drop rate": ["dropRate", "dropRate"], "base drop rate": ["dropRate", "dropRate"],
  "exp gain": ["expGain", "expGain"],
  "motion speed": ["motionSpeed", "motionSpeed"],
  "additional melee": ["addMelee", "addMelee"],
  "additional magic": ["addMagic", "addMagic"],
  reflect: ["reflect", "reflect"],
  stability: ["stability", "stability"],
  "physical barrier": ["physBarrier", "physBarrier"],
  "magic barrier": ["magBarrier", "magBarrier"],
  "fractional barrier": ["fracBarrier", "fracBarrier"],
};

const ELEMENTS = ["fire", "water", "earth", "wind", "light", "dark", "neutral"];

// Parse teks Effects ("ATK % +10\nCritical Rate +20\nBase ATK +800") jadi
// objek total per kunci kanonis. Baris tak dikenal masuk `other`.
export function parseEffects(text) {
  const out = { other: {}, dte: {}, elemRes: {} };
  if (!text) return out;
  for (const rawLine of String(text).split(/[\n;|]/)) {
    let line = rawLine.trim();
    if (!line) continue;
    // Awalan bersyarat, mis. "Shield only: Aggro % +9".
    line = line.replace(/^[^:]{0,40}\bonly:\s*/i, "");
    const m = line.match(/^(.+?)\s*[:+]?\s*([+-]?[\d,]+(?:\.\d+)?)\s*%?$/);
    if (!m) { out.other[line] = (out.other[line] || 0) + 1; continue; }
    let name = m[1].trim().toLowerCase().replace(/\s+/g, " ");
    const value = Number(m[2].replace(/,/g, ""));
    const pct = /%\s*$/.test(m[1].trim()) || /%\s*$/.test(line);
    name = name.replace(/\s*%$/, "").trim();

    if (name === "base atk") { out.baseAtk = (out.baseAtk || 0) + value; continue; }
    if (name === "base def") { out.baseDef = (out.baseDef || 0) + value; continue; }
    if (name === "base stability") { out.baseStability = (out.baseStability || 0) + value; continue; }
    const dte = name.match(/^damage to (\w+)$/);
    if (dte && ELEMENTS.includes(dte[1])) { out.dte[dte[1]] = (out.dte[dte[1]] || 0) + value; continue; }
    const eres = name.match(/^(\w+) resistance$/);
    if (eres && ELEMENTS.includes(eres[1])) { out.elemRes[eres[1]] = (out.elemRes[eres[1]] || 0) + value; continue; }

    const keys = STAT_KEYS[name];
    if (keys) {
      const key = pct ? keys[1] : keys[0];
      out[key] = (out[key] || 0) + value;
    } else {
      out.other[m[1].trim()] = (out.other[m[1].trim()] || 0) + value;
    }
  }
  return out;
}

// Jumlahkan semua slot: [{ effects: teks|objek parse, refine, kind }]
// kind: weapon | sub | armor | additional | special | crysta | custom
export function sumEquipment(slots = []) {
  const total = { other: {}, dte: {}, elemRes: {}, refineReduction: 0 };
  for (const slot of slots) {
    if (!slot) continue;
    const parsed = typeof slot.effects === "string" || !slot.effects
      ? parseEffects(slot.effects || "")
      : slot.effects;
    for (const [k, v] of Object.entries(parsed)) {
      if (k === "other" || k === "dte" || k === "elemRes") {
        for (const [kk, vv] of Object.entries(v)) total[k][kk] = (total[k][kk] || 0) + vv;
      } else if (typeof v === "number") {
        total[k] = (total[k] || 0) + v;
      }
    }
    // Refine armor/shield/additional: 1% pengurangan damage per level.
    if (["armor", "additional", "sub"].includes(slot.kind)) {
      total.refineReduction += Math.min(15, Math.max(0, Number(slot.refine) || 0));
    }
  }
  total.refineReduction = Math.min(45, total.refineReduction);
  return total;
}

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const softCap50 = (v) => (v <= 50 ? v : 50 + (v - 50) / 2);

// Weapon ATK setelah refine: +15 = x3,25 + 15 (1 + refine^2/100).
export function refinedWeaponAtk(baseAtk, refine) {
  const r = Math.min(15, Math.max(0, num(refine)));
  return Math.floor(num(baseAtk) * (1 + (r * r) / 100)) + r;
}

export function calculate(input = {}) {
  const level = Math.max(1, num(input.level, 1));
  const alloc = {};
  for (const k of ["STR", "INT", "VIT", "AGI", "DEX", "CRT", "LUK", "MTL", "TEC"]) {
    alloc[k] = Math.max(0, num(input.stats?.[k]));
  }
  const eq = input.totals || sumEquipment(input.slots || []);
  const get = (k) => num(eq[k]);

  // Stat utama efektif: persen hanya mengalikan alokasi, flat terakhir.
  const eff = {};
  for (const k of ["STR", "INT", "VIT", "AGI", "DEX"]) {
    const lower = k.toLowerCase();
    eff[k] = Math.floor(alloc[k] * (1 + get(`${lower}Pct`) / 100)) + get(lower);
  }
  const { STR, INT, VIT, AGI, DEX } = eff;

  const weapon = WEAPONS[input.weaponType] || WEAPONS.ohs;
  const armor = ARMOR_TYPES[input.armorType] || ARMOR_TYPES.normal;
  const weaponAtkInput = input.weaponAtk != null && input.weaponAtk !== ""
    ? num(input.weaponAtk)
    : get("baseAtk");
  const weaponAtk = refinedWeaponAtk(weaponAtkInput, input.refine);
  const weaponStability = input.weaponStability != null && input.weaponStability !== ""
    ? num(input.weaponStability)
    : get("baseStability");

  const scaling = (table) => Object.entries(table).reduce((sum, [k, per]) => sum + eff[k] * per, 0);

  const atkBase = level + weaponAtk + scaling(weapon.atk);
  const atk = Math.floor(atkBase * (1 + get("atkPct") / 100)) + get("atk");
  const matkBase = level + weaponAtk + scaling(weapon.matk);
  const matk = Math.floor(matkBase * (1 + get("matkPct") / 100)) + get("matk");

  const defEquip = get("baseDef") + get("def");
  const def = Math.floor((armor.def(level, VIT) + defEquip) * (1 + get("defPct") / 100));
  const mdef = Math.floor((armor.mdef(level, INT) + get("mdef")) * (1 + get("mdefPct") / 100));

  // MaxHP perkiraan, dikalibrasi contoh kalkulator Lv290 VIT1 = 2.355.
  const maxHpBase = 93 + 7.493 * (level - 1) + VIT * (level / 3);
  const maxHp = Math.floor(maxHpBase * (1 + get("maxHpPct") / 100)) + get("maxHp");
  const maxMpRaw = Math.floor((100 + level + Math.floor(INT / 10)) * (1 + get("maxMpPct") / 100)) + get("maxMp");
  const maxMp = Math.min(2000, maxMpRaw);

  const aspdBase = weapon.baseAspd + level + AGI * weapon.aspdAgi + (STR + DEX) * 0.1;
  const aspd = Math.floor(aspdBase * (1 + get("aspdPct") / 100)) + get("aspd");
  const motionSpeed = Math.min(50, Math.max(0, (aspd - 1000) / 180) + get("motionSpeed"));

  const cspd = Math.floor((level + DEX * 2.94 + AGI * 1.16) * (1 + get("cspdPct") / 100)) + get("cspd");
  const accuracy = Math.floor((level + DEX) * (1 + get("accuracyPct") / 100)) + get("accuracy");
  const flee = Math.floor(armor.flee(level, AGI) * (1 + get("dodgePct") / 100)) + get("dodge");

  const stabilityRaw = weaponStability + scaling(weapon.stability) + get("stability");
  const stability = Math.min(100, stabilityRaw);
  const magicStability = Math.min(110, Math.max(90, (100 + stabilityRaw) / 2));

  const critRate = Math.floor((25 + alloc.CRT / 3.4) * (1 + get("critRatePct") / 100)) + get("critRate");
  const cdBase = STR >= AGI ? 150 + STR / 5 : 150 + (STR + AGI) / 10;
  const critDmgRaw = cdBase * (1 + get("critDmgPct") / 100) + get("critDmg");
  const critDmg = critDmgRaw <= 300 ? critDmgRaw : 300 + (critDmgRaw - 300) / 2;

  const ampr = Math.floor((10 + maxMp / 100 + get("ampr")) * (1 + get("amprPct") / 100));
  const hpRegen = Math.floor((Math.min(maxHp, 99999) / 25 + get("hpRegen")) * (1 + get("hpRegenPct") / 100));
  const mpRegen = Math.floor((Math.min(maxMp, 2000) / 100 + 1 + get("mpRegen")) * (1 + get("mpRegenPct") / 100));

  return {
    level, alloc, eff, weaponAtk, weaponStability,
    atk, atkBase: Math.floor(atkBase), matk, matkBase: Math.floor(matkBase),
    def, mdef, maxHp, maxMp, maxMpRaw,
    aspd, motionSpeed, cspd, accuracy, flee,
    stability, stabilityRaw, magicStability,
    critRate, critDmg, critDmgRaw,
    physPierce: Math.min(100, get("physPierce")), magPierce: Math.min(100, get("magPierce")),
    physRes: get("physRes"), physResEff: softCap50(get("physRes")),
    magRes: get("magRes"), magResEff: softCap50(get("magRes")),
    dte: eq.dte || {}, elemRes: eq.elemRes || {},
    srd: 100 + get("srd"), lrd: 100 + get("lrd"),
    unsheathePct: get("unsheathePct"), unsheatheFlat: get("unsheathe"),
    anticipate: Math.min(100, get("anticipate")),
    guardPower: get("guardPower"), guardRecharge: get("guardRecharge"),
    evasionRecharge: get("evasionRecharge"), guardBreak: get("guardBreak"),
    ailmentRes: Math.min(100, alloc.MTL / 3.4 + get("ailmentRes")),
    aggro: 100 + get("aggro"), ampr, hpRegen, mpRegen,
    dropRate: alloc.LUK / 5 + get("dropRate"), expGain: get("expGain"),
    addMelee: get("addMelee"), addMagic: get("addMagic"), reflect: get("reflect"),
    physBarrier: get("physBarrier"), magBarrier: get("magBarrier"), fracBarrier: get("fracBarrier"),
    refineReduction: get("refineReduction"),
    totals: eq,
  };
}
