"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../components/Avatar";
import { compressImage } from "../../lib/clientImage";

export default function ProfilPage() {
  const { data: session, status, update } = useSession();
  const [form, setForm] = useState({ name: "", avatar_url: "" });
  const [info, setInfo] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/profile").then((r) => r.json()).then((d) => {
      setInfo(d);
      if (d.profile) setForm({ name: d.profile.name || "", avatar_url: d.profile.avatar_url || "" });
      if (d.error) setMsg(d.error);
    }).catch(() => setMsg("Gagal memuat profil."));
  }, [status]);

  async function pickAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 256, 0.82);
      setForm((f) => ({ ...f, avatar_url: dataUrl }));
      setMsg("");
    } catch (err) { setMsg(err.message); }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const r = await fetch("/api/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) {
      await update({ name: form.name, image: form.avatar_url });
      setMsg("Profil tersimpan. Avatar baru tampil di nav, forum, dan blog.");
    } else setMsg(d.error || "Gagal menyimpan profil.");
  }

  if (status === "loading") return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (status !== "authenticated")
    return (
      <div className="mx-auto max-w-md space-y-4 pt-2 sm:pt-8">
        <div><p className="label">Akun</p><h1 className="page-title mt-1">Profil</h1></div>
        <div className="card space-y-3 text-sm text-zinc-700">
          <p>Login dulu untuk mengatur nama dan foto profil.</p>
          <Link href="/login" className="btn">Login</Link>
        </div>
      </div>
    );

  const editable = info?.editable !== false;
  return (
    <div className="mx-auto w-full max-w-md space-y-5 pt-2 sm:pt-8">
      <div><p className="label">Akun</p><h1 className="page-title mt-1">Profil Saya</h1></div>
      <form onSubmit={submit} className="card space-y-4">
        <div className="flex items-center gap-4">
          <Avatar name={form.name || session.user?.name} src={form.avatar_url} size={72} />
          <div className="min-w-0">
            <p className="truncate font-serif text-lg font-semibold">{form.name || session.user?.name}</p>
            <p className="truncate text-sm text-zinc-500">{info?.profile?.email || session.user?.email || ""}</p>
            <span className="badge mt-1">{info?.profile?.role || session.user?.role || "user"}</span>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="nama">Nama Tampilan</label>
          <input id="nama" className="input mt-1" value={form.name} maxLength={60} disabled={!editable}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="avatar-url">Foto Profil</label>
          <input id="avatar-url" className="input mt-1" placeholder="URL foto (https://…) atau unggah di bawah"
            value={form.avatar_url.startsWith("data:") ? "" : form.avatar_url} disabled={!editable}
            onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} />
          <div className="mt-2 flex flex-wrap gap-2">
            <label className={`btn-ghost ${editable ? "cursor-pointer" : "pointer-events-none opacity-50"}`}>
              Unggah Foto
              <input type="file" accept="image/*" className="hidden" disabled={!editable} onChange={pickAvatar} />
            </label>
            {form.avatar_url && (
              <button type="button" className="btn-ghost" disabled={!editable}
                onClick={() => setForm({ ...form, avatar_url: "" })}>
                Hapus Foto
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-zinc-500">Foto unggahan dikompresi otomatis jadi gambar kecil. Tanpa foto, avatar memakai inisial nama.</p>
        </div>
        {msg && <p className="text-sm text-zinc-700">{msg}</p>}
        <button className="btn w-full justify-center" disabled={busy || !editable}>
          {busy ? "Menyimpan…" : "Simpan Profil"}
        </button>
      </form>
      <p className="text-sm text-zinc-500">
        Lihat tulisanmu di <Link href="/blog" className="text-[#364f6a] underline">Blog</Link> dan diskusimu di{" "}
        <Link href="/forum" className="text-[#364f6a] underline">Forum</Link>.
      </p>
    </div>
  );
}
