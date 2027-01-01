import { getSupabase } from "./supabase";
import { enrichAuthors } from "./forum";

// Chat global komunitas. Semua akses lewat server (service role);
// tabel web_chat_messages RLS aktif tanpa policy publik.
// API publik /api/public/v1 TIDAK mengekspos chat ini.

export const CHAT_MISSING_MSG =
  "Tabel chat belum dibuat di Supabase. Jalankan isi file supabase/chat-schema.sql sekali di SQL Editor dashboard Supabase (project toramrestapi), lalu muat ulang halaman ini.";

export const CHAT_MAKS_PANJANG = 500;
export const CHAT_RIWAYAT = 100;

// Anti-spam per user: maks 10 pesan per menit (di memori proses;
// peredam, bukan jaminan global di serverless).
const kiriman = new Map(); // kunci user -> timestamp[]
export function kenaRateLimitChat(kunci) {
  const sekarang = Date.now();
  const daftar = (kiriman.get(kunci) || []).filter((t) => sekarang - t < 60_000);
  if (daftar.length >= 10) {
    kiriman.set(kunci, daftar);
    return true;
  }
  daftar.push(sekarang);
  kiriman.set(kunci, daftar);
  if (kiriman.size > 5000) {
    for (const [k, v] of kiriman) if (!v.length || sekarang - v[v.length - 1] >= 60_000) kiriman.delete(k);
  }
  return false;
}

// Bentuk pesan yang aman dikirim ke browser: tanpa user_id/user_email.
export function pesanPublik(m, session) {
  const emailSaya = (session?.user?.email || "").toLowerCase();
  const idSaya = String(session?.user?.id || "");
  return {
    id: m.id,
    author_name: m.author_name || "Pengguna",
    author_avatar: m.author_avatar || "",
    body: m.body,
    created_at: m.created_at,
    mine: Boolean(session?.user && ((idSaya && idSaya === m.user_id) || (emailSaya && emailSaya === (m.user_email || "").toLowerCase()))),
  };
}

const KOLOM_CHAT = "id,user_id,user_email,author_name,author_avatar,body,created_at";

// 100 pesan terakhir (kronologis), atau pesan setelah `after` (ISO)
// untuk polling, atau sebelum `before` (ISO) untuk muat lebih lama.
export async function daftarPesan({ after = null, before = null, limit = CHAT_RIWAYAT } = {}) {
  const sb = getSupabase();
  let q = sb.from("web_chat_messages").select(KOLOM_CHAT);
  if (after) q = q.gt("created_at", after).order("created_at", { ascending: true }).limit(limit);
  else if (before) q = q.lt("created_at", before).order("created_at", { ascending: false }).limit(limit);
  else q = q.order("created_at", { ascending: false }).limit(limit);
  const { data, error } = await q;
  if (error) throw error;
  let rows = data || [];
  if (!after) rows = [...rows].reverse();
  // Samakan bentuk dengan enrichAuthors (author_id/author_email).
  rows = await enrichAuthors(sb, rows.map((r) => ({ ...r, author_id: r.user_id, author_email: r.user_email })));
  return rows;
}
