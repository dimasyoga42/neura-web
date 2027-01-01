import Link from "next/link";
import { LOCAL_TOTAL, searchItems } from "../lib/items";
import { EVENT_CHANNELS } from "../lib/events";
import { supabaseConfigured } from "../lib/supabase";

export const dynamic = "force-dynamic";

const features = [
  { href: "/item", title: "Pencarian Item", desc: "Cari berdasarkan nama, kategori, atau filter stat seperti Critical Rate dan ATK %." },
  { href: "/boss", title: "Database Boss", desc: "Boss dari tabel bosdef Supabase: tipe, elemen, spawn, dan stat lengkap." },
  { href: "/event", title: "Event Toram", desc: "13 event dari channel Discord, embed terbaru dan terlama." },
  { href: "/dye", title: "Dye Bulan Ini", desc: "Warna dye senjata per boss bulan berjalan, lengkap dengan swatch warnanya." },
];

export default async function Home() {
  const { items, source } = await searchItems({ stat: "Critical Rate", min: 30, perPage: 6 });
  const stats = [
    ["Item terindeks", LOCAL_TOTAL.toLocaleString("id-ID")],
    ["Event terpantau", String(EVENT_CHANNELS.length)],
    ["Sumber data item", source],
  ];
  return (
    <div className="space-y-10">
      <section className="border-b border-[#dddad2] pb-8 pt-2">
        <p className="label">Database Toram Online — Bahasa Indonesia</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Neura</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-zinc-600">
          Arsip data Toram Online: pencarian item, database boss, event, dan dye bulan ini.
          {supabaseConfigured() ? "" : " Data item saat ini dari salinan lokal; isi env Supabase untuk memakai tabel item_v2."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/item" className="btn">Cari Item</Link>
          <Link href="/event" className="btn-ghost">Lihat Event</Link>
        </div>
        <dl className="mt-8 grid grid-cols-1 divide-y divide-[#dddad2] border-y border-[#dddad2] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {stats.map(([k, v]) => (
            <div key={k} className="px-1 py-3 sm:px-4 sm:first:pl-1">
              <dt className="label">{k}</dt>
              <dd className="mt-1 font-serif text-xl font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="label">Indeks</h2>
        <div className="mt-2 border-t border-[#dddad2]">
          {features.map((f) => (
            <Link key={f.href} href={f.href} className="group grid gap-1 border-b border-[#dddad2] py-4 sm:grid-cols-[220px_1fr_auto] sm:items-baseline sm:gap-6">
              <span className="font-serif text-lg font-semibold group-hover:text-[#364f6a]">{f.title}</span>
              <span className="text-sm leading-relaxed text-zinc-600">{f.desc}</span>
              <span aria-hidden="true" className="hidden text-[#364f6a] sm:block">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold tracking-tight">Item Critical Rate tertinggi</h2>
          <Link href="/item" className="text-sm font-medium text-[#364f6a] underline underline-offset-4">Semua item</Link>
        </div>
        <div className="mt-4 overflow-x-auto rounded-md border border-[#dddad2] bg-[#fffefb]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#dddad2] bg-[#f3f2ee]">
                <th className="label px-4 py-2.5 font-medium">Item</th>
                <th className="label px-4 py-2.5 font-medium">Kategori</th>
                <th className="label px-4 py-2.5 font-medium">Efek</th>
                <th className="label px-4 py-2.5 text-right font-medium">CR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dddad2]">
              {items.map((it) => (
                <tr key={it.id} className="align-top hover:bg-[#f3f2ee]/70">
                  <td className="px-4 py-3 font-medium">{it.ItemName}</td>
                  <td className="px-4 py-3 text-zinc-600">{it.Category}</td>
                  <td className="whitespace-pre-wrap px-4 py-3 leading-relaxed text-zinc-600">{String(it.Effects || "").split(/[;|]/).join("\n")}</td>
                  <td className="px-4 py-3 text-right font-mono font-medium text-[#364f6a]">+{it._stat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
