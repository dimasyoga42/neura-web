import Link from "next/link";
import { LOCAL_TOTAL, searchItems } from "../lib/items";
import { EVENT_CHANNELS } from "../lib/events";
import { supabaseConfigured } from "../lib/supabase";

export const dynamic = "force-dynamic";

const features = [
  { href: "/item", icon: "🎒", title: "Pencarian Item", desc: "Cari item berdasarkan nama, kategori, atau filter stat seperti Critical Rate dan ATK %." },
  { href: "/boss", icon: "👹", title: "Database Boss", desc: "Boss dari tabel bosdef Supabase: tipe, elemen, spawn, dan stat lengkap." },
  { href: "/event", icon: "🎉", title: "Event Toram", desc: "13 event dari channel Discord: embed terbaru dan terlama, rapi enak dibaca." },
  { href: "/dye", icon: "🎨", title: "Dye Bulan Ini", desc: "Warna dye senjata per boss bulan berjalan, lengkap dengan swatch warnanya." },
];

export default async function Home() {
  const { items, source } = await searchItems({ stat: "Critical Rate", min: 30, perPage: 6 });
  return (
    <div className="space-y-10">
      <section className="py-8 text-center">
        <p className="badge">Database Toram Online • Bahasa Indonesia</p>
        <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
          Semua kebutuhan <span className="text-amber-300">Toram Online</span> dalam satu web
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-slate-300">
          {LOCAL_TOTAL.toLocaleString("id-ID")} item siap dicari, {EVENT_CHANNELS.length} event terpantau, dye bulan ini, dan database boss.
          Sumber data item saat ini: <b className="text-teal-200">{source}</b>{supabaseConfigured() ? "" : " (isi env Supabase untuk memakai tabel item_v2)"}.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/item" className="btn">🎒 Cari Item</Link>
          <Link href="/event" className="btn-ghost">🎉 Lihat Event</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f) => (
          <Link key={f.href} href={f.href} className="card block">
            <div className="text-3xl">{f.icon}</div>
            <h2 className="mt-2 font-bold">{f.title}</h2>
            <p className="mt-1 text-sm text-slate-300">{f.desc}</p>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="text-xl font-bold">🔥 Item Critical Rate tertinggi</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <div key={it.id} className="card">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{it.ItemName}</h3>
                <span className="badge">CR +{it._stat}</span>
              </div>
              <p className="mt-1 text-sm text-slate-400">{it.Category}</p>
              <pre className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{String(it.Effects || "").split(/[;|]/).join("\n")}</pre>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
