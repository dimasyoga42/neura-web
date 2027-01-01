import { getSupabase } from "../../../../../lib/supabase";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorServer, errorTidakTersedia,
  parsePagination, metaPagination, blogPublik, KOLOM_BLOG, tambahHitunganBlog,
} from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/blog?page=&limit= — artikel terbit (semua artikel
// di blog_posts memang terbit publik; tidak ada status draft).
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  const hal = parsePagination(req.nextUrl.searchParams);
  if (hal.error) return hal.error;

  const sb = getSupabase();
  if (!sb) return errorTidakTersedia();
  try {
    const mulai = (hal.page - 1) * hal.limit;
    const { data, count, error } = await sb
      .from("blog_posts")
      .select(KOLOM_BLOG, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(mulai, mulai + hal.limit - 1);
    if (error) return errorTidakTersedia();
    const posts = await tambahHitunganBlog(sb, data || []);
    return jsonPublik(posts.map(blogPublik), {
      meta: metaPagination(hal.page, hal.limit, count ?? posts.length),
      cache: 60, swr: 300,
    });
  } catch {
    return errorServer();
  }
}
