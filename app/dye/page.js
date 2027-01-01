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
      <div className="page-head"><p className="label">Prakiraan Dye</p><h1 className="page-title mt-1">Dye Bulan Ini {dye.month && <span className="text-[#33506e]">({dye.month})</span>}</h1></div>
      <p className="text-sm text-zinc-500">Sumber: <a className="text-[#33506e] underline" href="https://tanaka0.work/AIO/en/DyePredictor/ColorWeapon" target="_blank" rel="noreferrer">tanaka0.work</a> • {rows.length} boss</p>
      {error && <div className="card text-red-700">{error}</div>}
      <div className="grid gap-3 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {rows.map((r, i) => (
          <div key={i} className="card flex items-center gap-3 !p-4">
            <span className="h-11 w-11 shrink-0 rounded-lg border border-[#d5cfbe]" style={{ background: r.hex || "#e7e4da" }} />
            <div className="min-w-0">
              <p className="truncate font-medium">{r.boss}</p>
              <p className="text-sm text-zinc-500">{r.code}{r.hex ? ` • ${r.hex}` : ""}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
