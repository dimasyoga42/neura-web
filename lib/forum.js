import { getSupabase, supabaseWritable } from "./supabase";

// Helper forum khusus server (service role key tidak pernah ke browser).

export const FORUM_MISSING_MSG =
  "Tabel forum belum dibuat di Supabase. Jalankan isi file supabase/forum.sql sekali di SQL Editor dashboard Supabase (project toramrestapi), lalu muat ulang halaman ini.";

export function forumConfigured() {
  return supabaseWritable();
}

export function isMissingTable(error) {
  if (!error) return false;
  const msg = `${error.code || ""} ${error.message || ""}`.toLowerCase();
  return (
    msg.includes("42p01") ||
    msg.includes("pgrst205") ||
    msg.includes("forum_topics") ||
    msg.includes("forum_replies") ||
    msg.includes("blog_posts") ||
    msg.includes("blog_likes") ||
    msg.includes("blog_comments") ||
    msg.includes("web_builds") ||
    msg.includes("build_likes") ||
    msg.includes("build_comments") ||
    msg.includes("avatar_url") ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

// Ambil nama + avatar terbaru penulis dari web_users (bila ada),
// agar ganti foto profil langsung terlihat di topik/balasan lama.
export async function enrichAuthors(sb, rows) {
  if (!rows?.length) return rows || [];
  const ids = [...new Set(rows.map((r) => r.author_id).filter((v) => /^[0-9a-f-]{36}$/i.test(v || "")))];
  const emails = [...new Set(rows.map((r) => (r.author_email || "").toLowerCase()).filter(Boolean))];
  if (!ids.length && !emails.length) return rows;
  let users = [];
  try {
    let q = sb.from("web_users").select("id,email,name,avatar_url");
    if (ids.length && emails.length) q = q.or(`id.in.(${ids.join(",")}),email.in.(${emails.map((e) => `"${e}"`).join(",")})`);
    else if (ids.length) q = q.in("id", ids);
    else q = q.in("email", emails);
    const { data, error } = await q;
    if (error) throw error;
    users = data || [];
  } catch {
    // Kolom avatar_url mungkin belum ada (forum.sql belum dijalankan).
    try {
      const { data } = await sb.from("web_users").select("id,email,name").in("email", emails.length ? emails : ["-"]);
      users = data || [];
    } catch { users = []; }
  }
  const byId = new Map(users.map((u) => [String(u.id), u]));
  const byEmail = new Map(users.map((u) => [(u.email || "").toLowerCase(), u]));
  return rows.map((r) => {
    const u = byId.get(String(r.author_id)) || byEmail.get((r.author_email || "").toLowerCase());
    if (!u) return r;
    return { ...r, author_name: u.name || r.author_name, author_avatar: u.avatar_url || r.author_avatar || "" };
  });
}

export async function listTopics() {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("forum_topics")
    .select("id,title,body,author_id,author_name,author_email,author_avatar,created_at,last_reply_at")
    .order("last_reply_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  const topics = await enrichAuthors(sb, data || []);
  // Hitung balasan per topik.
  if (topics.length) {
    const { data: replies } = await sb
      .from("forum_replies")
      .select("topic_id")
      .in("topic_id", topics.map((t) => t.id));
    const counts = new Map();
    for (const r of replies || []) counts.set(r.topic_id, (counts.get(r.topic_id) || 0) + 1);
    for (const t of topics) t.reply_count = counts.get(t.id) || 0;
  }
  return topics;
}

export async function getTopic(id) {
  const sb = getSupabase();
  const { data: topic, error } = await sb.from("forum_topics").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!topic) return null;
  const { data: replies, error: rErr } = await sb
    .from("forum_replies")
    .select("*")
    .eq("topic_id", id)
    .order("created_at", { ascending: true })
    .limit(500);
  if (rErr) throw rErr;
  const [enrichedTopic] = await enrichAuthors(sb, [topic]);
  return { topic: enrichedTopic, replies: await enrichAuthors(sb, replies || []) };
}

export function authorFromSession(session) {
  const u = session?.user || {};
  return {
    author_id: String(u.id || u.email || u.name || ""),
    author_name: u.name || u.email || "Pengguna",
    author_email: (u.email || "").toLowerCase(),
    author_avatar: u.image || "",
  };
}

export function canDelete(session, row) {
  if (!session?.user || !row) return false;
  if (session.user.role === "admin") return true;
  const me = authorFromSession(session);
  return (
    (me.author_id && me.author_id === row.author_id) ||
    (me.author_email && me.author_email === (row.author_email || "").toLowerCase())
  );
}

// Kunci unik user untuk like (satu like per user per artikel).
export function userKey(session) {
  const me = authorFromSession(session);
  return (me.author_email || me.author_id || "").toLowerCase();
}
