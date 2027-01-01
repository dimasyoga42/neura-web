"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Avatar from "./Avatar";

const links = [["/", "Beranda"], ["/item", "Item"], ["/boss", "Boss"], ["/event", "Event"], ["/dye", "Dye"], ["/kalkulator", "Kalkulator"], ["/build", "Build"], ["/forum", "Forum"], ["/blog", "Blog"]];
export default function Nav() {
  const { data: session } = useSession();
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-[#dddad2] bg-[#f3f2ee]/95 backdrop-blur">
      <div className="shell flex flex-wrap items-center gap-x-2 gap-y-2 py-3">
        <Link href="/" className="order-1 mr-auto flex items-baseline gap-2 font-serif text-[1.35rem] font-semibold tracking-tight text-[#17191c] lg:mr-5">
          Neura<span className="-ml-2 text-[#364f6a]">.</span>
          <span className="label hidden xl:inline">Database Toram</span>
        </Link>
        <nav aria-label="Utama" className="no-scrollbar order-3 -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 lg:order-2 lg:mx-0 lg:w-auto lg:overflow-visible lg:px-0">
          {links.map(([href, label]) => {
            const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-sm transition-colors ${active ? "bg-[#364f6a] font-semibold text-white" : "text-zinc-600 hover:bg-[#fffefb] hover:text-[#364f6a]"}`}>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="order-2 ml-auto flex items-center gap-2 text-sm lg:order-3">
          {session ? (<>
            {session.user?.role === "admin" && <Link href="/admin" className="btn min-h-10 px-3.5">Admin</Link>}
            <Link href="/profil" title="Profil saya" className="btn-ghost min-h-10 max-w-44 gap-2 px-2.5">
              <Avatar name={session.user?.name} src={session.user?.image} size={28} />
              <span className="truncate">{session.user?.name}</span>
            </Link>
            <button onClick={() => signOut()} className="btn-ghost min-h-10 px-3.5">Keluar</button>
          </>) : (
            <Link href="/login" className="btn-ghost min-h-10 px-3.5">Login</Link>
          )}
        </div>
      </div>
    </header>
  );
}
