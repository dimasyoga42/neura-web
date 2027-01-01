import { getSupabase } from "./supabase";
import { enrichAuthors, FORUM_MISSING_MSG, userKey } from "./forum";

export const BUILD_MISSING_MSG = FORUM_MISSING_MSG.replace("Tabel forum", "Tabel build/forum/blog");

async function addCounts(sb, builds, session) {
  if (!builds.length) return builds;
  const ids = builds.map((b) => b.id);
  const [{ data: likes }, { data: comments }] = await Promise.all([
    sb.from("build_likes").select("build_id,user_key").in("build_id", ids),
    sb.from("build_comments").select("build_id").in("build_id", ids),
  ]);
  const me = session ? userKey(session) : "";
  for (const b of builds) {
    const buildLikes = (likes || []).filter((l) => l.build_id === b.id);
    b.like_count = buildLikes.length;
    b.liked_by_me = Boolean(me && buildLikes.some((l) => l.user_key === me));
    b.comment_count = (comments || []).filter((c) => c.build_id === b.id).length;
  }
  return builds;
}

export async function listBuilds(session) {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("web_builds")
    .select("id,name,description,data,author_id,author_name,author_email,author_avatar,created_at,updated_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return addCounts(sb, await enrichAuthors(sb, data || []), session);
}

export async function getBuild(id, session) {
  const sb = getSupabase();
  const { data, error } = await sb.from("web_builds").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [build] = await addCounts(sb, await enrichAuthors(sb, [data]), session);
  const { data: comments, error: cErr } = await sb
    .from("build_comments")
    .select("*")
    .eq("build_id", id)
    .order("created_at", { ascending: true })
    .limit(500);
  if (cErr) throw cErr;
  build.comments = await enrichAuthors(sb, comments || []);
  return build;
}

export function validBuildData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  try {
    const json = JSON.stringify(data);
    if (json.length > 60000) return null;
    return JSON.parse(json);
  } catch {
    return null;
  }
}
