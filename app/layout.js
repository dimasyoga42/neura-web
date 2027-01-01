import "./globals.css";
import Nav from "../components/Nav";
import Providers from "../components/Providers";

export const metadata = { title: "Neura — Database Toram Online", description: "Pencarian item, boss, event, dan dye Toram Online berbahasa Indonesia." };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <Providers>
          <Nav />
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
          <footer className="border-t border-[#dddad2] py-6 text-center text-sm text-zinc-500">
            Neura • Data item: Supabase toramrestapi / scraping Coryn Club • Dye: tanaka0.work • Event: API Neura
          </footer>
        </Providers>
      </body>
    </html>
  );
}
