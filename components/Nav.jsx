"use client";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

const links = [["/", "Beranda"], ["/item", "Item"], ["/boss", "Boss"], ["/event", "Event"], ["/dye", "Dye"]];
export default function Nav() {
  const { data: session } = useSession();
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0b1020]/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link href="/" className="mr-3 text-lg font-extrabold tracking-tight">⚔️ Neura<span className="text-amber-300">.</span></Link>
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-lg px-3 py-1.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">{label}</Link>
        ))}
        <div className="ml-auto flex items-center gap-2 text-sm">
          {session ? (<>
            <Link href="/admin" className="rounded-lg bg-amber-400 px-3 py-1.5 font-semibold text-slate-900">Admin</Link>
            <button onClick={() => signOut()} className="rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10">Keluar ({session.user?.name})</button>
          </>) : (
            <Link href="/login" className="rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10">Login Admin</Link>
          )}
        </div>
      </div>
    </header>
  );
}
