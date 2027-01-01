import { NextResponse } from "next/server";
import { safeSession } from "../../../../../lib/session";
import { getSupabase } from "../../../../../lib/supabase";
import { forumConfigured, isMissingTable, userKey } from "../../../../../lib/forum";
import { BLOG_MISSING_MSG } from "../../../../../lib/blog";

export const dynamic = "force-dynamic";

// Toggle like: sekali klik suka, klik lagi batal. Hanya user login.
export async function POST(_req, { params }) {
  const { id } = await params;
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu untuk menyukai artikel." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const sb = getSupabase();
  const key = userKey(session);
  try {
    const { data: post } = await sb.from("blog_posts").select("id").eq("id", id).maybeSingle();
    if (!post) return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
    const { data: existing, error: findErr } = await sb
      .from("blog_likes").select("id").eq("post_id", id).eq("user_key", key).maybeSingle();
    if (findErr) throw findErr;
    let liked;
    if (existing) {
      const { error } = await sb.from("blog_likes").delete().eq("id", existing.id);
      if (error) throw error;
      liked = false;
    } else {
      const { error } = await sb.from("blog_likes").insert({ post_id: id, user_key: key });
      if (error && error.code !== "23505") throw error;
      liked = true;
    }
    const { count } = await sb.from("blog_likes").select("id", { count: "exact", head: true }).eq("post_id", id);
    return NextResponse.json({ ok: true, liked, like_count: count || 0 });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ error: BLOG_MISSING_MSG }, { status: 503 });
    return NextResponse.json({ error: `Gagal menyukai: ${e.message}` }, { status: 500 });
  }
}
