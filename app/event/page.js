import Link from "next/link";
import { EVENT_CHANNELS, fetchChannel, cleanText } from "../../lib/events";
import { readOverrides } from "../../lib/store";

export const dynamic = "force-dynamic";

function EmbedCard({ label, msg }) {
  if (!msg) return null;
  const embeds = (msg.embeds || []).filter((e) => e.title || e.description);
  const date = new Date(msg.timestamp).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  return (
    <div className="card">
      <p className="badge">{label} • {date}</p>
      {embeds.map((e, i) => (
        <div key={i} className="mt-3">
          {e.title && <h3 className="font-semibold">{cleanText(e.title)}</h3>}
          {e.description && <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700">{cleanText(e.description).slice(0, 1500)}</p>}
          {e.image?.url && <img src={e.image.url} alt={e.title || "event"} className="mt-3 max-h-72 w-full rounded-md object-cover" loading="lazy" />}
        </div>
      ))}
      {msg.content && <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-700">{cleanText(msg.content)}</p>}
    </div>
  );
}

export default async function EventPage({ searchParams }) {
  const { id } = await searchParams;
  const custom = readOverrides().events;
  const channel = EVENT_CHANNELS.find((c) => c.id === id);
  let detail = null, error = "";
  if (channel) {
    try {
      const msgs = await fetchChannel(channel.id);
      detail = { newest: msgs[0], oldest: msgs[msgs.length - 1], total: msgs.length };
    } catch (e) { error = `Gagal mengambil event: ${e.message}`; }
  }
  return (
    <div className="space-y-6">
      <div className="border-b border-[#dddad2] pb-4"><p className="label">Arsip Event</p><h1 className="page-title mt-1">Event Toram</h1></div>
      {custom.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-2">
          {custom.map((ev) => (
            <div key={ev.id} className="card border-[#364f6a]/40">
              <p className="badge">Event tambahan {ev.date ? `• ${ev.date}` : ""}</p>
              <h3 className="mt-2 font-semibold">{ev.name}</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700">{ev.description}</p>
            </div>
          ))}
        </section>
      )}
      <section className="flex flex-wrap gap-2">
        {EVENT_CHANNELS.map((c) => (
          <Link key={c.id} href={`/event?id=${c.id}`} className={c.id === id ? "btn" : "btn-ghost"}>{c.name}</Link>
        ))}
      </section>
      {error && <div className="card text-red-700">{error}</div>}
      {channel && detail && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">{channel.name} <span className="text-sm font-normal text-zinc-500">({detail.total} pesan)</span></h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <EmbedCard label="Terbaru" msg={detail.newest} />
            {detail.total > 1 && <EmbedCard label="Terlama" msg={detail.oldest} />}
          </div>
        </section>
      )}
      {!channel && <p className="text-zinc-700">Pilih event di atas untuk melihat embed terbaru dan terlamanya.</p>}
    </div>
  );
}
