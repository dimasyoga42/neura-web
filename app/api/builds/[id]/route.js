import { NextResponse } from "next/server";
import { safeSession } from "../../../../lib/session";
import { getSupabase } from "../../../../lib/supabase";
import { forumConfigured, isMissingTable, canDelete, authorFromSession } from "../../../../lib/forum";
import { getBuild, validBuildData, BUILD_MISSING_MSG } from "../../../../lib/builds";

import { cleanRichText } from "../../../../lib/richtext";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!forumConfigured()) return NextResponse.json({ configured: false, error: "Supabase belum dikonfigurasi." });
  try {
    const build = await getBuild(id, session);
    if (!build) return NextResponse.json({ error: "Build tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ configured: true, missing: false, build });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ configured: true, missing: true, error: BUILD_MISSING_MSG });
    return NextResponse.json({ error: `Gagal memuat build: ${e.message}` }, { status: 500 });
  }
}

function isOwner(session, build) {
  const me = authorFromSession(session);
  return (
    (me.author_id && me.author_id === build.author_id) ||
    (me.author_email && me.author_email === (build.author_email || "").toLowerCase())
  );
}

// Edit build milik sendiri (nama, deskripsi, dan/atau konfigurasi).
export async function PATCH(req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const sb = getSupabase();
  const { data: build } = await sb.from("web_builds").select("*").eq("id", id).maybeSingle();
  if (!build) return NextResponse.json({ error: "Build tidak ditemukan." }, { status: 404 });
  if (!isOwner(session, build)) return NextResponse.json({ error: "Hanya pemilik yang bisa mengedit build ini." }, { status: 403 });
  const { name, description, data } = await req.json().catch(() => ({}));
  const patch = { updated_at: new Date().toISOString() };
  if (name !== undefined) {
    const n = String(name).trim();
    if (n.length < 3 || n.length > 120) return NextResponse.json({ error: "Nama build harus 3–120 karakter." }, { status: 400 });
    patch.name = n;
  }
  if (description !== undefined) {
    const desc = cleanRichText(description);
    if (desc.length > 10000) return NextResponse.json({ error: "Deskripsi maks 10.000 karakter." }, { status: 400 });
    patch.description = desc;
  }
  if (data !== undefined) {
    const clean = validBuildData(data);
    if (!clean) return NextResponse.json({ error: "Konfigurasi build tidak valid atau terlalu besar." }, { status: 400 });
    patch.data = clean;
  }
  const { error } = await sb.from("web_builds").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: `Gagal menyimpan: ${error.message}` }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const sb = getSupabase();
  const { data: build } = await sb.from("web_builds").select("*").eq("id", id).maybeSingle();
  if (!build) return NextResponse.json({ error: "Build tidak ditemukan." }, { status: 404 });
  if (!canDelete(session, build)) return NextResponse.json({ error: "Hanya admin atau pemilik build yang bisa menghapus." }, { status: 403 });
  const { error } = await sb.from("web_builds").delete().eq("id", id);
  if (error) return NextResponse.json({ error: `Gagal menghapus: ${error.message}` }, { status: 500 });
  return NextResponse.json({ ok: true });
}
