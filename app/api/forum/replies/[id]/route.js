import { NextResponse } from "next/server";
import { safeSession } from "../../../../../lib/session";
import { getSupabase } from "../../../../../lib/supabase";
import { forumConfigured, canDelete } from "../../../../../lib/forum";

export const dynamic = "force-dynamic";

// Hapus balasan: admin atau penulisnya.
export async function DELETE(_req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const sb = getSupabase();
  const { data: reply } = await sb.from("forum_replies").select("*").eq("id", id).maybeSingle();
  if (!reply) return NextResponse.json({ error: "Balasan tidak ditemukan." }, { status: 404 });
  if (!canDelete(session, reply)) return NextResponse.json({ error: "Hanya admin atau penulis balasan yang bisa menghapus." }, { status: 403 });
  const { error } = await sb.from("forum_replies").delete().eq("id", id);
  if (error) return NextResponse.json({ error: `Gagal menghapus: ${error.message}` }, { status: 500 });
  return NextResponse.json({ ok: true });
}
