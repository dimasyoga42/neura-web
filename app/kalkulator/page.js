"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { WEAPONS, ARMOR_TYPES, calculate } from "../../lib/statcalc";
import Link from "next/link";
import { useSession } from "next-auth/react";
import RichTextEditor from "../../components/RichTextEditor";
import GambarItem from "../../components/GambarItem";
import IkonToram from "../../components/IkonToram";
import { IKON_SLOT } from "../../lib/aset-toram";
import BadgeElemen from "../../components/BadgeElemen";

const MAIN_STATS = ["STR", "INT", "VIT", "AGI", "DEX"];
const PERSONAL_STATS = ["CRT", "LUK", "MTL", "TEC"];
const SLOT_DEFS = [
  ["weapon", "Senjata utama", "Cari senjata, mis. pedang / staff"],
  ["sub", "Sub / shield", "Shield, dagger, arrow, scroll"],
  ["armor", "Armor", "Cari armor"],
  ["additional", "Additional", "Cari additional gear"],
  ["special", "Special / ring", "Cari special gear"],
];
const REFINE_LABEL = (r) => (r === 0 ? "Tanpa refine" : r <= 9 ? `+${r}` : `+${"ABCDEFGHIJKL"[r - 10] || r} (${r})`);
const fmt = (v, dec = 0) => Number(v || 0).toLocaleString("id-ID", { maximumFractionDigits: dec, minimumFractionDigits: dec });

// itemId/crystaId = id Coryn Club item terpilih (untuk gambar item);
// dikosongkan lagi bila nama diubah manual supaya gambar tidak salah item.
// Build lama tanpa field ini tetap terbaca (gambar memakai fallback).
const emptySlot = () => ({ name: "", effects: "", refine: 0, itemId: "", itemCategory: "", crystaName: "", crystaEffects: "", crystaId: "", crystaCategory: "" });
const DEFAULT = {
  level: 290, weaponType: "ths", armorType: "normal", weaponAtk: "", weaponStability: 80,
  stats: { STR: 510, INT: 1, VIT: 1, AGI: 1, DEX: 250, CRT: 0, LUK: 0, MTL: 0, TEC: 0 },
  slots: {
    weapon: { ...emptySlot(), name: "Contoh senjata", effects: "Base ATK +800", refine: 15 },
    sub: emptySlot(), armor: emptySlot(), additional: emptySlot(), special: emptySlot(),
  },
  custom: "ATK % +12\nATK +50",
};

function Autocomplete({ value, onChange, onPick, placeholder }) {
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const search = (q) => {
    onChange(q);
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setResults([]); setOpen(false); return; }
    timer.current = setTimeout(() => {
      fetch(`/api/items?q=${encodeURIComponent(q.trim())}`)
        .then((r) => r.json())
        .then((d) => { setResults((d.items || []).slice(0, 8)); setOpen(true); })
        .catch(() => setResults([]));
    }, 300);
  };
  return (
    <div className="relative">
      <input className="input" value={value} placeholder={placeholder} autoComplete="off"
        onChange={(e) => search(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)} />
      {open && results.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-lg border border-[#d8d5cb] bg-[#ffffff] shadow-[0_8px_24px_rgba(28,28,26,0.08)]">
          {results.map((it) => (
            <li key={it.id}>
              <button type="button" className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-[#f7f6f2]"
                onMouseDown={(e) => { e.preventDefault(); onPick(it); setOpen(false); }}>
                <GambarItem item={it} ukuran={36} />
                <span className="min-w-0">
                  <span className="block text-sm font-medium leading-snug">{it.ItemName}</span>
                  <span className="mt-0.5 block truncate text-xs text-zinc-500">{it.Category} · {String(it.Effects || "").split("\n")[0]}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function StatRow({ label, value, note, ikon = null }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#e6e4dc] py-2 last:border-0">
      <dt className="text-sm text-zinc-600">
        <span className="inline-flex items-center gap-1.5">{ikon}{label}</span>
        {note && <span className="block text-xs text-zinc-400">{note}</span>}
      </dt>
      <dd className="shrink-0 font-mono text-sm font-semibold text-[#1c1c1a]">{value}</dd>
    </div>
  );
}

export default function KalkulatorPage() {
  const { data: session, status } = useSession();
  const [form, setForm] = useState(DEFAULT);
  const [loaded, setLoaded] = useState(false);
  const [buildForm, setBuildForm] = useState({ name: "", description: "" });
  const [buildMsg, setBuildMsg] = useState("");
  const [savingBuild, setSavingBuild] = useState(false);

  async function saveBuild(e) {
    e.preventDefault();
    setSavingBuild(true); setBuildMsg("");
    const r = await fetch("/api/builds", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: buildForm.name, description: buildForm.description, data: form }),
    });
    const d = await r.json().catch(() => ({}));
    setSavingBuild(false);
    if (r.ok && d.id) location.href = `/build/${d.id}`;
    else setBuildMsg(d.error || "Gagal menyimpan build.");
  }

  useEffect(() => {
    const buildId = new URLSearchParams(location.search).get("build");
    if (buildId) {
      fetch(`/api/builds/${buildId}`).then((r) => r.json()).then((d) => {
        if (d.build?.data) setForm({ ...DEFAULT, ...d.build.data });
        setLoaded(true);
      }).catch(() => setLoaded(true));
      return;
    }
    try {
      const saved = localStorage.getItem("neura-kalkulator");
      if (saved) setForm({ ...DEFAULT, ...JSON.parse(saved) });
    } catch { /* abaikan */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) try { localStorage.setItem("neura-kalkulator", JSON.stringify(form)); } catch { /* abaikan */ }
  }, [form, loaded]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setStat = (k, v) => setForm((f) => ({ ...f, stats: { ...f.stats, [k]: v } }));
  const setSlot = (kind, patch) => setForm((f) => ({ ...f, slots: { ...f.slots, [kind]: { ...f.slots[kind], ...patch } } }));

  const result = useMemo(() => {
    const slots = [];
    for (const [kind] of SLOT_DEFS) {
      const s = form.slots[kind];
      slots.push({ kind, effects: s.effects, refine: s.refine });
      if (s.crystaEffects) slots.push({ kind: "crysta", effects: s.crystaEffects });
    }
    if (form.custom) slots.push({ kind: "custom", effects: form.custom });
    return calculate({
      level: form.level, stats: form.stats, weaponType: form.weaponType, armorType: form.armorType,
      weaponAtk: form.weaponAtk, weaponStability: form.weaponStability,
      refine: form.slots.weapon.refine, slots,
    });
  }, [form]);

  const r = result;
  const dteEntries = Object.entries(r.dte).filter(([, v]) => v);
  const elemResEntries = Object.entries(r.elemRes).filter(([, v]) => v);

  return (
    <div className="space-y-6">
      <div className="page-head">
        <p className="label">Alat Hitung</p>
        <h1 className="page-title mt-1">Kalkulator Stat</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-600">
          Isi karakter dan equipment, status terhitung langsung. Formula dari riset komunitas
          (Coryn Club, POTUM.ID, VeneNako), bukan rilis resmi Asobimo; MaxHP dan ASPD bersifat perkiraan.
          Isian tersimpan otomatis di browser ini.
        </p>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-5">
          <section className="card space-y-4">
            <h2 className="label">Karakter</h2>
            <div className="grid gap-3 min-[520px]:grid-cols-2 lg:grid-cols-4">
              <Field label="Level">
                <input className="input" type="number" min="1" max="999" value={form.level} onChange={(e) => set({ level: e.target.value })} />
              </Field>
              <Field label="Jenis senjata">
                <select className="input" value={form.weaponType} onChange={(e) => set({ weaponType: e.target.value })}>
                  {Object.entries(WEAPONS).map(([k, w]) => <option key={k} value={k}>{w.label}</option>)}
                </select>
              </Field>
              <Field label="Remodel armor">
                <select className="input" value={form.armorType} onChange={(e) => set({ armorType: e.target.value })}>
                  {Object.entries(ARMOR_TYPES).map(([k, a]) => <option key={k} value={k}>{a.label}</option>)}
                </select>
              </Field>
              <Field label="Stability senjata %">
                <input className="input" type="number" value={form.weaponStability} onChange={(e) => set({ weaponStability: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3 min-[520px]:grid-cols-3 lg:grid-cols-5">
              {MAIN_STATS.map((k) => (
                <Field key={k} label={`${k} (efektif ${fmt(r.eff[k])})`}>
                  <input className="input" type="number" min="0" value={form.stats[k]} onChange={(e) => setStat(k, e.target.value)} />
                </Field>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 min-[520px]:grid-cols-4">
              {PERSONAL_STATS.map((k) => (
                <Field key={k} label={`${k} (personal)`}>
                  <input className="input" type="number" min="0" value={form.stats[k]} onChange={(e) => setStat(k, e.target.value)} />
                </Field>
              ))}
            </div>
            <Field label="Weapon ATK manual (kosongkan untuk ambil Base ATK dari slot senjata)">
              <input className="input sm:max-w-xs" type="number" placeholder="Otomatis dari item" value={form.weaponAtk} onChange={(e) => set({ weaponAtk: e.target.value })} />
            </Field>
          </section>

          {SLOT_DEFS.map(([kind, label, hint]) => {
            const s = form.slots[kind];
            return (
              <section key={kind} className="card space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="label inline-flex items-center gap-2">
                    <IkonToram peta={IKON_SLOT} kunci={kind} ukuran={20} />
                    {label}
                    {s.itemId ? <GambarItem id={s.itemId} nama={s.name} kategori={s.itemCategory} ukuran={28} /> : null}
                  </h2>
                  <label className="flex items-center gap-2 text-sm text-zinc-600">
                    Refine
                    <select className="input !min-h-9 w-auto py-1" value={s.refine} onChange={(e) => setSlot(kind, { refine: Number(e.target.value) })}>
                      {Array.from({ length: 16 }, (_, n) => <option key={n} value={n}>{REFINE_LABEL(n)}</option>)}
                    </select>
                  </label>
                </div>
                <Autocomplete value={s.name} placeholder={`${hint}…`}
                  onChange={(v) => setSlot(kind, { name: v, itemId: "", itemCategory: "" })}
                  onPick={(it) => setSlot(kind, { name: it.ItemName, effects: it.Effects || "", itemId: it.id ?? "", itemCategory: it.Category || "" })} />
                <textarea className="input font-mono !text-[13px] leading-relaxed" rows={3}
                  placeholder={"Efek item, satu stat per baris. Contoh:\nATK % +10\nCritical Rate +20"}
                  value={s.effects} onChange={(e) => setSlot(kind, { effects: e.target.value })} />
                <div className="grid gap-3 border-t border-[#e6e4dc] pt-3 lg:grid-cols-2">
                  <Autocomplete value={s.crystaName} placeholder="Crysta di slot ini…"
                    onChange={(v) => setSlot(kind, { crystaName: v, crystaId: "", crystaCategory: "" })}
                    onPick={(it) => setSlot(kind, { crystaName: it.ItemName, crystaEffects: it.Effects || "", crystaId: it.id ?? "", crystaCategory: it.Category || "" })} />
                  <textarea className="input font-mono !text-[13px] leading-relaxed" rows={2}
                    placeholder="Efek crysta, satu stat per baris"
                    value={s.crystaEffects} onChange={(e) => setSlot(kind, { crystaEffects: e.target.value })} />
                </div>
              </section>
            );
          })}

          <section className="card space-y-3">
            <h2 className="label">Stat Custom (buff, food, skill, registlet)</h2>
            <textarea className="input font-mono !text-[13px] leading-relaxed" rows={4}
              placeholder={"Satu stat per baris. Contoh:\nCritical Rate +25\nShort Range Damage % +10"}
              value={form.custom} onChange={(e) => set({ custom: e.target.value })} />
            <button type="button" className="btn-ghost" onClick={() => setForm(DEFAULT)}>Reset ke contoh</button>
          </section>

          <section className="card space-y-3">
            <h2 className="label">Simpan sebagai Build</h2>
            {status === "authenticated" ? (
              <form onSubmit={saveBuild} className="space-y-3">
                <input className="input" placeholder="Nama build, mis. THS DPS Level 290" maxLength={120}
                  value={buildForm.name} onChange={(e) => setBuildForm({ ...buildForm, name: e.target.value })} required />
                <RichTextEditor height={160} ariaLabel="Deskripsi build"
                  placeholder="Deskripsi build (opsional): cara main, combo, catatan equipment…"
                  value={buildForm.description} onChange={(description) => setBuildForm((f) => ({ ...f, description }))} />
                {buildMsg && <p className="text-sm text-red-700">{buildMsg}</p>}
                <div className="flex flex-wrap gap-2">
                  <button className="btn" disabled={savingBuild}>{savingBuild ? "Menyimpan…" : "Simpan & Bagikan Build"}</button>
                  <Link href="/build" className="btn-ghost">Lihat Build Komunitas</Link>
                </div>
                <p className="text-xs text-zinc-500">Build tersimpan publik dengan link yang bisa dibagikan, di-like, dan dikomentari.</p>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-700">
                <span>Login untuk menyimpan konfigurasi ini sebagai build bernama yang bisa dibagikan.</span>
                <span className="flex gap-2">
                  <Link href="/build" className="btn-ghost">Build Komunitas</Link>
                  <Link href="/login" className="btn">Login</Link>
                </span>
              </div>
            )}
          </section>
        </div>

        <aside className="card order-first xl:order-none xl:sticky xl:top-24">
          <h2 className="label">Status Karakter</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[["ATK", fmt(r.atk)], ["MATK", fmt(r.matk)], ["MaxHP", fmt(r.maxHp)], ["MaxMP", fmt(r.maxMp)]].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-[#e6e4dc] bg-[#f7f6f2] px-3 py-2.5">
                <p className="label">{k}</p>
                <p className="mt-0.5 font-serif text-xl font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <dl className="mt-3">
            <StatRow label="Weapon ATK (refine)" value={fmt(r.weaponAtk)} />
            <StatRow label="DEF / MDEF" value={`${fmt(r.def)} / ${fmt(r.mdef)}`} />
            <StatRow label="Critical Rate" value={fmt(r.critRate)} note="Target umum 100" />
            <StatRow label="Critical Damage" value={`${fmt(r.critDmg, 1)}%`} note={r.critDmgRaw > 300 ? `Mentah ${fmt(r.critDmgRaw, 1)}%, soft cap 300` : undefined} />
            <StatRow label="Stability" value={`${fmt(r.stability, 1)}%`} note={`Magic stability ${fmt(r.magicStability, 1)}%`} />
            <StatRow label="ASPD" value={fmt(r.aspd)} note={`Motion speed ${fmt(r.motionSpeed, 1)}%`} />
            <StatRow label="CSPD" value={fmt(r.cspd)} />
            <StatRow label="Accuracy / Flee" value={`${fmt(r.accuracy)} / ${fmt(r.flee)}`} />
            <StatRow label="Physical / Magic Pierce" value={`${fmt(r.physPierce)}% / ${fmt(r.magPierce)}%`} />
            <StatRow label="Physical Resistance" value={`${fmt(r.physResEff, 1)}%`} note={r.physRes > 50 ? `Total ${fmt(r.physRes)}%, soft cap 50%` : undefined} />
            <StatRow label="Magic Resistance" value={`${fmt(r.magResEff, 1)}%`} note={r.magRes > 50 ? `Total ${fmt(r.magRes)}%, soft cap 50%` : undefined} />
            <StatRow label="SRD / LRD" value={`${fmt(r.srd)}% / ${fmt(r.lrd)}%`} />
            <StatRow label="Unsheathe" value={`${fmt(r.unsheathePct)}%${r.unsheatheFlat ? ` + ${fmt(r.unsheatheFlat)}` : ""}`} />
            <StatRow label="Anticipate" value={`${fmt(r.anticipate)}%`} />
            <StatRow label="Ailment Resistance" value={`${fmt(r.ailmentRes, 1)}%`} />
            <StatRow label="Aggro" value={`${fmt(r.aggro)}%`} />
            <StatRow label="AMPR" value={fmt(r.ampr)} />
            <StatRow label="Natural HP / MP Regen" value={`${fmt(r.hpRegen)} / ${fmt(r.mpRegen)}`} />
            <StatRow label="Drop Rate / EXP Gain" value={`+${fmt(r.dropRate, 1)}% / +${fmt(r.expGain)}%`} />
            <StatRow label="Refine Reduction" value={`${fmt(r.refineReduction)}%`} />
            {(r.guardPower || r.guardRecharge || r.evasionRecharge || r.guardBreak) ? (
              <StatRow label="Guard / Evasion" value={`${fmt(r.guardPower)}% · ${fmt(r.guardRecharge)}% · ${fmt(r.evasionRecharge)}%`} note={`Guard power · recharge · evasion recharge${r.guardBreak ? ` · guard break ${fmt(r.guardBreak)}%` : ""}`} />
            ) : null}
            {(r.addMelee || r.addMagic || r.reflect) ? (
              <StatRow label="Additional Melee / Magic · Reflect" value={`${fmt(r.addMelee)}% / ${fmt(r.addMagic)}% · ${fmt(r.reflect)}%`} />
            ) : null}
            {(r.physBarrier || r.magBarrier || r.fracBarrier) ? (
              <StatRow label="Barrier Fisik / Magic / Fractional" value={`${fmt(r.physBarrier)} / ${fmt(r.magBarrier)} / ${fmt(r.fracBarrier)}%`} />
            ) : null}
            {dteEntries.map(([el, v]) => (
              <StatRow key={el} ikon={<BadgeElemen elemen={el} />} label="Damage to" value={`+${fmt(v)}%`} />
            ))}
            {elemResEntries.map(([el, v]) => (
              <StatRow key={el} ikon={<BadgeElemen elemen={el} />} label="Resistance" value={`${fmt(v)}%`} />
            ))}
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-zinc-500">
            Stat efektif: {MAIN_STATS.map((k) => `${k} ${fmt(r.eff[k])}`).join(" · ")}.
            Cocokkan angka final dengan Coryn/VeneNako Stat Calculator.
          </p>
        </aside>
      </div>
    </div>
  );
}
