import { ELEMEN, kunciElemen } from "../lib/aset-toram";

// Badge elemen Toram: titik warna CSS + label Bahasa Indonesia
// (tidak ada icon elemen terverifikasi). Nilai tak dikenal ditampilkan
// apa adanya sebagai badge netral; nilai kosong tidak menampilkan apa-apa.
export default function BadgeElemen({ elemen, className = "" }) {
  const kunci = kunciElemen(elemen);
  if (!elemen) return null;
  if (!kunci) return <span className={`badge ${className}`}>{elemen}</span>;
  const e = ELEMEN[kunci];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${className}`}
      style={{ color: e.warna, backgroundColor: e.latar, borderColor: `${e.warna}33` }}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: e.warna }} />
      {e.label}
    </span>
  );
}
