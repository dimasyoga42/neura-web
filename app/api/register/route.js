import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSupabase, supabaseWritable } from "../../../lib/supabase";

export async function POST(req) {
  if (!supabaseWritable()) return NextResponse.json({ error: "Supabase belum dikonfigurasi (isi NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)." }, { status: 503 });
  const { name, email, password } = await req.json().catch(() => ({}));
  if (!email?.includes("@") || !password || password.length < 6) {
    return NextResponse.json({ error: "Email tidak valid atau password kurang dari 6 karakter." }, { status: 400 });
  }
  const sb = getSupabase();
  const { count } = await sb.from("web_users").select("id", { count: "exact", head: true });
  const role = count === 0 ? "admin" : "user"; // user pertama otomatis admin
  const { error } = await sb.from("web_users").insert({
    name: name || email.split("@")[0], email: email.trim().toLowerCase(),
    password_hash: await bcrypt.hash(password, 10), role,
  });
  if (error) return NextResponse.json({ error: error.code === "23505" ? "Email sudah terdaftar." : `Gagal daftar: ${error.message} (sudah menjalankan supabase/schema.sql?)` }, { status: 400 });
  return NextResponse.json({ ok: true, role });
}
