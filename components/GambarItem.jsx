"use client";
import { useEffect, useState } from "react";
import { gambarItemUrl, ikonUrl, IKON_KATEGORI, IKON_UI } from "../lib/aset-toram";

// Gambar item Toram dengan fallback rapi.
//
// Urutan sumber: gambar item per id Coryn (bila pola URL sudah
// terverifikasi di lib/aset-toram.js) -> icon kategori (bila sudah diisi)
// -> inisial nama/kategori dalam bingkai arsip. URL yang gagal dimuat
// (onError) otomatis turun ke fallback, jadi tidak pernah ada gambar rusak.
// Ukuran tetap (persegi) supaya daftar item tidak bergeser saat gambar
// termuat; lazy loading dan alt Bahasa Indonesia selalu dipakai.
export default function GambarItem({
  item = null,
  id = null,
  nama = "",
  kategori = "",
  ukuran = 48,
  className = "",
}) {
  const namaItem = nama || item?.ItemName || "";
  const kategoriItem = kategori || item?.Category || "";
  const srcItem = gambarItemUrl(item || id);
  const srcKategori = ikonUrl(IKON_KATEGORI, kategoriItem) || IKON_UI.item;
  const [gagal, setGagal] = useState(false);

  // Item berganti (mis. hasil pencarian berubah) -> coba muat lagi.
  useEffect(() => setGagal(false), [srcItem, srcKategori]);

  const src = !gagal ? srcItem || srcKategori : null;
  const alt = namaItem ? `Icon kategori ${kategoriItem || "item"} untuk ${namaItem}` : "Icon item";
  const style = { width: ukuran, height: ukuran };

  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        width={ukuran}
        height={ukuran}
        style={style}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setGagal(true)}
        className={`shrink-0 rounded-lg border border-[#e6e4dc] bg-[#f7f6f2] object-contain p-1 ${className}`}
      />
    );
  }

  const inisial = (kategoriItem || namaItem || "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      role="img"
      aria-label={alt}
      title={kategoriItem || namaItem || undefined}
      style={style}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-[#e6e4dc] bg-[#f7f6f2] font-serif font-semibold text-[#a97a2f] ${ukuran >= 56 ? "text-xl" : "text-base"} ${className}`}
    >
      {inisial}
    </span>
  );
}
