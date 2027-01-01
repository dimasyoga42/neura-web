"use client";
import { useEffect, useState } from "react";
import Markdown from "../../components/Markdown";

export default function BossPage() {
  const [q, setQ] = useState(""); const [data, setData] = useState(null); const [open, setOpen] = useState(null);
  useEffect(() => {
    const t = setTimeout(() => fetch(`/api/boss?q=${encodeURIComponent(q)}`).then((r) => r.json()).then(setData), 250);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <div className="space-y-5">
      <div className="page-head"><p className="label">Indeks Boss</p><h1 className="page-title mt-1">Database Boss</h1></div>
      <input className="input sm:max-w-md" placeholder="Cari nama boss…" value={q} onChange={(e) => setQ(e.target.value)} />
      {data && !data.configured && (
        <div className="card border-[#364f6a]/40 text-zinc-700">
          Supabase belum dikonfigurasi, jadi data boss dari tabel <b>bosdef</b> belum tampil. Isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan key Supabase di <code>.env</code> (lihat .env.example), lalu restart.
        </div>
      )}
      <p className="text-sm text-zinc-500">{data ? `${data.bosses.length} boss • sumber: ${data.source}` : "Memuat…"}</p>
      <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(data?.bosses || []).map((b) => (
          <article key={b.id} className="card cursor-pointer" onClick={() => setOpen(open === b.id ? null : b.id)}>
            {b.image_url && <img src={b.image_url} alt={b.name} className="mb-4 aspect-[16/10] w-full rounded-md border border-[#dddad2] bg-[#f3f2ee] object-cover" loading="lazy" />}
            <h3 className="font-serif text-lg font-semibold capitalize leading-snug">{b.name}</h3>
            <p className="mt-1 flex flex-wrap gap-1.5 text-sm">
              {b.type && <span className="badge">{b.type}</span>}
              {b.element && <span className="badge">{b.element}</span>}
            </p>
            {b.spawn && <p className="mt-2 text-sm text-zinc-700">Spawn: {b.spawn}</p>}
            {b.stat && <p className="label mt-3">{open === b.id ? "Tutup stat" : "Lihat stat"}</p>}
            {open === b.id && b.stat && (
              <div className="mt-3 rounded-md border border-[#dddad2] bg-[#f3f2ee]/70 p-3.5 sm:p-4" onClick={(e) => e.stopPropagation()}>
                <Markdown text={b.stat} />
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
