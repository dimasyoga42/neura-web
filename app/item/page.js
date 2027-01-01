"use client";
import { useEffect, useState } from "react";

export default function ItemPage() {
  const [q, setQ] = useState(""); const [category, setCategory] = useState("");
  const [stat, setStat] = useState(""); const [min, setMin] = useState(0);
  const [page, setPage] = useState(1); const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true); const [open, setOpen] = useState(null);

  useEffect(() => {
    setLoading(true);
    const p = new URLSearchParams({ q, category, stat, min, page });
    const t = setTimeout(() => fetch(`/api/items?${p}`).then((r) => r.json()).then((d) => { setData(d); setLoading(false); }), 250);
    return () => clearTimeout(t);
  }, [q, category, stat, min, page]);

  const reset = (fn) => (e) => { fn(e.target.value); setPage(1); };
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">🎒 Pencarian Item</h1>
      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input className="input" placeholder="Nama item…" value={q} onChange={reset(setQ)} />
        <select className="input" value={category} onChange={reset(setCategory)}>
          <option value="">Semua kategori</option>
          {(data?.categories || []).map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input" value={stat} onChange={reset(setStat)}>
          <option value="">Filter stat…</option>
          {(data?.stats || []).map((s) => <option key={s}>{s}</option>)}
        </select>
        <input className="input" type="number" placeholder="Nilai minimum" value={min} disabled={!stat} onChange={(e) => { setMin(e.target.value); setPage(1); }} />
      </div>
      <p className="text-sm text-slate-400">{loading ? "Memuat…" : `${data?.total?.toLocaleString("id-ID")} item ditemukan • sumber: ${data?.source}`}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.items || []).map((it) => (
          <div key={it.id} className="card cursor-pointer" onClick={() => setOpen(open === it.id ? null : it.id)}>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{it.ItemName}</h3>
              {it._stat != null && <span className="badge">{stat} +{it._stat}</span>}
            </div>
            <p className="mt-1 text-sm text-slate-400">{it.Category} • Jual {Number(it.SellPrice || 0).toLocaleString("id-ID")} spina</p>
            <pre className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{String(it.Effects || "—").split(/[;|]/).join("\n")}</pre>
            {open === it.id && (
              <div className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm text-slate-300">
                {it.Process && <p><b>Process:</b> {it.Process}</p>}
                {it.Duration && <p><b>Durasi:</b> {it.Duration}</p>}
                {it.ObtainedFrom && <p><b>Diperoleh dari:</b><br />{it.ObtainedFrom}</p>}
                {it.RecipeMaterials && <p><b>Bahan resep:</b><br />{it.RecipeMaterials}</p>}
                {it.Link && <a className="text-teal-300 underline" href={it.Link} target="_blank" rel="noreferrer">Lihat di Coryn Club</a>}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3">
        <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Sebelumnya</button>
        <span>Halaman {page}</span>
        <button className="btn-ghost" disabled={!data || page * 24 >= data.total} onClick={() => setPage(page + 1)}>Berikutnya →</button>
      </div>
    </div>
  );
}
