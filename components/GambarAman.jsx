"use client";
import { useEffect, useState } from "react";

// Gambar eksternal (boss, event, ava, sampul blog) yang tidak pernah
// tampil sebagai gambar rusak: bila src kosong atau gagal dimuat,
// tampilkan `fallback` dari pemanggil, atau tidak menampilkan apa-apa
// bila fallback tidak diberikan.
export default function GambarAman({ src, alt = "", className = "", fallback = null }) {
  const [gagal, setGagal] = useState(false);

  useEffect(() => setGagal(false), [src]);

  if (!src || gagal) return fallback;
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setGagal(true)}
      className={className}
    />
  );
}
