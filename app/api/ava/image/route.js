import { NextResponse } from "next/server";

// Proxy gambar pakaian/avatar dari database agar bisa dibaca canvas di browser
// (analisis warna dominan + tekstur 3D) tanpa kena taint CORS: host gambar
// asal (coryn.club) tidak mengirim header Access-Control-Allow-Origin.
// Hanya host gambar yang dikenal dari data appview/avatar yang diizinkan,
// supaya endpoint ini tidak jadi proxy terbuka (SSRF).
const ALLOWED_HOSTS = new Set(["coryn.club", "www.coryn.club"]);
const MAX_BYTES = 5 * 1024 * 1024;

export const dynamic = "force-dynamic";

export async function GET(req) {
  const raw = req.nextUrl.searchParams.get("u") || "";
  let url;
  try {
    url = new URL(raw);
  } catch {
    return NextResponse.json({ error: "URL gambar tidak valid." }, { status: 400 });
  }
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    return NextResponse.json({ error: "Host gambar tidak diizinkan." }, { status: 400 });
  }
  try {
    const res = await fetch(url.href, {
      headers: { "User-Agent": "NeuraWeb/1.0 (ava image proxy)", Accept: "image/*" },
      signal: AbortSignal.timeout(15000),
      redirect: "follow",
    });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !type.startsWith("image/")) {
      return NextResponse.json({ error: "Gambar tidak bisa diambil dari sumbernya." }, { status: 502 });
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) {
      return NextResponse.json({ error: "Gambar terlalu besar." }, { status: 502 });
    }
    return new NextResponse(buf, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gambar tidak bisa diambil dari sumbernya." }, { status: 502 });
  }
}
