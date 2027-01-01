// Pencarian musik YouTube (metadata saja) memakai youtubei.js
// (InnerTube, JavaScript murni) supaya jalan di serverless Vercel
// tanpa biner yt-dlp dan tanpa API key. TIDAK mengunduh, meng-hosting,
// atau mem-proxy audio/video; hanya judul, kanal, durasi, thumbnail,
// dan tautan sumber untuk fitur .play basescript.
//
// Catatan penting: retrieve_player WAJIB false. Dengan player aktif,
// Innertube.create() menggantung lama (mengambil + mengurai player
// untuk decipher) padahal pencarian metadata tidak membutuhkannya.
// Teruji lokal 2027-01-02: create ~0,3 dtk, search "hindia" ~0,4 dtk,
// 20 hasil video nyata.

let janjiKlien = null;

async function ambilKlien() {
  if (!janjiKlien) {
    janjiKlien = (async () => {
      const { Innertube } = await import("youtubei.js");
      return Innertube.create({
        generate_session_locally: true,
        retrieve_player: false,
        lang: "id",
        location: "ID",
      });
    })();
    // Bila pembuatan klien gagal, jangan simpan janji gagal selamanya:
    // permintaan berikutnya boleh mencoba lagi dari awal.
    janjiKlien.catch(() => { janjiKlien = null; });
  }
  return janjiKlien;
}

function denganBatasWaktu(janji, ms) {
  return Promise.race([
    janji,
    new Promise((_, tolak) =>
      setTimeout(() => tolak(new Error("Pencarian musik melebihi batas waktu.")), ms)
    ),
  ]);
}

// Cari video YouTube berdasarkan kata kunci. Mengembalikan array
// metadata { video_id, title, author_name, duration_seconds,
// thumbnail_url, url } sebanyak `limit`. Melempar Error bila layanan
// pencarian tidak bisa dihubungi (pemanggil menjawab 503).
export async function cariMusik(q, limit) {
  const yt = await denganBatasWaktu(ambilKlien(), 15000);
  let hasil;
  try {
    hasil = await denganBatasWaktu(yt.search(q, { type: "video" }), 15000);
  } catch (e) {
    // Sesi InnerTube bisa kedaluwarsa/ditolak; buang klien supaya
    // permintaan berikutnya membuat sesi baru, lalu teruskan error.
    janjiKlien = null;
    throw e;
  }
  const daftar = [];
  for (const v of hasil?.videos || []) {
    if (!v?.id) continue;
    daftar.push({
      video_id: v.id,
      title: v.title?.toString() || null,
      author_name: v.author?.name || null,
      duration_seconds: Number.isFinite(v.duration?.seconds) ? Math.round(v.duration.seconds) : null,
      thumbnail_url: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${v.id}`,
    });
    if (daftar.length >= limit) break;
  }
  return daftar;
}
