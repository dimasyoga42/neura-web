import { EVENT_CHANNELS, fetchChannel, cleanText } from "../../../../../../lib/events";
import {
  opsiPublik, jsonPublik, cekRateLimit, errorRateLimit, errorPublik, errorServer,
} from "../../../../../../lib/api-publik";

export const dynamic = "force-dynamic";
export const OPTIONS = opsiPublik;

function ringkasPesan(msg) {
  if (!msg) return null;
  return {
    timestamp: msg.timestamp || null,
    content: cleanText(msg.content || "").slice(0, 2000) || null,
    embeds: (msg.embeds || [])
      .filter((e) => e.title || e.description)
      .map((e) => ({
        title: cleanText(e.title || "") || null,
        description: cleanText(e.description || "").slice(0, 2000) || null,
        image_url: e.image?.url || null,
      })),
  };
}

// GET /api/public/v1/events/{id} — id harus salah satu channel terpantau.
export async function GET(req, { params }) {
  const kena = cekRateLimit(req);
  if (kena) return errorRateLimit(kena.retryAfter);

  const { id } = await params;
  const channel = EVENT_CHANNELS.find((c) => c.id === String(id));
  if (!channel) {
    return errorPublik(404, "Channel event tidak ditemukan. Lihat daftar di /api/public/v1/events.", "tidak_ditemukan");
  }
  try {
    const msgs = await fetchChannel(channel.id);
    return jsonPublik(
      {
        id: channel.id,
        name: channel.name,
        total_messages: msgs.length,
        newest: ringkasPesan(msgs[0]),
        oldest: msgs.length > 1 ? ringkasPesan(msgs[msgs.length - 1]) : null,
      },
      { cache: 900, swr: 1800 }
    );
  } catch {
    return errorServer();
  }
}
