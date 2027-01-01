import { NextResponse } from "next/server";
import { safeSession } from "../../../../../lib/session";
import { getSupabase } from "../../../../../lib/supabase";
import { forumConfigured, isMissingTable, authorFromSession } from "../../../../../lib/forum";
import { BLOG_MISSING_MSG } from "../../../../../lib/blog";

import { cleanRichText } from "../../../../../lib/richtext";

export const dynamic = "force-dynamic";

// Komentar artikel, hanya user login.
export async function POST(req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu untuk berkomentar." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const { body } = await req.json().catch(() => ({}));
  const b = cleanRichText(body);
  if (!b || b.length > 5000) return NextResponse.json({ error: "Komentar wajib diisi (maks 5.000 karakter)." }, { status: 400 });
  const sb = getSupabase();
  const { data: post } = await sb.from("blog_posts").select("id").eq("id", id).maybeSingle();
  if (!post) return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
  const { error } = await sb.from("blog_comments").insert({ post_id: id, body: b, ...authorFromSession(session) });
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: BLOG_MISSING_MSG }, { status: 503 });
    return NextResponse.json({ error: `Gagal berkomentar: ${error.message}` }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
