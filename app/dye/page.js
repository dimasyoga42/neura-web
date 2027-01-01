import { fetchDye } from "../../lib/dye";
import { readOverrides } from "../../lib/store";

export const dynamic = "force-dynamic";

export default async function DyePage() {
  let dye = { month: "", rows: [] }, error = "";
  try { dye = await fetchDye(); } catch (e) { error = `Gagal mengambil dye dari Tanaka: ${e.message}`; }
  const custom = readOverrides().dye;
  const rows = [...custom, ...dye.rows];
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">🎨 Dye Bulan Ini {dye.month && <span className="text-amber-300">({dye.month})</span>}</h1>
      <p className="text-sm text-slate-400">Sumber: <a className="text-teal-300 underline" href="https://tanaka0.work/AIO/en/DyePredictor/ColorWeapon" target="_blank" rel="noreferrer">tanaka0.work</a> • {rows.length} boss</p>
      {error && <div className="card text-red-200">{error}</div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r, i) => (
          <div key={i} className="card flex items-center gap-3 !p-4">
            <span className="h-10 w-10 shrink-0 rounded-lg border border-white/20" style={{ background: r.hex || "#334155" }} />
            <div>
              <p className="font-medium">{r.boss}</p>
              <p className="text-sm text-slate-400">{r.code}{r.hex ? ` • ${r.hex}` : ""}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
