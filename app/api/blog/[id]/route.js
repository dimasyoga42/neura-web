import { NextResponse } from "next/server";
import { safeSession } from "../../../../lib/session";
import { getSupabase } from "../../../../lib/supabase";
import { forumConfigured, isMissingTable, canDelete, authorFromSession } from "../../../../lib/forum";
import { getPost, validCover, BLOG_MISSING_MSG } from "../../../../lib/blog";

import { cleanRichText } from "../../../../lib/richtext";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!forumConfigured()) return NextResponse.json({ configured: false, error: "Supabase belum dikonfigurasi." });
  try {
    const session = await safeSession();
    const post = await getPost(id, session);
    if (!post) return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ configured: true, missing: false, post });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ configured: true, missing: true, error: BLOG_MISSING_MSG });
    return NextResponse.json({ error: `Gagal memuat artikel: ${e.message}` }, { status: 500 });
  }
}

function isOwner(session, post) {
  const me = authorFromSession(session);
  return (
    (me.author_id && me.author_id === post.author_id) ||
    (me.author_email && me.author_email === (post.author_email || "").toLowerCase())
  );
}

// Edit artikel milik sendiri.
export async function PATCH(req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const sb = getSupabase();
  const { data: post } = await sb.from("blog_posts").select("*").eq("id", id).maybeSingle();
  if (!post) return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
  if (!isOwner(session, post)) return NextResponse.json({ error: "Hanya penulis yang bisa mengedit artikel ini." }, { status: 403 });
  const { title, body, cover_url } = await req.json().catch(() => ({}));
  const t = String(title || "").trim();
  const b = cleanRichText(body);
  const cover = validCover(cover_url);
  if (t.length < 3 || t.length > 200) return NextResponse.json({ error: "Judul harus 3–200 karakter." }, { status: 400 });
  if (!b || b.length > 50000) return NextResponse.json({ error: "Isi artikel wajib diisi (maks 50.000 karakter)." }, { status: 400 });
  if (cover === null) return NextResponse.json({ error: "Sampul harus URL https atau gambar terkompresi kecil." }, { status: 400 });
  const { error } = await sb
    .from("blog_posts")
    .update({ title: t, body: b, cover_url: cover, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return NextResponse.json({ error: `Gagal menyimpan: ${error.message}` }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// Hapus artikel: admin atau penulisnya.
export async function DELETE(_req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const sb = getSupabase();
  const { data: post } = await sb.from("blog_posts").select("*").eq("id", id).maybeSingle();
  if (!post) return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
  if (!canDelete(session, post)) return NextResponse.json({ error: "Hanya admin atau penulis artikel yang bisa menghapus." }, { status: 403 });
  const { error } = await sb.from("blog_posts").delete().eq("id", id);
  if (error) return NextResponse.json({ error: `Gagal menghapus: ${error.message}` }, { status: 500 });
  return NextResponse.json({ ok: true });
}
