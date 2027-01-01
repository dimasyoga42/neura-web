"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";

const links = [["/", "Beranda"], ["/item", "Item"], ["/boss", "Boss"], ["/event", "Event"], ["/dye", "Dye"], ["/kalkulator", "Kalkulator"]];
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
            <Link href="/admin" className="btn min-h-10 px-3.5">Admin</Link>
            <button onClick={() => signOut()} className="btn-ghost min-h-10 max-w-40 px-3.5"><span className="truncate">Keluar ({session.user?.name})</span></button>
          </>) : (
            <Link href="/login" className="btn-ghost min-h-10 px-3.5">Login Admin</Link>
          )}
        </div>
      </div>
    </header>
  );
}
