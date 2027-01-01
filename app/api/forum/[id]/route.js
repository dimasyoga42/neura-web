import { NextResponse } from "next/server";
import { safeSession } from "../../../../lib/session";
import { getSupabase } from "../../../../lib/supabase";
import { forumConfigured, isMissingTable, getTopic, authorFromSession, canDelete, FORUM_MISSING_MSG } from "../../../../lib/forum";

import { cleanRichText } from "../../../../lib/richtext";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!forumConfigured()) return NextResponse.json({ configured: false, error: "Supabase belum dikonfigurasi." });
  try {
    const data = await getTopic(id);
    if (!data) return NextResponse.json({ error: "Topik tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ configured: true, missing: false, ...data });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ configured: true, missing: true, error: FORUM_MISSING_MSG });
    return NextResponse.json({ error: `Gagal memuat topik: ${e.message}` }, { status: 500 });
  }
}

// Balas topik (khusus user login).
export async function POST(req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu untuk membalas." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const { body } = await req.json().catch(() => ({}));
  const b = cleanRichText(body);
  if (!b || b.length > 20000) return NextResponse.json({ error: "Balasan wajib diisi (maks 20.000 karakter)." }, { status: 400 });
  const sb = getSupabase();
  const { data: topic } = await sb.from("forum_topics").select("id").eq("id", id).maybeSingle();
  if (!topic) return NextResponse.json({ error: "Topik tidak ditemukan." }, { status: 404 });
  const { error } = await sb.from("forum_replies").insert({ topic_id: id, body: b, ...authorFromSession(session) });
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: FORUM_MISSING_MSG }, { status: 503 });
    return NextResponse.json({ error: `Gagal membalas: ${error.message}` }, { status: 500 });
  }
  await sb.from("forum_topics").update({ last_reply_at: new Date().toISOString() }).eq("id", id);
  return NextResponse.json({ ok: true });
}

// Hapus topik: admin atau penulisnya.
export async function DELETE(_req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const sb = getSupabase();
  const { data: topic } = await sb.from("forum_topics").select("*").eq("id", id).maybeSingle();
  if (!topic) return NextResponse.json({ error: "Topik tidak ditemukan." }, { status: 404 });
  if (!canDelete(session, topic)) return NextResponse.json({ error: "Hanya admin atau penulis topik yang bisa menghapus." }, { status: 403 });
  const { error } = await sb.from("forum_topics").delete().eq("id", id);
  if (error) return NextResponse.json({ error: `Gagal menghapus: ${error.message}` }, { status: 500 });
  return NextResponse.json({ ok: true });
}
