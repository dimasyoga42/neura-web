import "./globals.css";
import Nav from "../components/Nav";
import Providers from "../components/Providers";

export const metadata = { title: "Neura — Database Toram Online", description: "Pencarian item, boss, event, dan dye Toram Online berbahasa Indonesia." };
export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Nav />
            <main className="shell flex-1 py-6 sm:py-8 lg:py-10">{children}</main>
            <footer className="border-t border-[#dddad2] bg-[#fffefb]/60">
              <div className="shell flex flex-col gap-2 py-6 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
                <p><span className="font-serif font-semibold text-[#17191c]">Neura.</span> Arsip data Toram Online.</p>
                <p>Item: Supabase / Coryn Club · Dye: tanaka0.work · Event: API Neura</p>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
