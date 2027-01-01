import "./globals.css";
import Link from "next/link";
import { Fraunces, Inter } from "next/font/google";
import Nav from "../components/Nav";
import Providers from "../components/Providers";

const display = Fraunces({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });
const ui = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-ui", display: "swap" });

export const metadata = { title: "Neura — Database Toram Online", description: "Pencarian item, boss, event, dan dye Toram Online berbahasa Indonesia." };
export const viewport = { width: "device-width", initialScale: 1 };

const footLinks = [["/item", "Item"], ["/boss", "Boss"], ["/ava", "Ava"], ["/event", "Event"], ["/dye", "Dye"], ["/kalkulator", "Kalkulator"], ["/build", "Build"], ["/forum", "Forum"], ["/blog", "Blog"]];

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${display.variable} ${ui.variable}`}>
      <body>
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Nav />
            <main className="shell flex-1 py-6 sm:py-8 lg:py-10">{children}</main>
            <footer className="bg-[#10161f] text-zinc-400">
              <div className="shell py-10">
                <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-serif text-3xl font-semibold tracking-tight text-[#f4f1ea]">Neura<span className="text-[#b4832f]">.</span></p>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed">Arsip data Toram Online berbahasa Indonesia: item, boss, event, dye, kalkulator stat, dan komunitas build.</p>
                  </div>
                  <nav aria-label="Kaki halaman" className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm sm:grid-cols-4 md:pt-2">
                    {footLinks.map(([href, label]) => (
                      <Link key={href} href={href} className="transition-colors hover:text-[#f4f1ea]">{label}</Link>
                    ))}
                  </nav>
                </div>
                <div className="mt-8 flex flex-col gap-1.5 border-t border-white/10 pt-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
                  <p>Item: Supabase / Coryn Club · Dye: tanaka0.work · Event: API Neura</p>
                  <p>Neura bukan situs resmi Asobimo.</p>
                </div>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
