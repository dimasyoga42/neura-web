"use client";
import { useEffect, useState } from "react";
import GambarItem from "../../components/GambarItem";

export default function ItemPage() {
  const [q, setQ] = useState(""); const [category, setCategory] = useState("");
  const [stat, setStat] = useState(""); const [min, setMin] = useState(0);
  const [page, setPage] = useState(1); const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true); const [open, setOpen] = useState(null);

  useEffect(() => {
    const awal = new URLSearchParams(location.search).get("q");
    if (awal) setQ(awal);
  }, []);

  useEffect(() => {
    setLoading(true);
    const p = new URLSearchParams({ q, category, stat, min, page });
    const t = setTimeout(() => fetch(`/api/items?${p}`).then((r) => r.json()).then((d) => { setData(d); setLoading(false); }), 250);
    return () => clearTimeout(t);
  }, [q, category, stat, min, page]);

  const reset = (fn) => (e) => { fn(e.target.value); setPage(1); };
  return (
    <div className="space-y-5">
      <div className="page-head">
        <p className="label">Indeks Item</p>
        <h1 className="page-title mt-1">Pencarian Item</h1>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-7">
        <aside className="card grid gap-4 min-[560px]:grid-cols-2 lg:sticky lg:top-24 lg:grid-cols-1">
          <h2 className="label min-[560px]:col-span-2 lg:col-span-1">Filter</h2>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Nama item</span>
            <input className="input" placeholder="Nama item…" value={q} onChange={reset(setQ)} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Kategori</span>
            <select className="input" value={category} onChange={reset(setCategory)}>
              <option value="">Semua kategori</option>
              {(data?.categories || []).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Stat</span>
            <select className="input" value={stat} onChange={reset(setStat)}>
              <option value="">Filter stat…</option>
              {(data?.stats || []).map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Nilai minimum</span>
            <input className="input" type="number" placeholder="Nilai minimum" value={min} disabled={!stat} onChange={(e) => { setMin(e.target.value); setPage(1); }} />
          </label>
        </aside>

        <section className="min-w-0 space-y-4">
          <p className="text-sm text-zinc-500">{loading ? "Memuat…" : `${data?.total?.toLocaleString("id-ID")} item ditemukan • sumber: ${data?.source}`}</p>
          <div className="overflow-hidden rounded-lg border border-[#e6e4dc] bg-[#ffffff]">
            <div className="hidden grid-cols-[1fr_auto] gap-4 border-b border-[#e6e4dc] bg-[#f7f6f2] px-4 py-2.5 sm:grid">
              <span className="label">Item / Efek</span>
              <span className="label text-right">{stat || "Detail"}</span>
            </div>
            <div className="divide-y divide-[#e6e4dc]">
              {(data?.items || []).map((it) => (
                <article key={it.id} className="cursor-pointer px-4 py-3.5 hover:bg-[#f7f6f2]/70" onClick={() => setOpen(open === it.id ? null : it.id)}>
                  <div className="flex items-start gap-3.5">
                    <GambarItem item={it} ukuran={open === it.id ? 72 : 52} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-medium leading-snug">{it.ItemName}</h3>
                          <p className="mt-0.5 text-sm text-zinc-500">{it.Category} • Jual {Number(it.SellPrice || 0).toLocaleString("id-ID")} <img src="/icons/kategori/spina.png" alt="spina" width={14} height={14} loading="lazy" className="inline-block align-[-2px]" /></p>
                        </div>
                        {it._stat != null && <span className="badge shrink-0">{stat} +{it._stat}</span>}
                      </div>
                      <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-zinc-600">{String(it.Effects || "—").split(/[;|]/).join("\n")}</pre>
                    </div>
                  </div>
                  {open === it.id && (
                    <div className="mt-3 space-y-1 border-t border-[#e6e4dc] pt-3 text-sm leading-relaxed text-zinc-600">
                      {it.Process && <p><b className="text-[#1c1c1a]">Process:</b> {it.Process}</p>}
                      {it.Duration && <p><b className="text-[#1c1c1a]">Durasi:</b> {it.Duration}</p>}
                      {it.ObtainedFrom && <p><b className="text-[#1c1c1a]">Diperoleh dari:</b><br />{it.ObtainedFrom}</p>}
                      {it.RecipeMaterials && <p><b className="text-[#1c1c1a]">Bahan resep:</b><br />{it.RecipeMaterials}</p>}
                      {it.Link && <a className="font-medium text-[#44443f] underline underline-offset-4" href={it.Link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Lihat di Coryn Club</a>}
                    </div>
                  )}
                </article>
              ))}
              {!loading && (data?.items || []).length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-zinc-500">Tidak ada item yang cocok dengan filter ini.</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm">
            <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Sebelumnya</button>
            <span className="text-zinc-600">Halaman {page}</span>
            <button className="btn-ghost" disabled={!data || page * 24 >= data.total} onClick={() => setPage(page + 1)}>Berikutnya →</button>
          </div>
        </section>
      </div>
    </div>
  );
}
