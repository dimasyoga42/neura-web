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
          {e.title && <h3 className="font-bold">{cleanText(e.title)}</h3>}
          {e.description && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{cleanText(e.description).slice(0, 1500)}</p>}
          {e.image?.url && <img src={e.image.url} alt={e.title || "event"} className="mt-3 max-h-72 w-full rounded-xl object-cover" loading="lazy" />}
        </div>
      ))}
      {msg.content && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{cleanText(msg.content)}</p>}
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
      <h1 className="text-3xl font-extrabold">🎉 Event Toram</h1>
      {custom.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-2">
          {custom.map((ev) => (
            <div key={ev.id} className="card border-amber-300/30">
              <p className="badge">Event tambahan {ev.date ? `• ${ev.date}` : ""}</p>
              <h3 className="mt-2 font-bold">{ev.name}</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{ev.description}</p>
            </div>
          ))}
        </section>
      )}
      <section className="flex flex-wrap gap-2">
        {EVENT_CHANNELS.map((c) => (
          <Link key={c.id} href={`/event?id=${c.id}`} className={c.id === id ? "btn" : "btn-ghost"}>{c.name}</Link>
        ))}
      </section>
      {error && <div className="card text-red-200">{error}</div>}
      {channel && detail && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">{channel.name} <span className="text-sm font-normal text-slate-400">({detail.total} pesan)</span></h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <EmbedCard label="🆕 Terbaru" msg={detail.newest} />
            {detail.total > 1 && <EmbedCard label="🕰️ Terlama" msg={detail.oldest} />}
          </div>
        </section>
      )}
      {!channel && <p className="text-slate-300">Pilih event di atas untuk melihat embed terbaru dan terlamanya.</p>}
    </div>
  );
}
