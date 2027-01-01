"use client";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";

const Dressing3D = dynamic(() => import("../../components/Dressing3D"), { ssr: false, loading: () => <div className="card">Memuat model 3D…</div> });

export default function AvaPage() {
  const [q, setQ] = useState("");
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState("galeri");
  const [pick, setPick] = useState({ avatar: "", outfit: "", additional: "" });

  useEffect(() => {
    const t = setTimeout(() => {
      fetch(`/api/ava?q=${encodeURIComponent(q)}`).then((r) => r.json()).then(setData).catch(() => setData({ avatars: [], total: 0, configured: true, missing: true }));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const [all, setAll] = useState(null);
  useEffect(() => { fetch("/api/ava").then((r) => r.json()).then(setAll).catch(() => {}); }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const avatars = data?.avatars || [];
  const allAvatars = all?.avatars || [];
  const apps = all?.apps || [];
  const ADD_RE = /hat|cap|ribbon|bow|wing|ear|horn|crown|tiara|glasses|mask|topi|pita|sayap|telinga|mahkota|kacamata|cat|bunny|angel|fairy|devil/i;
  const additionalOptions = useMemo(() => {
    const fromApps = apps.filter((a) => ADD_RE.test(a.name));
    return fromApps.length ? fromApps : apps;
  }, [apps]);
  const outfitOptions = apps.length ? apps : allAvatars;
  const chosen = {
    avatar: allAvatars.find((a) => String(a.id) === pick.avatar) || allAvatars[0] || null,
    outfit: outfitOptions.find((a) => String(a.id) === pick.outfit) || outfitOptions[0] || null,
    additional: pick.additional === "none" ? null : additionalOptions.find((a) => String(a.id) === pick.additional) || null,
  };
  const slot = (key, label, options, value, allowNone) => (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input mt-1.5" value={value} onChange={(e) => setPick((p) => ({ ...p, [key]: e.target.value }))}>
        {allowNone && <option value="none">Tanpa additional</option>}
        {!allowNone && options.length === 0 && <option value="">Belum ada data</option>}
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  );
  return (
    <div className="space-y-5">
      <div className="page-head">
        <p className="label">Galeri Avatar</p>
        <h1 className="page-title mt-1">Ava Toram</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">Kumpulan avatar (ava) Toram Online dari tabel <b>avatar</b> Supabase. Klik gambar untuk melihat lebih besar.</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Mode Ava">
        {[["galeri", "Galeri Avatar"], ["coba", "Coba Pakaian 3D"]].map(([m, label]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={mode === m ? "btn-brass min-h-10 px-4" : "btn min-h-10 px-4"}>{label}</button>
        ))}
      </div>

      {mode === "coba" && (
        <section className="space-y-4">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <Dressing3D avatar={chosen.avatar} outfit={chosen.outfit} additional={chosen.additional} />
            <div className="space-y-4">
              <div className="card space-y-4">
                <h2 className="font-serif text-xl font-semibold">Pilih Tampilan</h2>
                {slot("avatar", "Avatar", allAvatars, pick.avatar || String(chosen.avatar?.id || ""), false)}
                {slot("outfit", apps.length ? "Pakaian (App Preview)" : "Pakaian (dari Avatar)", outfitOptions, pick.outfit || String(chosen.outfit?.id || ""), false)}
                {slot("additional", "Additional", additionalOptions, pick.additional || "none", true)}
                <p className="text-xs leading-relaxed text-zinc-500">
                  Model karakter laki-laki dan perempuan ini dibuat sendiri di Blender (bukan aset Toram asli) dan dimuat sebagai GLB.
                  Warna model disamakan dengan foto pakaian dari database: warna dominan foto dianalisis lalu diterapkan ke
                  rambut, torso, rok/bawahan, lengan, dan aksen, tekstur torso/rok memakai foto yang sama, dan bentuk
                  (rok panjang, pelindung bahu, jubah, topi, sayap, telinga, mahkota, pita) mengikuti kategori nama pakaian/additional.
                  Gambar layer transparan per bagian tubuh tidak tersedia di database, jadi hasil akhirnya representasi, bukan tampilan persis di dalam game.
                </p>
              </div>
              {[["Avatar", chosen.avatar], ["Pakaian", chosen.outfit], ["Additional", chosen.additional]].filter(([, v]) => v).map(([label, v]) => (
                <article key={label} className="card flex items-center gap-4 !p-3">
                  {v.image && <img src={v.image} alt={v.name} className="h-16 w-16 shrink-0 rounded-lg border border-[#e0dbce] object-cover" loading="lazy" />}
                  <span className="min-w-0"><span className="label block">{label}</span><span className="block truncate font-semibold">{v.name}</span></span>
                </article>
              ))}
              {all && !all.configured && <div className="card text-zinc-700">Supabase belum dikonfigurasi, pilihan pakaian masih kosong dan model tampil dengan warna bawaan.</div>}
              {all?.configured && apps.length === 0 && <div className="card text-zinc-700">Tabel <b>appview</b> kosong/belum terbaca, jadi pilihan pakaian diambil dari gambar avatar.</div>}
            </div>
          </div>
        </section>
      )}

      {mode === "galeri" && (<>
      <input className="input sm:max-w-md" placeholder="Cari nama avatar…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari nama avatar" />

      {data && !data.configured && (
        <div className="card border-[#33506e]/40 text-zinc-700">
          Supabase belum dikonfigurasi, jadi data avatar dari tabel <b>avatar</b> belum tampil. Isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan key Supabase di <code>.env</code> (lihat .env.example), lalu restart.
        </div>
      )}
      {data?.missing && (
        <div className="card border-[#33506e]/40 text-zinc-700">
          Tabel <b>avatar</b> belum terbaca di Supabase{data.error ? <> (<code>{data.error}</code>)</> : null}. Pastikan tabelnya ada di project toramrestapi dan bisa diakses service key.
        </div>
      )}

      <p className="text-sm text-zinc-500">
        {!data ? "Memuat…" : data.configured && !data.missing
          ? `${avatars.length.toLocaleString("id-ID")} avatar${q ? ` cocok untuk “${q}” dari ${data.total.toLocaleString("id-ID")} total` : ""} • sumber: ${data.source}`
          : "Belum ada data avatar yang tampil."}
      </p>

      {data && data.configured && !data.missing && avatars.length === 0 && (
        <div className="card text-zinc-700">{q ? `Tidak ada avatar yang cocok dengan “${q}”. Coba kata kunci lain.` : "Tabel avatar masih kosong. Isi datanya di Supabase, lalu muat ulang halaman ini."}</div>
      )}

      <div className="grid items-start gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {avatars.map((a) => (
          <article key={a.id} className="card group overflow-hidden !p-0">
            <button type="button" onClick={() => a.image && setSelected(a)} className="block w-full text-left" aria-label={`Lihat ${a.name} lebih besar`}>
              {a.image ? (
                <img src={a.image} alt={a.name} loading="lazy" className="aspect-[4/3] w-full border-b border-[#e0dbce] bg-[#f4f1ea] object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
              ) : (
                <span className="flex aspect-[4/3] w-full items-center justify-center border-b border-[#e0dbce] bg-[#10161f] font-serif text-4xl font-semibold text-[#b4832f]">A.</span>
              )}
            </button>
            <div className="p-4 sm:p-5">
              <h3 className="font-serif text-lg font-semibold leading-snug">{a.name}</h3>
              {a.date && <p className="mt-1"><span className="badge">{a.date}</span></p>}
              {a.extra?.length > 0 && (
                <dl className="mt-3 space-y-1 text-sm text-zinc-600">
                  {a.extra.map((e) => (
                    <div key={e.label} className="flex gap-2"><dt className="capitalize text-zinc-400">{e.label}:</dt><dd className="whitespace-pre-wrap">{e.value}</dd></div>
                  ))}
                </dl>
              )}
            </div>
          </article>
        ))}
      </div>

      </>)}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10161f]/85 p-4 backdrop-blur-sm" onClick={() => setSelected(null)} role="dialog" aria-modal="true" aria-label={selected.name}>
          <figure className="max-h-full max-w-3xl overflow-auto rounded-2xl bg-[#fffdf8] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <img src={selected.image} alt={selected.name} className="max-h-[75vh] w-full object-contain bg-[#f4f1ea]" />
            <figcaption className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <span>
                <span className="block font-serif text-xl font-semibold">{selected.name}</span>
                {selected.date && <span className="text-sm text-zinc-500">{selected.date}</span>}
              </span>
              <button type="button" onClick={() => setSelected(null)} className="btn min-h-10 px-4">Tutup</button>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
