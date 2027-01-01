"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Avatar from "./Avatar";
import IkonToram from "./IkonToram";
import { IKON_NAVIGASI } from "../lib/aset-toram";

const links = [["/", "Beranda"], ["/item", "Item"], ["/boss", "Boss"], ["/skill", "Skill"], ["/ava", "Ava"], ["/event", "Event"], ["/dye", "Dye"], ["/kalkulator", "Kalkulator"], ["/build", "Build"], ["/forum", "Forum"], ["/blog", "Blog"], ["/chat", "Chat"]];

// Navigasi minimalis terang: wordmark serif, tautan teks polos,
// penanda aktif berupa garis bawah kuningan. Menu yang butuh login
// (Admin/Profil/Keluar) hanya tampil saat sudah login.
export default function Nav() {
  const { data: session } = useSession();
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-[#e6e4dc] bg-[#fcfcfa]/95 backdrop-blur">
      <div className="shell flex flex-wrap items-center gap-x-2 gap-y-1 py-3">
        <Link href="/" className="order-1 mr-auto flex items-baseline gap-2.5 font-serif text-[1.4rem] font-semibold tracking-tight text-[#1c1c1a] lg:mr-6">
          Neura<span className="-ml-2 text-[#a97a2f]">.</span>
          <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400 xl:inline">Database Toram</span>
        </Link>
        <nav aria-label="Utama" className="no-scrollbar order-3 -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 lg:order-2 lg:mx-0 lg:w-auto lg:overflow-visible lg:px-0">
          {links.map(([href, label]) => {
            const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-sm transition-colors ${active ? "border-[#a97a2f] font-semibold text-[#1c1c1a]" : "border-transparent text-zinc-500 hover:text-[#1c1c1a]"}`}>
                <IkonToram peta={IKON_NAVIGASI} kunci={href} ukuran={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="order-2 ml-auto flex items-center gap-2 text-sm lg:order-3">
          {session ? (<>
            {session.user?.role === "admin" && <Link href="/admin" className="btn-ghost min-h-10 px-3.5">Admin</Link>}
            <Link href="/profil" title="Profil saya" className="inline-flex min-h-10 max-w-44 items-center gap-2 rounded-md px-2 font-medium text-[#1c1c1a] transition-colors hover:text-[#a97a2f]">
              <Avatar name={session.user?.name} src={session.user?.image} size={28} />
              <span className="truncate">{session.user?.name}</span>
            </Link>
            <button onClick={() => signOut()} className="inline-flex min-h-10 items-center rounded-md px-2.5 font-medium text-zinc-500 transition-colors hover:text-[#1c1c1a]">Keluar</button>
          </>) : (
            <Link href="/login" className="btn min-h-10 px-4">Login</Link>
          )}
        </div>
      </div>
    </header>
  );
}
