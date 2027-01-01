import { NextResponse } from "next/server";
import { safeSession } from "../../../../lib/session";
import { getSupabase } from "../../../../lib/supabase";
import { forumConfigured } from "../../../../lib/forum";
import { CHAT_MISSING_MSG } from "../../../../lib/chat";

export const dynamic = "force-dynamic";

// DELETE /api/chat/{id} — admin bisa menghapus pesan apa pun;
// user biasa hanya pesannya sendiri.
export async function DELETE(req, { params }) {
  const session = await safeSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Login dulu untuk menghapus pesan." }, { status: 401 });
  }
  if (!forumConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  }
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) {
    return NextResponse.json({ error: "Id pesan tidak valid." }, { status: 400 });
  }
  const sb = getSupabase();
  const { data: pesan, error } = await sb
    .from("web_chat_messages")
    .select("id,user_id,user_email")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    if (String(error.message || "").includes("web_chat_messages")) {
      return NextResponse.json({ error: CHAT_MISSING_MSG }, { status: 503 });
    }
    return NextResponse.json({ error: "Gagal menghapus pesan." }, { status: 500 });
  }
  if (!pesan) return NextResponse.json({ error: "Pesan tidak ditemukan." }, { status: 404 });

  const emailSaya = (session.user.email || "").toLowerCase();
  const milikSaya =
    (session.user.id && String(session.user.id) === pesan.user_id) ||
    (emailSaya && emailSaya === (pesan.user_email || "").toLowerCase());
  if (session.user.role !== "admin" && !milikSaya) {
    return NextResponse.json({ error: "Kamu hanya bisa menghapus pesanmu sendiri." }, { status: 403 });
  }
  const { error: delErr } = await sb.from("web_chat_messages").delete().eq("id", id);
  if (delErr) return NextResponse.json({ error: "Gagal menghapus pesan." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
