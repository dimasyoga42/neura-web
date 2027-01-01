import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { getSupabase, supabaseWritable } from "../../../../lib/supabase";
import { readOverrides, writeOverrides } from "../../../../lib/store";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user?.role === "admin" ? session : null;
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Khusus admin." }, { status: 403 });
  return NextResponse.json({ overrides: readOverrides(), supabaseWritable: supabaseWritable() });
}

export async function POST(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Khusus admin." }, { status: 403 });
  const { kind, action, payload } = await req.json().catch(() => ({}));
  const ov = readOverrides();
  const sb = supabaseWritable() ? getSupabase() : null;

  try {
    if (kind === "item" || kind === "boss") {
      const table = kind === "item" ? "item_v2" : "bosdef";
      const bucket = kind === "item" ? ov.items : ov.bosses;
      if (sb) {
        if (action === "add") { const { id, ...rest } = payload; const { error } = await sb.from(table).insert(rest); if (error) throw error; }
        else if (action === "edit") { const { id, ...rest } = payload; const { error } = await sb.from(table).update(rest).eq("id", id); if (error) throw error; }
        else if (action === "delete") { const { error } = await sb.from(table).delete().eq("id", payload.id); if (error) throw error; }
        return NextResponse.json({ ok: true, target: `supabase:${table}` });
      }
      if (action === "add") bucket.added.unshift({ ...payload, id: `local-${Date.now()}` });
      else if (action === "edit") bucket.edited[String(payload.id)] = payload;
      else if (action === "delete") { bucket.deleted.push(payload.id); bucket.added = bucket.added.filter((x) => String(x.id) !== String(payload.id)); }
    } else if (kind === "event" || kind === "dye") {
      const list = kind === "event" ? ov.events : ov.dye;
      if (action === "add") list.unshift({ ...payload, id: `local-${Date.now()}` });
      else if (action === "delete") ov[kind === "event" ? "events" : "dye"] = list.filter((x) => String(x.id) !== String(payload.id));
      else if (action === "edit") { const i = list.findIndex((x) => String(x.id) === String(payload.id)); if (i >= 0) list[i] = payload; }
    } else return NextResponse.json({ error: "Jenis data tidak dikenal." }, { status: 400 });
    writeOverrides(ov);
    return NextResponse.json({ ok: true, target: "lokal" });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Gagal menyimpan." }, { status: 500 });
  }
}
