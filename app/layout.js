import "./globals.css";
import Link from "next/link";
import { Fraunces, Inter } from "next/font/google";
import Nav from "../components/Nav";
import Providers from "../components/Providers";

const display = Fraunces({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });
const ui = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-ui", display: "swap" });

export const metadata = { title: "Neura — Database Toram Online", description: "Pencarian item, boss, event, dan dye Toram Online berbahasa Indonesia." };
export const viewport = { width: "device-width", initialScale: 1 };

const footLinks = [["/item", "Item"], ["/boss", "Boss"], ["/skill", "Skill"], ["/ava", "Ava"], ["/event", "Event"], ["/dye", "Dye"], ["/kalkulator", "Kalkulator"], ["/build", "Build"], ["/forum", "Forum"], ["/blog", "Blog"], ["/chat", "Chat"], ["/pengembang", "API Publik"]];

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${display.variable} ${ui.variable}`}>
      <body>
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Nav />
            <main className="shell flex-1 py-8 sm:py-10 lg:py-12">{children}</main>
            <footer className="border-t border-[#e6e4dc] text-zinc-500">
              <div className="shell py-10">
                <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-serif text-2xl font-semibold tracking-tight text-[#1c1c1a]">Neura<span className="text-[#a97a2f]">.</span></p>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed">Arsip data Toram Online berbahasa Indonesia: item, boss, event, dye, kalkulator stat, dan komunitas build.</p>
                  </div>
                  <nav aria-label="Kaki halaman" className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm sm:grid-cols-4 md:pt-2">
                    {footLinks.map(([href, label]) => (
                      <Link key={href} href={href} className="transition-colors hover:text-[#1c1c1a]">{label}</Link>
                    ))}
                  </nav>
                </div>
                <div className="mt-8 space-y-1.5 border-t border-[#e6e4dc] pt-5 text-xs leading-relaxed text-zinc-500">
                  <p>
                    Neura adalah fan wiki tidak resmi dan tidak berafiliasi dengan ASOBIMO, Inc.
                    Toram Online © ASOBIMO, Inc. — (C) ASOBIMO,INC. All rights reserved.
                  </p>
                  <p>
                    Data &amp; gambar appearance item: Coryn Club · Icon kategori &amp; skill: Raffy Club ·
                    Data dye: tanaka0.work · Event: API Neura ·{" "}
                    <Link href="/pengembang" className="underline underline-offset-2 hover:text-[#1c1c1a]">API Publik</Link>
                  </p>
                  <p>Pemilik hak dapat meminta penghapusan materi melalui kontak admin.</p>
                </div>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
