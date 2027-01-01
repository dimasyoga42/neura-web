// API publik Neura Sigma (/api/public/v1) — read-only, tanpa API key.
//
// Keamanan:
// - Hanya GET (+ OPTIONS untuk CORS). Tidak ada endpoint tulis di namespace ini.
// - Kolom yang diekspos dipilih eksplisit per endpoint; email/id penulis,
//   password/hash, token, dan data admin tidak pernah ikut terkirim.
// - Rate limit per IP di memori proses (60 permintaan/menit). Di serverless
//   batas ini berlaku per instance, jadi sifatnya peredam beban, bukan
//   jaminan global; cache header membantu mengurangi beban Supabase.
// - Pesan error Bahasa Indonesia dan tidak membocorkan detail internal.
//
// Atribusi: Toram Online © ASOBIMO. Data item/gambar: Coryn Club.
// Dye: tanaka0.work. Event: API Neura. Neura adalah fan wiki.
import { NextResponse } from "next/server";
import { gambarItemUrl, ikonUrl, IKON_KATEGORI, IKON_UI, ELEMEN, kunciElemen } from "./aset-toram";

export const BATAS_RATE = 60; // permintaan per IP per menit
export const LIMIT_MAKS = 100;
export const LIMIT_BAWAAN = 24;

const jendela = new Map(); // ip -> { mulai, jumlah }

function ipDari(req) {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "tidak-diketahui";
}

// Kembalikan null bila boleh lanjut, atau objek { retryAfter } bila kena batas.
// batas/prefix bisa diperketat per endpoint (mis. pencarian musik 10/menit).
export function cekRateLimit(req, batas = BATAS_RATE, prefix = "") {
  const sekarang = Date.now();
  const ip = prefix + ipDari(req);
  let entri = jendela.get(ip);
  if (!entri || sekarang - entri.mulai >= 60_000) {
    entri = { mulai: sekarang, jumlah: 0 };
    jendela.set(ip, entri);
  }
  entri.jumlah += 1;
  // Bersihkan entri lama sesekali supaya Map tidak tumbuh tanpa batas.
  if (jendela.size > 5000) {
    for (const [k, v] of jendela) if (sekarang - v.mulai >= 60_000) jendela.delete(k);
  }
  if (entri.jumlah > batas) {
    return { retryAfter: Math.max(1, Math.ceil((entri.mulai + 60_000 - sekarang) / 1000)) };
  }
  return null;
}

const HEADER_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

// Handler OPTIONS bersama untuk semua route publik.
export function opsiPublik() {
  return new NextResponse(null, { status: 204, headers: HEADER_CORS });
}

// Respons JSON sukses: { data, meta? } + CORS + cache + info rate limit.
export function jsonPublik(data, { meta = null, cache = 300, swr = 600 } = {}) {
  const body = meta ? { data, meta } : { data };
  return NextResponse.json(body, {
    headers: {
      ...HEADER_CORS,
      "Cache-Control": `public, s-maxage=${cache}, stale-while-revalidate=${swr}`,
      "X-RateLimit-Limit": String(BATAS_RATE),
    },
  });
}

// Respons error konsisten: { error: "pesan Bahasa Indonesia", code }.
export function errorPublik(status, pesan, code, extraHeaders = {}) {
  return NextResponse.json(
    { error: pesan, code },
    { status, headers: { ...HEADER_CORS, "Cache-Control": "no-store", ...extraHeaders } }
  );
}

export function errorRateLimit(retryAfter, batas = BATAS_RATE) {
  return errorPublik(
    429,
    `Terlalu banyak permintaan. Coba lagi dalam ${retryAfter} detik (batas ${batas} permintaan per menit per IP).`,
    "rate_limit",
    { "Retry-After": String(retryAfter), "X-RateLimit-Limit": String(batas) }
  );
}

export function errorServer() {
  return errorPublik(500, "Terjadi kesalahan di server. Coba lagi beberapa saat lagi.", "server_error");
}

export function errorTidakTersedia() {
  return errorPublik(503, "Layanan data sedang tidak tersedia. Coba lagi beberapa saat lagi.", "tidak_tersedia");
}

// Baca & validasi parameter pagination. Mengembalikan { page, limit }
// atau { error } berisi respons 400 siap kirim.
export function parsePagination(params) {
  const pageMentah = params.get("page");
  const limitMentah = params.get("limit");
  const page = pageMentah === null ? 1 : Number(pageMentah);
  const limit = limitMentah === null ? LIMIT_BAWAAN : Number(limitMentah);
  if (!Number.isInteger(page) || page < 1 || page > 100000) {
    return { error: errorPublik(400, "Parameter page harus bilangan bulat mulai dari 1.", "parameter_tidak_valid") };
  }
  if (!Number.isInteger(limit) || limit < 1) {
    return { error: errorPublik(400, `Parameter limit harus bilangan bulat 1–${LIMIT_MAKS}.`, "parameter_tidak_valid") };
  }
  return { page, limit: Math.min(limit, LIMIT_MAKS) };
}

export function metaPagination(page, limit, total) {
  return { page, limit, total, total_pages: Math.max(1, Math.ceil(total / limit)) };
}

// Parameter teks bebas (q/category): batasi panjang supaya tidak disalahgunakan.
export function teksParam(params, nama, maks = 100) {
  const v = (params.get(nama) || "").trim();
  if (v.length > maks) {
    return { error: errorPublik(400, `Parameter ${nama} maksimal ${maks} karakter.`, "parameter_tidak_valid") };
  }
  return { nilai: v };
}

// --- Serializer: kolom eksplisit yang aman dipublikasikan ---

export function itemPublik(it, origin = "") {
  const absolut = (u) => (u && origin && u.startsWith("/") ? `${origin}${u}` : u);
  if (!it) return null;
  return {
    id: it.id,
    name: it.ItemName,
    category: it.Category,
    sell_price: it.SellPrice ?? null,
    process: it.Process || null,
    duration: it.Duration || null,
    effects: it.Effects || null,
    obtained_from: it.ObtainedFrom || null,
    recipe_materials: it.RecipeMaterials || null,
    coryn_url: it.Link || null,
    // Icon kategori lokal (absolut). Gambar appearance per item tidak
    // ditebak dari id+nama (lihat lib/aset-toram.js).
    image_url: absolut(gambarItemUrl(it) || IKON_UI.item),
    category_icon_url: absolut(ikonUrl(IKON_KATEGORI, it.Category) || IKON_UI.item),
    ...(it._stat != null ? { stat_value: it._stat } : {}),
  };
}

export function bossPublik(b, origin = "") {
  if (!b) return null;
  return {
    id: b.id,
    name: b.name,
    type: b.type || null,
    element: b.element || null,
    element_label: kunciElemen(b.element) ? ELEMEN[kunciElemen(b.element)].label : null,
    fallback_icon_url: origin ? `${origin}${IKON_UI.boss}` : IKON_UI.boss,
    spawn: b.spawn || null,
    image_url: b.image_url || null,
    stat: b.stat || null,
  };
}

// Artikel blog terbit. author_email/author_id sengaja tidak diekspos.
export function blogPublik(p) {
  if (!p) return null;
  return {
    id: p.id,
    title: p.title,
    body: p.body,
    cover_url: p.cover_url && !String(p.cover_url).startsWith("data:") ? p.cover_url : null,
    author_name: p.author_name || null,
    like_count: p.like_count ?? 0,
    comment_count: p.comment_count ?? 0,
    created_at: p.created_at,
    updated_at: p.updated_at || null,
    url: `/blog/${p.id}`,
  };
}

const STAT_KARAKTER = ["STR", "INT", "VIT", "AGI", "DEX", "CRT", "LUK", "MTL", "TEC"];
const SLOT_BUILD = ["weapon", "sub", "armor", "additional", "special"];

// Konfigurasi build disanitasi ke kunci yang dikenal kalkulator saja,
// supaya kunci asing yang mungkin tersimpan tidak ikut terpublikasi.
export function dataBuildPublik(data, origin = "") {
  const absolut = (u) => (u && origin && u.startsWith("/") ? `${origin}${u}` : u);
  const d = data && typeof data === "object" && !Array.isArray(data) ? data : {};
  const teks = (v, maks) => (typeof v === "string" ? v.slice(0, maks) : "");
  const angka = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
  const stats = {};
  for (const k of STAT_KARAKTER) if (d.stats?.[k] != null) stats[k] = angka(d.stats[k]);
  const slots = {};
  for (const kind of SLOT_BUILD) {
    const s = d.slots?.[kind];
    if (!s || typeof s !== "object") continue;
    slots[kind] = {
      name: teks(s.name, 200),
      effects: teks(s.effects, 2000),
      refine: angka(s.refine) ?? 0,
      item_id: /^\d+$/.test(String(s.itemId ?? "")) ? Number(s.itemId) : null,
      item_category: teks(s.itemCategory, 60) || null,
      image_url: absolut(gambarItemUrl(s.itemId, s.itemCategory)),
      crysta_name: teks(s.crystaName, 200),
      crysta_effects: teks(s.crystaEffects, 2000),
      crysta_id: /^\d+$/.test(String(s.crystaId ?? "")) ? Number(s.crystaId) : null,
      crysta_image_url: absolut(gambarItemUrl(s.crystaId, s.crystaCategory)),
    };
  }
  return {
    level: angka(d.level),
    weapon_type: teks(d.weaponType, 30) || null,
    armor_type: teks(d.armorType, 30) || null,
    weapon_atk: d.weaponAtk === "" || d.weaponAtk == null ? null : angka(d.weaponAtk),
    weapon_stability: angka(d.weaponStability),
    stats,
    slots,
    custom: teks(d.custom, 2000),
  };
}

export function buildPublik(b, origin = "") {
  if (!b) return null;
  return {
    id: b.id,
    name: b.name,
    description: b.description || null,
    data: dataBuildPublik(b.data, origin),
    author_name: b.author_name || null,
    like_count: b.like_count ?? 0,
    comment_count: b.comment_count ?? 0,
    created_at: b.created_at,
    updated_at: b.updated_at || null,
    url: `/build/${b.id}`,
  };
}

// Skill tree dari snapshot Raffy Club (lib/skills.js). icon_url absolut
// ke icon tree lokal; skills_url menunjuk endpoint daftar skill tree ini.
export function treeSkillPublik(tree, origin = "") {
  if (!tree) return null;
  return {
    key: tree.key,
    name: tree.name,
    group: tree.group,
    skill_count: tree.skill_count,
    icon_url: origin ? `${origin}${tree.icon}` : tree.icon,
    skills_url: `/api/public/v1/skills/${tree.key}`,
  };
}

// Satu skill: icon sprite sheet lokal (URL absolut + koordinat sel 40x40,
// tampilkan dengan background-image + background-position -x/-y), atau
// icon: null untuk 5 skill yang memang tanpa icon di sumber.
export function skillPublik(s, origin = "", namaTree = null) {
  if (!s) return null;
  return {
    id: s.id,
    name: s.name,
    tree: s.tree,
    tree_name: namaTree,
    tier: s.tier,
    group: s.group,
    aliases: s.aliases || [],
    icon: s.icon
      ? {
          sheet_url: origin ? `${origin}${s.icon.sheet}` : s.icon.sheet,
          x: s.icon.x,
          y: s.icon.y,
          size: s.icon.size,
          sheet_width: s.icon.width ?? null,
          sheet_height: s.icon.height ?? null,
        }
      : null,
    description: s.description || null,
    availability: s.availability || null,
    activation_type: s.activation_type || null,
    damage_type: s.damage_type || null,
    mp_cost: s.mp_cost ?? null,
    mp_cost_text: s.mp_cost_text || null,
    range: s.range || null,
    element: s.element || null,
    combo_start: s.combo_start ?? null,
    combo_middle: s.combo_middle ?? null,
    source_url: s.source_url || null,
  };
}

// Kolom eksplisit per tabel konten (author_email/author_id tidak diekspos).
export const KOLOM_BOSS = "id,name,type,image_url,spawn,element,stat";
export const KOLOM_BLOG = "id,title,body,cover_url,author_name,created_at,updated_at";
export const KOLOM_BUILD = "id,name,description,data,author_name,created_at,updated_at";

export async function tambahHitunganBlog(sb, posts) {
  if (!posts.length) return posts;
  const ids = posts.map((p) => p.id);
  const [{ data: likes }, { data: comments }] = await Promise.all([
    sb.from("blog_likes").select("post_id").in("post_id", ids),
    sb.from("blog_comments").select("post_id").in("post_id", ids),
  ]);
  for (const p of posts) {
    p.like_count = (likes || []).filter((l) => l.post_id === p.id).length;
    p.comment_count = (comments || []).filter((c) => c.post_id === p.id).length;
  }
  return posts;
}

export async function tambahHitunganBuild(sb, builds) {
  if (!builds.length) return builds;
  const ids = builds.map((b) => b.id);
  const [{ data: likes }, { data: comments }] = await Promise.all([
    sb.from("build_likes").select("build_id").in("build_id", ids),
    sb.from("build_comments").select("build_id").in("build_id", ids),
  ]);
  for (const b of builds) {
    b.like_count = (likes || []).filter((l) => l.build_id === b.id).length;
    b.comment_count = (comments || []).filter((c) => c.build_id === b.id).length;
  }
  return builds;
}
