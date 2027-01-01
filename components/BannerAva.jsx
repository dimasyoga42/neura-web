"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

// Banner Avatar Chest di atas beranda: gambar lebar rasio 25:8
// (ukuran asli banner Toram 1000x320) dengan caption tipografi rapi.
// Lebih dari satu banner -> bergeser otomatis pelan, berhenti saat
// hover/fokus, dan tidak bergerak sama sekali bila pengguna memilih
// prefers-reduced-motion. Tanpa gradien/glow/emoji.
export default function BannerAva({ banners }) {
  const [aktif, setAktif] = useState(0);
  const [berhenti, setBerhenti] = useState(false);
  const jumlah = banners.length;
  const timer = useRef(null);

  const pindah = useCallback(
    (arah) => setAktif((i) => (i + arah + jumlah) % jumlah),
    [jumlah]
  );

  useEffect(() => {
    if (jumlah < 2 || berhenti) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = setInterval(() => pindah(1), 6000);
    return () => clearInterval(timer.current);
  }, [jumlah, berhenti, pindah]);

  if (!jumlah) return null;
  const banner = banners[aktif];

  return (
    <section
      aria-label="Banner Avatar Chest"
      aria-roledescription="carousel"
      onMouseEnter={() => setBerhenti(true)}
      onMouseLeave={() => setBerhenti(false)}
      onFocus={() => setBerhenti(true)}
      onBlur={() => setBerhenti(false)}
    >
      <div className="relative aspect-[25/8] w-full overflow-hidden rounded-lg border border-[#e6e4dc] bg-[#f4f3ef]">
        {banners.map((b, i) => (
          <Image
            key={b.gambar}
            src={b.gambar}
            alt={`Banner Avatar Chest ${b.judul}`}
            fill
            sizes="(max-width: 1152px) 100vw, 1152px"
            priority={i === 0}
            loading={i === 0 ? undefined : "lazy"}
            referrerPolicy="no-referrer"
            aria-hidden={i !== aktif}
            className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${
              i === aktif ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-[#e6e4dc] pb-4">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="label">Avatar Chest</span>
          <span className="font-serif text-lg font-semibold leading-snug">{banner.judul}</span>
          {banner.tanggal ? (
            <span className="text-sm text-zinc-500">{banner.tanggal}</span>
          ) : null}
        </p>
        {jumlah > 1 ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih banner">
              {banners.map((b, i) => (
                <button
                  key={b.gambar}
                  type="button"
                  role="tab"
                  aria-selected={i === aktif}
                  aria-label={`Banner ${b.judul}`}
                  onClick={() => setAktif(i)}
                  className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${
                    i === aktif ? "w-6 bg-[#a97a2f]" : "w-1.5 bg-[#d8d5cb] hover:bg-zinc-400"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1 text-zinc-500">
              <button
                type="button"
                aria-label="Banner sebelumnya"
                onClick={() => pindah(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e6e4dc] bg-white text-base leading-none transition-colors hover:border-[#a97a2f] hover:text-[#a97a2f]"
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Banner berikutnya"
                onClick={() => pindah(1)}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e6e4dc] bg-white text-base leading-none transition-colors hover:border-[#a97a2f] hover:text-[#a97a2f]"
              >
                →
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
