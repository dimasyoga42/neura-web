import { getSupabase } from "./supabase";
import { enrichAuthors, FORUM_MISSING_MSG, userKey } from "./forum";

export const BLOG_MISSING_MSG = FORUM_MISSING_MSG.replace("Tabel forum", "Tabel blog/forum");

async function addCounts(sb, posts, session) {
  if (!posts.length) return posts;
  const ids = posts.map((p) => p.id);
  const [{ data: likes }, { data: comments }] = await Promise.all([
    sb.from("blog_likes").select("post_id,user_key").in("post_id", ids),
    sb.from("blog_comments").select("post_id").in("post_id", ids),
  ]);
  const me = session ? userKey(session) : "";
  for (const p of posts) {
    const postLikes = (likes || []).filter((l) => l.post_id === p.id);
    p.like_count = postLikes.length;
    p.liked_by_me = Boolean(me && postLikes.some((l) => l.user_key === me));
    p.comment_count = (comments || []).filter((c) => c.post_id === p.id).length;
  }
  return posts;
}

export async function listPosts(session) {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("blog_posts")
    .select("id,title,body,cover_url,author_id,author_name,author_email,author_avatar,created_at,updated_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return addCounts(sb, await enrichAuthors(sb, data || []), session);
}

export async function getPost(id, session) {
  const sb = getSupabase();
  const { data, error } = await sb.from("blog_posts").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [post] = await addCounts(sb, await enrichAuthors(sb, [data]), session);
  const { data: comments, error: cErr } = await sb
    .from("blog_comments")
    .select("*")
    .eq("post_id", id)
    .order("created_at", { ascending: true })
    .limit(500);
  if (cErr) throw cErr;
  post.comments = await enrichAuthors(sb, comments || []);
  return post;
}

export function validCover(cover) {
  const c = String(cover || "").trim();
  if (!c) return "";
  if (/^https:\/\/[^\s]+$/i.test(c) && c.length <= 1000) return c;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(c) && c.length <= 400000) return c;
  return null;
}
