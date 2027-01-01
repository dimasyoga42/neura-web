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
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    const { data, error } = await sb.from("web_users").select("id,email,name,role,avatar_url").eq("id", id).maybeSingle();
    if (error) throw error;
    if (data) return data;
  }
  if (email) {
    const { data, error } = await sb.from("web_users").select("id,email,name,role,avatar_url").eq("email", email).maybeSingle();
    if (error) throw error;
    return data;
  }
  return null;
}

export async function GET() {
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!supabaseWritable()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  try {
    const user = await findUser(session);
    if (!user)
      return NextResponse.json({
        profile: { name: session.user.name || "", email: session.user.email || "", avatar_url: session.user.image || "", role: session.user.role || "user" },
        editable: false,
        error: "Akun ini bukan akun terdaftar Neura (admin env/GitHub), jadi profil tidak bisa disimpan. Daftar akun Neura untuk memakai foto profil.",
      });
    return NextResponse.json({ profile: user, editable: true });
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
