import { getSupabase } from "../../../../../../lib/supabase";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik, errorServer, errorTidakTersedia, blogPublik, KOLOM_BLOG, tambahHitunganBlog,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/blog/{id}
export async function GET(req, { params }) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) {
    return errorPublik(400, "Id artikel tidak valid.", "parameter_tidak_valid");
  }
  const sb = getSupabase();
  if (!sb) return errorTidakTersedia();
  try {
    const { data, error } = await sb.from("blog_posts").select(KOLOM_BLOG).eq("id", id).maybeSingle();
    if (error) return errorTidakTersedia();
    if (!data) return errorPublik(404, "Artikel tidak ditemukan.", "tidak_ditemukan");
    const [post] = await tambahHitunganBlog(sb, [data]);
    return jsonPublik(blogPublik(post), { cache: 60, swr: 300 });
  } catch {
    return errorServer();
  }
}
