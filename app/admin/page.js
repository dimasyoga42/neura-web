"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

async function send(kind, action, payload) {
  const r = await fetch("/api/admin/data", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, action, payload }) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Gagal");
  return d;
}

export default function AdminPage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState("item");
  const [msg, setMsg] = useState("");
  const [ov, setOv] = useState(null);
  const [q, setQ] = useState(""); const [results, setResults] = useState([]);
  const [form, setForm] = useState({});

  const load = () => fetch("/api/admin/data").then((r) => r.json()).then((d) => setOv(d));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (tab !== "item" && tab !== "boss") return;
    const url = tab === "item" ? `/api/items?q=${encodeURIComponent(q)}` : `/api/boss?q=${encodeURIComponent(q)}`;
    const t = setTimeout(() => fetch(url).then((r) => r.json()).then((d) => setResults(d.items || d.bosses || [])), 250);
    return () => clearTimeout(t);
  }, [q, tab]);

  if (session && session.user.role !== "admin") return <div className="card">Halaman ini khusus admin. Akunmu role <b>{session.user.role}</b>.</div>;

  const act = async (kind, action, payload) => {
    try { const d = await send(kind, action, payload); setMsg(`Berhasil (${action} ${kind}) tersimpan di ${d.target}.`); load(); }
    catch (e) { setMsg(`Gagal: ${e.message}`); }
  };
  const F = ({ k, label, area }) => area
    ? <textarea className="input" placeholder={label} rows={3} value={form[k] || ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
    : <input className="input" placeholder={label} value={form[k] || ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />;

  return (
    <div className="space-y-5">
      <div className="page-head"><p className="label">Pengelolaan Data</p><h1 className="page-title mt-1">Admin Neura</h1></div>
      <p className="text-sm text-zinc-500">Update data item/boss menulis ke Supabase bila service key terisi{ov ? ` (sekarang: ${ov.supabaseWritable ? "Supabase" : "lokal"})` : ""}; event/dye tambahan tersimpan lokal.</p>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {[["item", "Item"], ["boss", "Boss"], ["event", "Event"], ["dye", "Dye"]].map(([k, l]) => (
          <button key={k} className={tab === k ? "btn" : "btn-ghost"} onClick={() => { setTab(k); setForm({}); setQ(""); }}>{l}</button>
        ))}
      </div>
      {msg && <div className="card !p-3 text-sm">{msg}</div>}

      {(tab === "item" || tab === "boss") && (
        <>
          <div className="card grid gap-3 sm:grid-cols-2">
            <h2 className="font-semibold sm:col-span-2">{form.id ? `Edit ${tab} #${form.id}` : `Tambah ${tab} baru`}</h2>
            {tab === "item" ? (<>
              <F k="ItemName" label="Nama item" /><F k="Category" label="Kategori" />
              <F k="SellPrice" label="Harga jual" /><F k="Process" label="Process" />
              <F k="Effects" label="Efek (satu stat per baris)" area /><F k="ObtainedFrom" label="Diperoleh dari" area />
            </>) : (<>
              <F k="name" label="Nama boss" /><F k="type" label="Tipe" />
              <F k="element" label="Elemen" /><F k="spawn" label="Spawn / lokasi" />
              <F k="image_url" label="URL gambar" /><F k="stat" label="Stat (satu per baris)" area />
            </>)}
            <div className="flex gap-2 sm:col-span-2">
              <button className="btn" onClick={() => act(tab, form.id ? "edit" : "add", form)}>Simpan</button>
              {form.id && <button className="btn-ghost" onClick={() => setForm({})}>Batal edit</button>}
            </div>
          </div>
          <input className="input max-w-md" placeholder={`Cari ${tab} untuk edit/hapus…`} value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((r) => (
              <div key={r.id} className="card !p-4">
                <p className="font-medium">{r.ItemName || r.name}</p>
                <p className="text-sm text-zinc-500">{r.Category || r.type || ""}</p>
                <div className="mt-2 flex gap-2">
                  <button className="btn-ghost !px-3 !py-1 text-sm" onClick={() => setForm(r)}>Edit</button>
                  <button className="btn-ghost !px-3 !py-1 text-sm text-red-700" onClick={() => confirm("Hapus data ini?") && act(tab, "delete", { id: r.id })}>Hapus</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "event" && (
        <>
          <div className="card grid gap-3">
            <h2 className="font-semibold">Tambah event custom</h2>
            <F k="name" label="Nama event" /><F k="date" label="Tanggal / periode" />
            <F k="description" label="Deskripsi" area />
            <button className="btn w-fit" onClick={() => act("event", "add", form)}>Simpan event</button>
          </div>
          {(ov?.overrides.events || []).map((ev) => (
            <div key={ev.id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
              <span>{ev.name} <span className="text-zinc-500">{ev.date}</span></span>
              <button className="btn-ghost !px-3 !py-1 text-sm text-red-700" onClick={() => act("event", "delete", { id: ev.id })}>Hapus</button>
            </div>
          ))}
        </>
      )}

      {tab === "dye" && (
        <>
          <div className="card grid gap-3 sm:grid-cols-2">
            <h2 className="font-semibold sm:col-span-2">Tambah dye custom</h2>
            <F k="boss" label="Nama boss (Lv. xx)" /><F k="code" label="Kode warna, mis. A39" />
            <F k="hex" label="Hex warna, mis. #f45201" />
            <button className="btn w-fit" onClick={() => act("dye", "add", form)}>Simpan dye</button>
          </div>
          {(ov?.overrides.dye || []).map((d) => (
            <div key={d.id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
              <span>{d.boss} • {d.code}</span>
              <button className="btn-ghost !px-3 !py-1 text-sm text-red-700" onClick={() => act("dye", "delete", { id: d.id })}>Hapus</button>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
