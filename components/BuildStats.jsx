"use client";
import { calculate, WEAPONS } from "../lib/statcalc";

export const BUILD_SLOT_LABELS = [
  ["weapon", "Senjata utama"],
  ["sub", "Sub / shield"],
  ["armor", "Armor"],
  ["additional", "Additional"],
  ["special", "Special / ring"],
];

export const fmtNum = (v, dec = 0) =>
  Number(v || 0).toLocaleString("id-ID", { maximumFractionDigits: dec, minimumFractionDigits: dec });

// Hitung status dari konfigurasi kalkulator yang tersimpan sebagai build.
export function computeBuild(data) {
  const form = data || {};
  const slots = [];
  for (const [kind] of BUILD_SLOT_LABELS) {
    const s = form.slots?.[kind] || {};
    slots.push({ kind, effects: s.effects || "", refine: s.refine || 0 });
    if (s.crystaEffects) slots.push({ kind: "crysta", effects: s.crystaEffects });
  }
  if (form.custom) slots.push({ kind: "custom", effects: form.custom });
  try {
    return calculate({
      level: form.level || 1,
      stats: form.stats || {},
      weaponType: form.weaponType || "ths",
      armorType: form.armorType || "normal",
      weaponAtk: form.weaponAtk || "",
      weaponStability: form.weaponStability ?? 80,
      refine: form.slots?.weapon?.refine || 0,
      slots,
    });
  } catch {
    return null;
  }
}

export function weaponLabel(data) {
  return WEAPONS[data?.weaponType]?.label || data?.weaponType || "Senjata";
}

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#e0dbce] py-2 last:border-0">
      <dt className="text-sm text-zinc-600">{label}</dt>
      <dd className="shrink-0 font-mono text-sm font-semibold">{value}</dd>
    </div>
  );
}

export default function BuildStats({ data }) {
  const r = computeBuild(data);
  if (!r) return <p className="text-sm text-zinc-500">Status build tidak bisa dihitung dari data tersimpan.</p>;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {[["ATK", fmtNum(r.atk)], ["MATK", fmtNum(r.matk)], ["MaxHP", fmtNum(r.maxHp)], ["MaxMP", fmtNum(r.maxMp)]].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-[#e0dbce] bg-[#f4f1ea] px-3 py-2.5">
            <p className="label">{k}</p>
            <p className="mt-0.5 font-serif text-xl font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <dl className="mt-3">
        <Row label="Critical Rate / Damage" value={`${fmtNum(r.critRate)} / ${fmtNum(r.critDmg, 1)}%`} />
        <Row label="Stability" value={`${fmtNum(r.stability, 1)}%`} />
        <Row label="ASPD / Motion" value={`${fmtNum(r.aspd)} / ${fmtNum(r.motionSpeed, 1)}%`} />
        <Row label="CSPD" value={fmtNum(r.cspd)} />
        <Row label="DEF / MDEF" value={`${fmtNum(r.def)} / ${fmtNum(r.mdef)}`} />
        <Row label="Accuracy / Flee" value={`${fmtNum(r.accuracy)} / ${fmtNum(r.flee)}`} />
        <Row label="Pierce Fisik / Magic" value={`${fmtNum(r.physPierce)}% / ${fmtNum(r.magPierce)}%`} />
        <Row label="Resistance Fisik / Magic" value={`${fmtNum(r.physResEff, 1)}% / ${fmtNum(r.magResEff, 1)}%`} />
        <Row label="SRD / LRD" value={`${fmtNum(r.srd)}% / ${fmtNum(r.lrd)}%`} />
        <Row label="AMPR / Aggro" value={`${fmtNum(r.ampr)} / ${fmtNum(r.aggro)}%`} />
      </dl>
    </div>
  );
}
