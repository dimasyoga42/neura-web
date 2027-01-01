"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";

const links = [["/", "Beranda"], ["/item", "Item"], ["/boss", "Boss"], ["/event", "Event"], ["/dye", "Dye"]];
export default function Nav() {
  const { data: session } = useSession();
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-[#dddad2] bg-[#f3f2ee]/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-3">
        <Link href="/" className="mr-4 font-serif text-xl font-semibold tracking-tight text-[#17191c]">
          Neura<span className="text-[#364f6a]">.</span>
        </Link>
        {links.map(([href, label]) => {
          const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`rounded px-3 py-1.5 text-sm transition-colors hover:text-[#364f6a] ${active ? "font-semibold text-[#364f6a] underline decoration-[#364f6a] underline-offset-4" : "text-zinc-600"}`}
            >
              {label}
            </Link>
          );
        })}
        <div className="ml-auto flex items-center gap-2 text-sm">
          {session ? (<>
            <Link href="/admin" className="rounded bg-[#364f6a] px-3 py-1.5 font-medium text-white hover:bg-[#2b4057]">Admin</Link>
            <button onClick={() => signOut()} className="rounded border border-[#cfcbc2] bg-[#fffefb] px-3 py-1.5 text-zinc-700 hover:border-[#364f6a]/60 hover:text-[#364f6a]">Keluar ({session.user?.name})</button>
          </>) : (
            <Link href="/login" className="rounded border border-[#cfcbc2] bg-[#fffefb] px-3 py-1.5 text-zinc-700 hover:border-[#364f6a]/60 hover:text-[#364f6a]">Login Admin</Link>
          )}
        </div>
      </div>
    </header>
  );
}
