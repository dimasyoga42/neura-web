import { NextResponse } from "next/server";
import { safeSession } from "../../../lib/session";
import { getSupabase, supabaseWritable } from "../../../lib/supabase";
import { isMissingTable } from "../../../lib/forum";

export const dynamic = "force-dynamic";

const MISSING_MSG =
  "Kolom foto profil belum ada di Supabase. Jalankan isi file supabase/forum.sql sekali di SQL Editor dashboard Supabase (project toramrestapi), lalu coba lagi.";

async function findUser(session) {
  const sb = getSupabase();
  const id = session.user.id || "";
  const email = (session.user.email || "").toLowerCase();
  const cols = "id,email,name,role,avatar_url,created_at";
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    const { data, error } = await sb.from("web_users").select(cols).eq("id", id).maybeSingle();
    if (error) throw error;
    if (data) return data;
  }
  if (email) {
    const { data, error } = await sb.from("web_users").select(cols).eq("email", email).maybeSingle();
    if (error) throw error;
    return data;
  }
  return null;
}

// Statistik + aktivitas terakhir milik user: topik forum, artikel blog, build.
// author_id tersimpan sebagai id sesi (uuid akun terdaftar) dan author_email
// selalu ikut, jadi cocokkan keduanya. Tabel yang belum ada / query gagal
// menghasilkan angka 0 dan daftar kosong, bukan menggagalkan profil.
async function loadActivity(sb, { id, email }) {
  const empty = {
    stats: { topics: 0, posts: 0, builds: 0 },
    activity: { topics: [], posts: [], builds: [] },
  };
  const clauses = [];
  if (id) clauses.push(`author_id.eq."${String(id).replace(/"/g, "")}"`);
  if (email) clauses.push(`author_email.eq."${String(email).replace(/"/g, "")}"`);
  if (!clauses.length) return empty;
  const or = clauses.join(",");

  async function one(table, cols) {
    try {
      const [{ count, error: countError }, { data, error }] = await Promise.all([
        sb.from(table).select("id", { count: "exact", head: true }).or(or),
        sb.from(table).select(cols).or(or).order("created_at", { ascending: false }).limit(5),
      ]);
      if (countError || error) return { count: 0, items: [] };
      return { count: count || 0, items: data || [] };
    } catch {
      return { count: 0, items: [] };
    }
  }

  const [topics, posts, builds] = await Promise.all([
    one("forum_topics", "id,title,created_at,last_reply_at"),
    one("blog_posts", "id,title,cover_url,created_at"),
    one("web_builds", "id,name,created_at"),
  ]);
  return {
    stats: { topics: topics.count, posts: posts.count, builds: builds.count },
    activity: { topics: topics.items, posts: posts.items, builds: builds.items },
  };
}

export async function GET() {
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!supabaseWritable()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  try {
    const sb = getSupabase();
    const user = await findUser(session);
    if (!user) {
      const profile = { name: session.user.name || "", email: session.user.email || "", avatar_url: session.user.image || "", role: session.user.role || "user" };
      const { stats, activity } = await loadActivity(sb, {
        id: String(session.user.id || ""),
        email: (session.user.email || "").toLowerCase(),
      });
      return NextResponse.json({
        profile,
        editable: false,
        stats,
        activity,
        error: "Akun ini bukan akun terdaftar Neura (admin env/GitHub), jadi profil tidak bisa disimpan. Daftar akun Neura untuk memakai foto profil.",
      });
    }
    const { stats, activity } = await loadActivity(sb, { id: String(user.id), email: (user.email || "").toLowerCase() });
    return NextResponse.json({ profile: user, editable: true, stats, activity });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ error: MISSING_MSG, missing: true }, { status: 503 });
    return NextResponse.json({ error: `Gagal memuat profil: ${e.message}` }, { status: 500 });
  }
}

export async function POST(req) {
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!supabaseWritable()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const { name, avatar_url } = await req.json().catch(() => ({}));
  const n = String(name || "").trim();
  const avatar = String(avatar_url || "").trim();
  if (!n || n.length > 60) return NextResponse.json({ error: "Nama harus 1–60 karakter." }, { status: 400 });
  const validAvatar =
    !avatar ||
    (/^https:\/\/[^\s]+$/i.test(avatar) && avatar.length <= 1000) ||
    (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar) && avatar.length <= 200000);
  if (!validAvatar) return NextResponse.json({ error: "Foto profil harus URL https atau gambar terkompresi kecil (maks ±150 KB)." }, { status: 400 });
  try {
    const user = await findUser(session);
    if (!user) return NextResponse.json({ error: "Akun ini bukan akun terdaftar Neura, profil tidak bisa disimpan." }, { status: 400 });
    const { error } = await getSupabase().from("web_users").update({ name: n, avatar_url: avatar }).eq("id", user.id);
    if (error) throw error;
    return NextResponse.json({ ok: true, profile: { ...user, name: n, avatar_url: avatar } });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ error: MISSING_MSG, missing: true }, { status: 503 });
    return NextResponse.json({ error: `Gagal menyimpan profil: ${e.message}` }, { status: 500 });
  }
}
