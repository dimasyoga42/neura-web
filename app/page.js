import Link from "next/link";
import { LOCAL_TOTAL, searchItems } from "../lib/items";
import { EVENT_CHANNELS } from "../lib/events";
import { supabaseConfigured } from "../lib/supabase";

export const dynamic = "force-dynamic";

const features = [
  { href: "/item", title: "Pencarian Item", desc: "Cari berdasarkan nama, kategori, atau filter stat seperti Critical Rate dan ATK %." },
  { href: "/boss", title: "Database Boss", desc: "Boss dari tabel bosdef Supabase: tipe, elemen, spawn, dan stat lengkap." },
  { href: "/ava", title: "Ava & Coba Pakaian", desc: "Galeri avatar Toram plus pratinjau 3D procedural: pilih avatar, pakaian, dan additional." },
  { href: "/event", title: "Event Toram", desc: "13 event dari channel Discord, embed terbaru dan terlama." },
  { href: "/dye", title: "Dye Bulan Ini", desc: "Warna dye senjata per boss bulan berjalan, lengkap dengan swatch warnanya." },
  { href: "/kalkulator", title: "Kalkulator Stat", desc: "Hitung stat karakter dari equipment, senjata, refine, dan crysta yang dipakai." },
  { href: "/build", title: "Build Komunitas", desc: "Simpan build karaktermu, bagikan lewat link, beri suka dan komentar." },
  { href: "/forum", title: "Forum", desc: "Diskusi sesama pemain: buat topik, balas, dan berbagi pengalaman." },
  { href: "/blog", title: "Blog", desc: "Tulis artikel panduan atau cerita, bisa disukai dan dikomentari pembaca." },
];

export default async function Home() {
  const { items, source } = await searchItems({ stat: "Critical Rate", min: 30, perPage: 6 });
  const stats = [
    ["Item terindeks", LOCAL_TOTAL.toLocaleString("id-ID")],
    ["Event terpantau", String(EVENT_CHANNELS.length)],
    ["Sumber data item", source],
  ];
  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="hero relative overflow-hidden rounded-2xl px-5 py-10 text-[#f4f1ea] sm:px-10 sm:py-14">
        <span aria-hidden="true" className="pointer-events-none absolute -right-4 -top-10 hidden select-none font-serif text-[13rem] font-semibold leading-none text-white/[0.045] md:block">N.</span>
        <div className="relative">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d9a94f]">— Database Toram Online · Bahasa Indonesia</p>
          <h1 className="mt-4 max-w-3xl font-serif text-[clamp(2.6rem,8vw,4.75rem)] font-semibold leading-[0.98] tracking-tight">
            Semua data Toram, <span className="italic text-[#d9a94f]">satu arsip.</span>
          </h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-zinc-300">
            Pencarian item, database boss, event, dye bulan ini, kalkulator stat, sampai build komunitas.
            {supabaseConfigured() ? "" : " Data item saat ini dari salinan lokal; isi env Supabase untuk memakai tabel item_v2."}
          </p>
          <form action="/item" method="get" className="mt-7 flex max-w-xl flex-col gap-2 min-[420px]:flex-row">
            <label className="sr-only" htmlFor="cari-item">Cari nama item</label>
            <input id="cari-item" name="q" placeholder="Cari nama item, mis. Ski Gloves…" autoComplete="off"
              className="min-h-12 flex-1 rounded-lg border border-white/20 bg-white/[0.07] px-4 text-base text-white placeholder:text-zinc-400 focus:border-[#b4832f] focus:outline-none focus:ring-[3px] focus:ring-[#b4832f]/30 sm:text-sm" />
            <button type="submit" className="btn-brass min-h-12 px-6">Cari Item</button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <Link href="/event" className="inline-flex min-h-10 items-center rounded-full border border-white/20 px-4 text-zinc-200 transition-colors hover:border-[#b4832f]/80 hover:text-white">Lihat Event</Link>
            <Link href="/kalkulator" className="inline-flex min-h-10 items-center rounded-full border border-white/20 px-4 text-zinc-200 transition-colors hover:border-[#b4832f]/80 hover:text-white">Kalkulator Stat</Link>
            <Link href="/build" className="inline-flex min-h-10 items-center rounded-full border border-white/20 px-4 text-zinc-200 transition-colors hover:border-[#b4832f]/80 hover:text-white">Build Komunitas</Link>
          </div>
          <dl className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 min-[520px]:grid-cols-3">
            {stats.map(([k, v]) => (
              <div key={k} className="bg-[#10161f]/90 px-5 py-4">
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">{k}</dt>
                <dd className="mt-1 font-serif text-2xl font-semibold capitalize text-[#f4f1ea]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-3xl font-semibold tracking-tight">Indeks Neura</h2>
          <p className="label">Sembilan fitur utama</p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {features.map((f, i) => (
            <Link key={f.href} href={f.href} className="card group relative flex min-h-40 flex-col overflow-hidden">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#33506e] transition-colors group-hover:bg-[#b4832f]" />
              <span className="font-mono text-xs font-semibold tracking-widest text-[#b4832f]">{String(i + 1).padStart(2, "0")}</span>
              <span className="mt-3 font-serif text-xl font-semibold leading-snug group-hover:text-[#33506e]">{f.title}</span>
              <span className="mt-1.5 flex-1 text-sm leading-relaxed text-zinc-600">{f.desc}</span>
              <span aria-hidden="true" className="mt-4 text-sm font-semibold text-[#33506e]">Buka <span className="inline-block transition-transform group-hover:translate-x-1">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-3xl font-semibold tracking-tight">Item Critical Rate tertinggi</h2>
          <Link href="/item" className="text-sm font-semibold text-[#33506e] underline decoration-[#b4832f]/60 underline-offset-4 hover:decoration-[#b4832f]">Semua item →</Link>
        </div>
        <div className="panel mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="bg-[#10161f] text-[#f4f1ea]">
                <th className="px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">Item</th>
                <th className="hidden px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] md:table-cell">Kategori</th>
                <th className="hidden px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] lg:table-cell">Efek</th>
                <th className="px-5 py-3 text-right font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d9a94f]">CR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e0dbce]">
              {items.map((it, i) => (
                <tr key={it.id} className={`align-top transition-colors hover:bg-[#f4f1ea] ${i % 2 ? "bg-[#f4f1ea]/50" : ""}`}>
                  <td className="px-5 py-3.5 font-semibold">{it.ItemName}</td>
                  <td className="hidden px-5 py-3.5 text-zinc-600 md:table-cell">{it.Category}</td>
                  <td className="hidden whitespace-pre-wrap px-5 py-3.5 leading-relaxed text-zinc-600 lg:table-cell">{String(it.Effects || "").split(/[;|]/).join("\n")}</td>
                  <td className="px-5 py-3.5 text-right"><span className="badge">+{it._stat}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
