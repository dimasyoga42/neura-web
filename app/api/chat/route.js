import { NextResponse } from "next/server";
import { safeSession } from "../../../lib/session";
import { getSupabase } from "../../../lib/supabase";
import { forumConfigured, isMissingTable, authorFromSession, userKey } from "../../../lib/forum";
import {
  CHAT_MISSING_MSG, CHAT_MAKS_PANJANG, daftarPesan, pesanPublik, kenaRateLimitChat,
} from "../../../lib/chat";

export const dynamic = "force-dynamic";

function tabelBelumAda(e) {
  return isMissingTable(e) || String(e?.message || "").includes("web_chat_messages");
}

// GET /api/chat — tamu boleh membaca. ?after=<ISO> untuk polling pesan
// baru, ?before=<ISO> untuk memuat riwayat lebih lama.
export async function GET(req) {
  const session = await safeSession();
  if (!forumConfigured()) {
    return NextResponse.json({ configured: false, missing: false, messages: [], error: "Supabase belum dikonfigurasi." });
  }
  const params = req.nextUrl.searchParams;
  const after = params.get("after");
  const before = params.get("before");
  for (const [nama, nilai] of [["after", after], ["before", before]]) {
    if (nilai && Number.isNaN(Date.parse(nilai))) {
      return NextResponse.json({ error: `Parameter ${nama} harus waktu ISO yang valid.` }, { status: 400 });
    }
  }
  try {
    const rows = await daftarPesan({ after, before });
    return NextResponse.json({
      configured: true,
      missing: false,
      logged_in: Boolean(session?.user),
      is_admin: session?.user?.role === "admin",
      messages: rows.map((m) => pesanPublik(m, session)),
    });
  } catch (e) {
    if (tabelBelumAda(e)) return NextResponse.json({ configured: true, missing: true, messages: [], error: CHAT_MISSING_MSG });
    return NextResponse.json({ error: "Gagal memuat chat. Coba lagi beberapa saat lagi." }, { status: 500 });
  }
}

// POST /api/chat — hanya user login. Teks polos, tanpa HTML mentah
// (dirender sebagai teks di klien, jadi tag tidak pernah dieksekusi).
export async function POST(req) {
  const session = await safeSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Login dulu untuk mengirim pesan chat." }, { status: 401 });
  }
  if (!forumConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  }
  const { body } = await req.json().catch(() => ({}));
  const teks = String(body || "").replace(/\s+\n/g, "\n").trim();
  if (!teks) return NextResponse.json({ error: "Pesan tidak boleh kosong." }, { status: 400 });
  if (teks.length > CHAT_MAKS_PANJANG) {
    return NextResponse.json({ error: `Pesan maksimal ${CHAT_MAKS_PANJANG} karakter.` }, { status: 400 });
  }
  if (kenaRateLimitChat(userKey(session))) {
    return NextResponse.json({ error: "Terlalu cepat mengirim pesan. Tunggu sebentar lalu coba lagi." }, { status: 429 });
  }
  const penulis = authorFromSession(session);
  const { data, error } = await getSupabase()
    .from("web_chat_messages")
    .insert({
      user_id: penulis.author_id,
      user_email: penulis.author_email,
      author_name: penulis.author_name,
      author_avatar: penulis.author_avatar,
      body: teks,
    })
    .select("id,user_id,user_email,author_name,author_avatar,body,created_at")
    .single();
  if (error) {
    if (tabelBelumAda(error)) return NextResponse.json({ error: CHAT_MISSING_MSG }, { status: 503 });
    return NextResponse.json({ error: "Gagal mengirim pesan. Coba lagi beberapa saat lagi." }, { status: 500 });
  }
  return NextResponse.json({ message: pesanPublik(data, session) }, { status: 201 });
}
