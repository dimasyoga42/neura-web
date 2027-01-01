"use client";
import { useEffect, useState } from "react";
import { ikonUrl } from "../lib/aset-toram";

// Icon Toram kecil (kategori/slot/stat/elemen/navigasi/skill) dari registri
// lib/aset-toram.js. Bila URL icon belum diisi (pola belum terverifikasi)
// atau gagal dimuat, komponen tidak menampilkan apa-apa: bagian tanpa data
// dikosongkan, tanpa placeholder dan tanpa gambar rusak. Label teks di
// sampingnya tetap menjadi penanda utama, jadi icon bersifat dekoratif
// (alt kosong, aria-hidden) kecuali pemanggil memberi alt sendiri.
export default function IkonToram({ peta, kunci, ukuran = 20, alt = "", className = "" }) {
  const src = ikonUrl(peta, kunci);
  const [gagal, setGagal] = useState(false);

  useEffect(() => setGagal(false), [src]);

  if (!src || gagal) return null;
  return (
    <img
      src={src}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={ukuran}
      height={ukuran}
      style={{ width: ukuran, height: ukuran }}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setGagal(true)}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}
