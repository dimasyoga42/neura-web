import { EVENT_CHANNELS } from "../../../../../lib/events";
import { opsiPublik, jsonPublik, cekRateLimit, errorRateLimit } from "../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

// GET /api/public/v1/events — daftar channel event yang terpantau.
export async function GET(req) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);
  return jsonPublik(
    EVENT_CHANNELS.map((c) => ({ id: c.id, name: c.name, url: `/event?id=${c.id}` })),
    { meta: { total: EVENT_CHANNELS.length }, cache: 3600, swr: 86400 }
  );
}
