import { NextResponse } from "next/server";
import { safeSession } from "../../../../../lib/session";
import { getSupabase } from "../../../../../lib/supabase";
import { forumConfigured, isMissingTable, userKey } from "../../../../../lib/forum";
import { BUILD_MISSING_MSG } from "../../../../../lib/builds";

export const dynamic = "force-dynamic";

// Toggle like: sekali klik suka, klik lagi batal. Hanya user login.
export async function POST(_req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu untuk menyukai build." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const sb = getSupabase();
  const key = userKey(session);
  try {
    const { data: post } = await sb.from("web_builds").select("id").eq("id", id).maybeSingle();
    if (!post) return NextResponse.json({ error: "Build tidak ditemukan." }, { status: 404 });
    const { data: existing, error: findErr } = await sb
      .from("build_likes").select("id").eq("build_id", id).eq("user_key", key).maybeSingle();
    if (findErr) throw findErr;
    let liked;
    if (existing) {
      const { error } = await sb.from("build_likes").delete().eq("id", existing.id);
      if (error) throw error;
      liked = false;
    } else {
      const { error } = await sb.from("build_likes").insert({ build_id: id, user_key: key });
      if (error && error.code !== "23505") throw error;
      liked = true;
    }
    const { count } = await sb.from("build_likes").select("id", { count: "exact", head: true }).eq("build_id", id);
    return NextResponse.json({ ok: true, liked, like_count: count || 0 });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ error: BUILD_MISSING_MSG }, { status: 503 });
    return NextResponse.json({ error: `Gagal menyukai: ${e.message}` }, { status: 500 });
  }
}
