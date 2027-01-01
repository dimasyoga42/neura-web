import fs from "fs";
import path from "path";

// Penyimpanan lokal untuk data tambahan admin (event/dye custom, dan item/boss
// bila Supabase belum dikonfigurasi). Catatan: di hosting serverless filesystem
// bisa read-only; untuk produksi pakai Supabase.
const FILE = path.join(process.cwd(), "data", "overrides.json");
const EMPTY = { items: { added: [], edited: {}, deleted: [] }, bosses: { added: [], edited: {}, deleted: [] }, events: [], dye: [] };

export function readOverrides() {
  try { return { ...EMPTY, ...JSON.parse(fs.readFileSync(FILE, "utf8")) }; }
  catch { return structuredClone(EMPTY); }
}
export function writeOverrides(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 1));
}
