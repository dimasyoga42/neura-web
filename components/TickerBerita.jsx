"use client";

// Running text berita resmi Toram: strip tipis hairline di atas banner.
// Judul berjalan horizontal dan berputar mulus (daftar digandakan,
// animasi geser -50%), berhenti saat hover/fokus supaya bisa diklik,
// dan diam (bisa digeser manual) bila prefers-reduced-motion.
// Tiap judul membuka artikel resmi di tab baru.
export default function TickerBerita({ berita }) {
  if (!berita.length) return null;
  const putaran = [...berita, ...berita];
  return (
    <div
      className="ticker flex items-stretch overflow-hidden border-y border-[#e6e4dc]"
      aria-label="Berita resmi Toram terbaru"
    >
      <span className="label z-10 flex shrink-0 items-center border-r border-[#e6e4dc] bg-[#fcfcfa] py-2 pr-3 text-[#a97a2f]">
        Berita resmi
      </span>
      <div className="ticker-viewport relative flex-1 overflow-hidden">
        <div
          className="ticker-track flex w-max items-center"
          style={{ animationDuration: `${Math.max(30, berita.length * 7)}s` }}
        >
          {putaran.map((b, i) => (
            <a
              key={`${b.url}-${i}`}
              href={b.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-hidden={i >= berita.length}
              tabIndex={i >= berita.length ? -1 : undefined}
              className="flex shrink-0 items-baseline gap-2 whitespace-nowrap px-4 py-2 text-sm text-zinc-700 transition-colors hover:text-[#a97a2f]"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                {b.tanggal}
              </span>
              <span className="font-medium">{b.judul}</span>
              <span aria-hidden="true" className="pl-2 text-[#a97a2f]">·</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
