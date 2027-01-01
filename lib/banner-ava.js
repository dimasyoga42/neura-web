// Banner Avatar Chest untuk beranda, dari API Neura (neurapi).
// Diambil di server dengan cache 1 jam; bila API gagal/kosong,
// kembalikan daftar kosong supaya bagian banner tidak tampil sama
// sekali dan beranda tetap normal (tanpa placeholder/dummy).

const URL_BANNER_AVA = "https://neurapi.neurawiki.my.id/api/toram/ava";
const CACHE_MS = 60 * 60 * 1000;

let cache = { waktu: 0, data: [] };

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

// Tanggal API berformat ［2027-01-01］ -> "1 Januari 2027".
// Bila tidak cocok pola, kembalikan teks aslinya tanpa kurung lebar.
function rapikanTanggal(teks) {
  const bersih = String(teks || "").replace(/[［］[\]]/g, "").trim();
  const cocok = bersih.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!cocok) return bersih;
  const [, tahun, bulan, hari] = cocok;
  const namaBulan = BULAN[Number(bulan) - 1];
  if (!namaBulan) return bersih;
  return `${Number(hari)} ${namaBulan} ${tahun}`;
}

// Nama API: [Avatar Chest] Limited Time Offer for "Late Autumn"
// Judul caption cukup nama di dalam tanda kutip bila ada.
function judulBanner(nama) {
  const kutip = String(nama || "").match(/"([^"]+)"/);
  if (kutip) return kutip[1].trim();
  return String(nama || "").replace(/^\[[^\]]+\]\s*/, "").trim();
}

function normalisasi(json) {
  const daftar = json?.result?.data;
  if (!Array.isArray(daftar)) return [];
  const hasil = [];
  for (const item of daftar) {
    const nama = typeof item?.name === "string" ? item.name.trim() : "";
    const gambar = typeof item?.image === "string" ? item.image.trim() : "";
    if (!nama || !/^https:\/\//.test(gambar)) continue;
    hasil.push({
      nama,
      judul: judulBanner(nama) || nama,
      gambar,
      tanggal: rapikanTanggal(item?.date),
    });
    if (hasil.length >= 6) break;
  }
  return hasil;
}

export async function ambilBannerAva() {
  if (cache.data.length && Date.now() - cache.waktu < CACHE_MS) {
    return cache.data;
  }
  try {
    const res = await fetch(URL_BANNER_AVA, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
      headers: { accept: "application/json" },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = normalisasi(await res.json());
    if (data.length) cache = { waktu: Date.now(), data };
    return data.length ? data : cache.data;
  } catch (e) {
    console.error("Gagal mengambil banner Avatar Chest:", e?.message || e);
    // API sedang bermasalah: pakai cache lama bila ada, selain itu
    // kosongkan supaya beranda tampil tanpa bagian banner.
    return cache.data;
  }
}
