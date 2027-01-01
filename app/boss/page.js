"use client";
import { useEffect, useState } from "react";

export default function BossPage() {
  const [q, setQ] = useState(""); const [data, setData] = useState(null); const [open, setOpen] = useState(null);
  useEffect(() => {
    const t = setTimeout(() => fetch(`/api/boss?q=${encodeURIComponent(q)}`).then((r) => r.json()).then(setData), 250);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">👹 Database Boss</h1>
      <input className="input max-w-md" placeholder="Cari nama boss…" value={q} onChange={(e) => setQ(e.target.value)} />
      {data && !data.configured && (
        <div className="card border-amber-300/30 text-amber-100">
          Supabase belum dikonfigurasi, jadi data boss dari tabel <b>bosdef</b> belum tampil. Isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan key Supabase di <code>.env</code> (lihat .env.example), lalu restart.
        </div>
      )}
      <p className="text-sm text-slate-400">{data ? `${data.bosses.length} boss • sumber: ${data.source}` : "Memuat…"}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.bosses || []).map((b) => (
          <div key={b.id} className="card cursor-pointer" onClick={() => setOpen(open === b.id ? null : b.id)}>
            {b.image_url && <img src={b.image_url} alt={b.name} className="mb-3 h-40 w-full rounded-xl object-cover" loading="lazy" />}
            <h3 className="font-semibold capitalize">{b.name}</h3>
            <p className="mt-1 flex flex-wrap gap-1.5 text-sm">
              {b.type && <span className="badge">{b.type}</span>}
              {b.element && <span className="badge">{b.element}</span>}
            </p>
            {b.spawn && <p className="mt-2 text-sm text-slate-300">📍 {b.spawn}</p>}
            {open === b.id && b.stat && <pre className="mt-3 whitespace-pre-wrap border-t border-white/10 pt-3 text-sm text-slate-300">{String(b.stat).split(/[;|]/).join("\n")}</pre>}
          </div>
        ))}
      </div>
    </div>
  );
}
