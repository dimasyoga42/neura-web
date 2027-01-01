import Link from "next/link";
import { EVENT_CHANNELS, fetchChannel, cleanText } from "../../lib/events";
import { readOverrides } from "../../lib/store";
import Markdown, { MarkdownInline } from "../../components/Markdown";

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
          {e.title && <h3 className="font-serif text-base font-semibold text-[#161a20]"><MarkdownInline text={cleanText(e.title)} /></h3>}
          {e.description && <Markdown className="mt-2" text={cleanText(e.description).slice(0, 1500)} />}
          {e.image?.url && <img src={e.image.url} alt={e.title || "event"} className="mt-4 aspect-video max-h-80 w-full rounded-lg border border-[#e0dbce] bg-[#f4f1ea] object-cover" loading="lazy" />}
        </div>
      ))}
      {msg.content && <Markdown className="mt-3 border-t border-[#e0dbce] pt-3" text={cleanText(msg.content)} />}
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
      <div className="page-head"><p className="label">Arsip Event</p><h1 className="page-title mt-1">Event Toram</h1></div>
      {custom.length > 0 && (
        <section className="grid items-start gap-4 lg:grid-cols-2">
          {custom.map((ev) => (
            <div key={ev.id} className="card border-[#33506e]/40">
              <p className="badge">Event tambahan {ev.date ? `• ${ev.date}` : ""}</p>
              <h3 className="mt-2 font-serif text-base font-semibold text-[#161a20]"><MarkdownInline text={ev.name} /></h3>
              <Markdown className="mt-2" text={ev.description} />
            </div>
          ))}
        </section>
      )}
      <section className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
        {EVENT_CHANNELS.map((c) => (
          <Link key={c.id} href={`/event?id=${c.id}`} className={`${c.id === id ? "btn" : "btn-ghost"} shrink-0 whitespace-nowrap`}>{c.name}</Link>
        ))}
      </section>
      {error && <div className="card text-red-700">{error}</div>}
      {channel && detail && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold tracking-tight">{channel.name} <span className="text-sm font-normal text-zinc-500">({detail.total} pesan)</span></h2>
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <EmbedCard label="Terbaru" msg={detail.newest} />
            {detail.total > 1 && <EmbedCard label="Terlama" msg={detail.oldest} />}
          </div>
        </section>
      )}
      {!channel && <p className="text-zinc-700">Pilih event di atas untuk melihat embed terbaru dan terlamanya.</p>}
    </div>
  );
}
