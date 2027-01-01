import Link from "next/link";
import { LOCAL_TOTAL, searchItems } from "../lib/items";
import { EVENT_CHANNELS } from "../lib/events";
import { supabaseConfigured } from "../lib/supabase";
import GambarItem from "../components/GambarItem";
import BannerAva from "../components/BannerAva";
import TickerBerita from "../components/TickerBerita";
import { ambilBannerAva } from "../lib/banner-ava";
import { ambilBeritaToram } from "../lib/berita-toram";

export const dynamic = "force-dynamic";

const features = [
  { href: "/item", title: "Pencarian Item", desc: "Cari berdasarkan nama, kategori, atau filter stat seperti Critical Rate dan ATK %." },
  { href: "/boss", title: "Database Boss", desc: "Boss dari tabel bosdef Supabase: tipe, elemen, spawn, dan stat lengkap." },
  { href: "/skill", title: "Database Skill", desc: "503 skill dari 36 skill tree: icon, tier, MP cost, elemen, dan deskripsi tiap skill." },
  { href: "/ava", title: "Ava & Coba Pakaian", desc: "Galeri avatar Toram plus pratinjau 3D procedural: pilih avatar, pakaian, dan additional." },
  { href: "/event", title: "Event Toram", desc: "13 event dari channel Discord, embed terbaru dan terlama." },
  { href: "/dye", title: "Dye Bulan Ini", desc: "Warna dye senjata per boss bulan berjalan, lengkap dengan swatch warnanya." },
  { href: "/kalkulator", title: "Kalkulator Stat", desc: "Hitung stat karakter dari equipment, senjata, refine, dan crysta yang dipakai." },
  { href: "/build", title: "Build Komunitas", desc: "Simpan build karaktermu, bagikan lewat link, beri suka dan komentar." },
  { href: "/forum", title: "Forum", desc: "Diskusi sesama pemain: buat topik, balas, dan berbagi pengalaman." },
  { href: "/blog", title: "Blog", desc: "Tulis artikel panduan atau cerita, bisa disukai dan dikomentari pembaca." },
];

export default async function Home() {
  const [{ items, source }, banners, berita] = await Promise.all([
    searchItems({ stat: "Critical Rate", min: 30, perPage: 6 }),
    ambilBannerAva(),
    ambilBeritaToram(),
  ]);
  const stats = [
    ["Item terindeks", LOCAL_TOTAL.toLocaleString("id-ID")],
    ["Event terpantau", String(EVENT_CHANNELS.length)],
    ["Sumber data item", source],
  ];
  return (
    <div className="space-y-14 sm:space-y-20">
      {banners.length || berita.length ? (
        <div className="pt-2 sm:pt-6">
          {berita.length ? <TickerBerita berita={berita.slice(0, 8)} /> : null}
          {banners.length ? (
            <div className={berita.length ? "mt-6" : ""}>
              <BannerAva banners={banners} />
            </div>
          ) : null}
        </div>
      ) : null}

      {berita.length ? (
        <section aria-label="Berita resmi Toram Online">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">Berita Resmi Toram</h2>
            <a
              href="https://en.toram.jp/information/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-[#44443f] underline decoration-[#a97a2f]/60 underline-offset-4 hover:decoration-[#a97a2f]"
            >
              Semua berita →
            </a>
          </div>
          <div className="mt-2 grid sm:grid-cols-2 sm:gap-x-10">
            {berita.slice(0, 8).map((b) => (
              <a
                key={b.url}
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group border-t border-[#e6e4dc] py-4"
              >
                <span className="label">
                  {b.tanggal}
                  {b.kategori ? ` · ${b.kategori}` : ""}
                </span>
                <span className="mt-1 block font-serif text-base font-semibold leading-snug group-hover:text-[#a97a2f]">
                  {b.judul}
                </span>
              </a>
            ))}
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            Sumber: Toram Online resmi (ASOBIMO). Klik judul untuk membaca artikel aslinya.
          </p>
        </section>
      ) : null}

      <section className={banners.length || berita.length ? "" : "pt-2 sm:pt-6"}>
        <p className="label">Database Toram Online · Bahasa Indonesia</p>
        <h1 className="mt-3 max-w-2xl font-serif text-[clamp(2.25rem,6vw,3.75rem)] font-semibold leading-[1.05] tracking-tight">
          Semua data Toram, <span className="italic text-[#a97a2f]">satu arsip.</span>
        </h1>
        <p className="mt-4 max-w-xl leading-relaxed text-zinc-600">
          Pencarian item, database boss, event, dye bulan ini, kalkulator stat, sampai build komunitas.
          {supabaseConfigured() ? "" : " Data item saat ini dari salinan lokal; isi env Supabase untuk memakai tabel item_v2."}
        </p>
        <form action="/item" method="get" className="mt-7 flex max-w-xl flex-col gap-2 min-[420px]:flex-row">
          <label className="sr-only" htmlFor="cari-item">Cari nama item</label>
          <input id="cari-item" name="q" placeholder="Cari nama item, mis. Ski Gloves…" autoComplete="off" className="input min-h-12 flex-1" />
          <button type="submit" className="btn min-h-12 px-6">Cari Item</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href="/event" className="font-medium text-zinc-600 underline decoration-[#d8d5cb] underline-offset-4 transition-colors hover:text-[#1c1c1a] hover:decoration-[#a97a2f]">Lihat Event</Link>
          <Link href="/kalkulator" className="font-medium text-zinc-600 underline decoration-[#d8d5cb] underline-offset-4 transition-colors hover:text-[#1c1c1a] hover:decoration-[#a97a2f]">Kalkulator Stat</Link>
          <Link href="/build" className="font-medium text-zinc-600 underline decoration-[#d8d5cb] underline-offset-4 transition-colors hover:text-[#1c1c1a] hover:decoration-[#a97a2f]">Build Komunitas</Link>
        </div>
        <dl className="mt-10 grid grid-cols-1 gap-6 border-y border-[#e6e4dc] py-6 min-[520px]:grid-cols-3">
          {stats.map(([k, v]) => (
            <div key={k}>
              <dt className="label">{k}</dt>
              <dd className="mt-1 font-serif text-2xl font-semibold capitalize">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">Indeks Neura</h2>
          <p className="label">Sembilan fitur utama</p>
        </div>
        <div className="mt-2 grid sm:grid-cols-2 sm:gap-x-10 xl:grid-cols-3">
          {features.map((f, i) => (
            <Link key={f.href} href={f.href} className="group border-t border-[#e6e4dc] py-5">
              <span className="flex items-baseline gap-3">
                <span className="text-xs font-semibold tracking-widest text-zinc-400">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-serif text-lg font-semibold leading-snug group-hover:text-[#a97a2f]">{f.title}</span>
              </span>
              <span className="mt-1.5 block pl-8 text-sm leading-relaxed text-zinc-600">{f.desc}</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">Item Critical Rate tertinggi</h2>
          <Link href="/item" className="text-sm font-semibold text-[#44443f] underline decoration-[#a97a2f]/60 underline-offset-4 hover:decoration-[#a97a2f]">Semua item →</Link>
        </div>
        <div className="mt-5 overflow-x-auto border-y border-[#e6e4dc]">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#e6e4dc] text-zinc-500">
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em]">Item</th>
                <th className="hidden px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] md:table-cell">Kategori</th>
                <th className="hidden px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] lg:table-cell">Efek</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.14em]">CR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e4dc]">
              {items.map((it, i) => (
                <tr key={it.id} className={`align-top transition-colors hover:bg-[#f7f6f2] ${i % 2 ? "bg-[#f7f6f2]/50" : ""}`}>
                  <td className="px-4 py-3.5 font-semibold">
                    <span className="flex items-center gap-3">
                      <GambarItem item={it} ukuran={40} />
                      <span>{it.ItemName}</span>
                    </span>
                  </td>
                  <td className="hidden px-4 py-3.5 text-zinc-600 md:table-cell">{it.Category}</td>
                  <td className="hidden whitespace-pre-wrap px-4 py-3.5 leading-relaxed text-zinc-600 lg:table-cell">{String(it.Effects || "").split(/[;|]/).join("\n")}</td>
                  <td className="px-4 py-3.5 text-right"><span className="badge">+{it._stat}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
