import localItems from "../data/items.json";
import { getSupabase, supabaseConfigured } from "./supabase";
import { readOverrides } from "./store";

// Daftar stat populer untuk filter (nama persis seperti di Effects).
export const STATS = ["ATK %", "MATK %", "Critical Rate", "Critical Rate %", "Critical Damage", "Critical Damage %", "MaxHP", "MaxMP", "STR", "INT", "VIT", "AGI", "DEX", "ASPD", "CSPD", "Accuracy", "Dodge", "Physical Pierce %", "Magic Pierce %", "Aggro %", "Attack MP Recovery", "Drop Rate %", "EXP Gain %"];

// Ambil nilai stat dari teks Effects. Mendukung "Critical Rate +20",
// "Critical Rate %: 10", "ATK % +5" dsb, pemisah baris baru / ; / |.
export function statValue(effects, stat) {
  if (!effects) return null;
  const esc = stat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^${esc}\\s*(?:%\\s*)?[:+]\\s*(-?[\\d,]+)`, "im");
  for (const line of String(effects).split(/[\n;|]/)) {
    const m = line.trim().match(re);
    if (m) return Number(m[1].replace(/,/g, ""));
  }
  return null;
}

function applyOverrides(rows) {
  const ov = readOverrides().items;
  const deleted = new Set(ov.deleted.map(String));
  let out = rows.filter((r) => !deleted.has(String(r.id))).map((r) => ({ ...r, ...(ov.edited[String(r.id)] || {}) }));
  return [...ov.added, ...out];
}

export async function searchItems({ q = "", category = "", stat = "", min = 0, page = 1, perPage = 24 }) {
  const sb = getSupabase();
  if (sb) {
    let query = sb.from("item_v2").select("*", { count: "exact" });
    if (q) query = query.ilike("ItemName", `%${q}%`);
    if (category) query = query.eq("Category", category);
    if (stat) query = query.ilike("Effects", `%${stat.replace(" %", "")}%`).limit(1000);
    else query = query.order("ItemName").range((page - 1) * perPage, page * perPage - 1);
    const { data, count, error } = await query;
    if (!error && data) {
      let rows = data;
      if (stat) {
        rows = rows.map((r) => ({ ...r, _stat: statValue(r.Effects, stat) })).filter((r) => r._stat !== null && r._stat >= min).sort((a, b) => b._stat - a._stat);
        return { source: "supabase", total: rows.length, page, items: rows.slice((page - 1) * perPage, page * perPage) };
      }
      return { source: "supabase", total: count ?? rows.length, page, items: rows };
    }
    // Supabase error -> jatuh ke data lokal di bawah.
  }
  let rows = applyOverrides(localItems);
  if (q) rows = rows.filter((r) => r.ItemName.toLowerCase().includes(q.toLowerCase()));
  if (category) rows = rows.filter((r) => r.Category === category);
  if (stat) rows = rows.map((r) => ({ ...r, _stat: statValue(r.Effects, stat) })).filter((r) => r._stat !== null && r._stat >= min).sort((a, b) => b._stat - a._stat);
  else rows = [...rows].sort((a, b) => a.ItemName.localeCompare(b.ItemName));
  return { source: supabaseConfigured() ? "lokal (Supabase error)" : "lokal", total: rows.length, page, items: rows.slice((page - 1) * perPage, page * perPage) };
}

export function localCategories() {
  return [...new Set(localItems.map((i) => i.Category))].sort();
}
export const LOCAL_TOTAL = localItems.length;
