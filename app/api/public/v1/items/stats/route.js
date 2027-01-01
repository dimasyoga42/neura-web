import { STATS, localCategories } from "../../../../../../lib/items";
import { IKON_KATEGORI } from "../../../../../../lib/aset-toram";
import { opsiPublik, jsonPublik, cekRateLimit, errorRateLimit } from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/items/stats — pilihan stat & kategori untuk filter
// item (setara .itemfilter/.statsxtal di basescript; xtal/registlet
// dicari lewat /items?category=...).
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  const origin = req.nextUrl.origin;
  return jsonPublik(
    {
      stats: STATS,
      categories: localCategories().map((name) => ({
        name,
        icon_url: IKON_KATEGORI[name] ? `${origin}${IKON_KATEGORI[name]}` : null,
      })),
    },
    { cache: 3600, swr: 86400 }
  );
}
