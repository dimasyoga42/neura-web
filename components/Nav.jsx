"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Avatar from "./Avatar";

const links = [["/", "Beranda"], ["/item", "Item"], ["/boss", "Boss"], ["/ava", "Ava"], ["/event", "Event"], ["/dye", "Dye"], ["/kalkulator", "Kalkulator"], ["/build", "Build"], ["/forum", "Forum"], ["/blog", "Blog"]];
export default function Nav() {
  const { data: session } = useSession();
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-black/40 bg-[#10161f]/97 shadow-[0_6px_24px_rgba(16,22,31,0.25)] backdrop-blur">
      <div className="shell flex flex-wrap items-center gap-x-2 gap-y-2 py-3">
        <Link href="/" className="order-1 mr-auto flex items-baseline gap-2.5 font-serif text-[1.45rem] font-semibold tracking-tight text-[#f4f1ea] lg:mr-5">
          Neura<span className="-ml-2.5 text-[#b4832f]">.</span>
          <span className="hidden font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400 xl:inline">Database Toram</span>
        </Link>
        <nav aria-label="Utama" className="no-scrollbar order-3 -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 lg:order-2 lg:mx-0 lg:w-auto lg:overflow-visible lg:px-0">
          {links.map(([href, label]) => {
            const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-sm transition-colors ${active ? "bg-[#b4832f] font-semibold text-white shadow-[0_2px_10px_rgba(180,131,47,0.45)]" : "text-zinc-300 hover:bg-white/10 hover:text-white"}`}>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="order-2 ml-auto flex items-center gap-2 text-sm lg:order-3">
          {session ? (<>
            {session.user?.role === "admin" && <Link href="/admin" className="btn min-h-10 px-3.5">Admin</Link>}
            <Link href="/profil" title="Profil saya" className="inline-flex min-h-10 max-w-44 items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-2.5 font-medium text-[#f4f1ea] transition-colors hover:border-[#b4832f]/70 hover:bg-white/10">
              <Avatar name={session.user?.name} src={session.user?.image} size={28} />
              <span className="truncate">{session.user?.name}</span>
            </Link>
            <button onClick={() => signOut()} className="inline-flex min-h-10 items-center rounded-lg border border-white/20 px-3.5 font-medium text-zinc-200 transition-colors hover:border-[#b4832f]/70 hover:text-white">Keluar</button>
          </>) : (
            <Link href="/login" className="btn-brass min-h-10 px-4">Login</Link>
          )}
        </div>
      </div>
    </header>
  );
}
