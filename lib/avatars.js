import { getSupabase, supabaseConfigured } from "./supabase";

// Avatar (ava) Toram dari tabel `avatar` Supabase project toramrestapi.
// Nama kolom di tabel lama bisa bervariasi, jadi dinormalisasi di sini:
// name/title, image/image_url/url/img, date/created_at, dan field teks lain
// (type/category/stat/description) ditampilkan sebagai keterangan.
const pick = (row, keys) => {
  for (const k of keys) if (row?.[k] != null && String(row[k]).trim() !== "") return String(row[k]).trim();
  return "";
};

export function normalizeAvatar(row, i = 0) {
  const name = pick(row, ["name", "title", "avatar_name", "nama"]) || "Avatar tanpa nama";
  const image = pick(row, ["image", "image_url", "url", "img", "gambar", "thumbnail"]);
  const date = pick(row, ["date", "created_at", "release_date", "tanggal"]);
  const known = new Set(["id", "name", "title", "avatar_name", "nama", "image", "image_url", "url", "img", "gambar", "thumbnail", "date", "created_at", "release_date", "tanggal"]);
  const extra = Object.entries(row || {})
    .filter(([k, v]) => !known.has(k) && v != null && String(v).trim() !== "" && !/^https?:\/\//i.test(String(v)))
    .map(([k, v]) => ({ label: k.replace(/_/g, " "), value: String(v).trim() }));
  return { id: row?.id ?? `${name}-${i}`, name, image, date, extra };
}

export async function listAvatars(q = "") {
  const sb = getSupabase();
  if (!sb) return { source: "lokal", configured: false, missing: false, avatars: [], apps: [], total: 0 };
  const [{ data, error }, appRes] = await Promise.all([
    sb.from("avatar").select("*").limit(1000),
    sb.from("appview").select("*").limit(1000),
  ]);
  // App preview (pakaian) dari tabel appview: name + image_url.
  const apps = (!appRes.error && appRes.data ? appRes.data : [])
    .map((r, i) => normalizeAvatar(r, i))
    .filter((a) => a.image)
    .sort((a, b) => a.name.localeCompare(b.name));
  if (error || !data) {
    return { source: "supabase", configured: supabaseConfigured(), missing: true, avatars: [], apps, total: 0, error: error?.message || "Tabel avatar tidak terbaca." };
  }
  let rows = data.map(normalizeAvatar);
  const total = rows.length;
  const needle = q.trim().toLowerCase();
  if (needle) {
    rows = rows.filter((a) => [a.name, a.date, ...a.extra.map((e) => e.value)].join(" ").toLowerCase().includes(needle));
  }
  rows.sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.name.localeCompare(b.name));
  return { source: "supabase", configured: true, missing: false, avatars: rows, apps, total };
}
