import { NextResponse } from "next/server";
import { safeSession } from "../../../lib/session";
import { getSupabase } from "../../../lib/supabase";
import { forumConfigured, isMissingTable, authorFromSession } from "../../../lib/forum";
import { listPosts, validCover, BLOG_MISSING_MSG } from "../../../lib/blog";

import { cleanRichText } from "../../../lib/richtext";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await safeSession();
  if (!forumConfigured())
    return NextResponse.json({ configured: false, missing: false, posts: [], error: "Supabase belum dikonfigurasi (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)." });
  try {
    return NextResponse.json({ configured: true, missing: false, posts: await listPosts(session) });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ configured: true, missing: true, posts: [], error: BLOG_MISSING_MSG });
    return NextResponse.json({ configured: true, missing: false, posts: [], error: `Gagal memuat blog: ${e.message}` }, { status: 500 });
  }
}

export async function POST(req) {
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu untuk menulis artikel." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const { title, body, cover_url } = await req.json().catch(() => ({}));
  const t = String(title || "").trim();
  const b = cleanRichText(body);
  const cover = validCover(cover_url);
  if (t.length < 3 || t.length > 200) return NextResponse.json({ error: "Judul harus 3–200 karakter." }, { status: 400 });
  if (!b || b.length > 50000) return NextResponse.json({ error: "Isi artikel wajib diisi (maks 50.000 karakter)." }, { status: 400 });
  if (cover === null) return NextResponse.json({ error: "Sampul harus URL https atau gambar terkompresi kecil." }, { status: 400 });
  const { data, error } = await getSupabase()
    .from("blog_posts")
    .insert({ title: t, body: b, cover_url: cover, ...authorFromSession(session) })
    .select("id")
    .single();
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: BLOG_MISSING_MSG }, { status: 503 });
    return NextResponse.json({ error: `Gagal menerbitkan artikel: ${error.message}` }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data.id });
}
