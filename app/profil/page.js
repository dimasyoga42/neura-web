"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../components/Avatar";
import { compressImage } from "../../lib/clientImage";

function fmtDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
}

const ACTIVITY_KINDS = {
  topics: { label: "Topik Forum", href: (id) => `/forum/${id}`, empty: "Belum ada topik forum.", cta: "Buat topik di Forum", ctaHref: "/forum" },
  posts: { label: "Artikel Blog", href: (id) => `/blog/${id}`, empty: "Belum ada artikel blog.", cta: "Tulis artikel di Blog", ctaHref: "/blog" },
  builds: { label: "Build Karakter", href: (id) => `/build/${id}`, empty: "Belum ada build karakter.", cta: "Buat build di Kalkulator", ctaHref: "/kalkulator" },
};

export default function ProfilPage() {
  const { data: session, status, update } = useSession();
  const [form, setForm] = useState({ name: "", avatar_url: "" });
  const [info, setInfo] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("aktivitas");
  const [filter, setFilter] = useState("semua");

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
      setInfo((prev) => (prev ? { ...prev, profile: { ...prev.profile, name: form.name, avatar_url: form.avatar_url } } : prev));
      setMsg("Profil tersimpan. Avatar baru tampil di nav, forum, dan blog.");
    } else setMsg(d.error || "Gagal menyimpan profil.");
  }

  const activityItems = useMemo(() => {
    const a = info?.activity || {};
    const rows = [];
    for (const kind of Object.keys(ACTIVITY_KINDS)) {
      for (const item of a[kind] || []) {
        rows.push({ kind, id: item.id, title: item.title || item.name || "(tanpa judul)", date: item.created_at });
      }
    }
    return rows.sort((x, y) => new Date(y.date || 0) - new Date(x.date || 0));
  }, [info]);

  if (status === "loading")
    return (
      <div className="mx-auto w-full max-w-3xl space-y-5 pt-2 sm:pt-6" aria-busy="true">
        <div className="hero h-36 rounded-2xl sm:h-44" />
        <div className="card flex items-center gap-4">
          <span className="h-20 w-20 shrink-0 animate-pulse rounded-full bg-[#e8e2d2]" />
          <div className="space-y-2">
            <span className="block h-5 w-44 animate-pulse rounded bg-[#e8e2d2]" />
            <span className="block h-4 w-60 max-w-full animate-pulse rounded bg-[#efe9da]" />
          </div>
        </div>
        <p className="text-sm text-zinc-500">Memuat profil…</p>
      </div>
    );

  if (status !== "authenticated")
    return (
      <div className="mx-auto w-full max-w-3xl space-y-5 pt-2 sm:pt-6">
        <div className="hero relative overflow-hidden rounded-2xl px-5 py-10 text-[#f4f1ea] sm:px-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e3c078]">— Akun</p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">Profil</h1>
          <p className="mt-2 max-w-md text-sm text-[#f4f1ea]">
            Login untuk melihat statistik aktivitasmu dan mengatur nama serta foto profil.
          </p>
        </div>
        <div className="card flex flex-wrap items-center gap-3 text-sm text-zinc-700">
          <p className="mr-auto">Kamu belum login.</p>
          <Link href="/login" className="btn">Login</Link>
          <Link href="/register" className="btn-ghost">Daftar</Link>
        </div>
      </div>
    );

  const editable = info?.editable !== false;
  const profile = info?.profile || {};
  const displayName = form.name || profile.name || session.user?.name || "Pengguna";
  const email = profile.email || session.user?.email || "";
  const role = profile.role || session.user?.role || "user";
  const memberSince = fmtDate(profile.created_at);
  const stats = info?.stats || { topics: 0, posts: 0, builds: 0 };
  const shownActivity = filter === "semua" ? activityItems : activityItems.filter((i) => i.kind === filter);

  const statCards = [
    { kind: "topics", value: stats.topics, label: "Topik Forum", href: "/forum" },
    { kind: "posts", value: stats.posts, label: "Artikel Blog", href: "/blog" },
    { kind: "builds", value: stats.builds, label: "Build Karakter", href: "/build" },
  ];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 pt-2 sm:pt-6">
      {/* Header sampul */}
      <header className="panel">
        <div className="hero relative overflow-hidden px-5 pb-14 pt-7 text-[#f4f1ea] sm:px-8 sm:pb-16 sm:pt-9">
          <span aria-hidden="true" className="pointer-events-none absolute -right-2 top-1/2 -translate-y-1/2 select-none font-serif text-[7rem] font-semibold leading-none text-[#f4f1ea]/[0.07] sm:text-[10rem]">
            N.
          </span>
          <p className="relative font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e3c078]">— Akun Neura</p>
          <p className="relative mt-2 max-w-sm font-serif text-lg italic text-[#f4f1ea] sm:text-xl">
            Arsip perjalananmu di Toram.
          </p>
        </div>
        <div className="relative bg-[#fffdf8] px-5 pb-5 sm:px-8 sm:pb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
            <Avatar
              name={displayName}
              src={form.avatar_url}
              size={112}
              className="-mt-14 shrink-0 ring-4 ring-[#fffdf8] shadow-[0_10px_24px_rgba(16,22,31,0.18)] sm:-mt-16"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <h1 className="min-w-0 break-words font-serif text-[1.7rem] font-bold leading-tight tracking-tight text-[#10161f] sm:text-3xl">
                  {displayName}
                </h1>
                <span className={role === "admin"
                  ? "inline-block shrink-0 rounded-full border border-[#8a6420] bg-[#b4832f] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide text-white"
                  : "inline-block shrink-0 rounded-full border border-[#33506e] bg-[#33506e] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide text-white"}>
                  {role === "admin" ? "Admin" : "Pengguna"}
                </span>
              </div>
              {email && <p className="mt-1 break-all text-sm font-medium text-[#3f4753]">{email}</p>}
              {memberSince && <p className="mt-0.5 text-[13px] text-[#5b636e]">Bergabung sejak {memberSince}</p>}
            </div>
            <button type="button" className="btn-ghost shrink-0 self-start sm:self-end" onClick={() => setTab("edit")}>
              Edit Profil
            </button>
          </div>

          {/* Statistik aktivitas */}
          <dl className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            {statCards.map((s) => (
              <button
                key={s.kind}
                type="button"
                onClick={() => { setTab("aktivitas"); setFilter(s.kind); }}
                className="min-w-0 rounded-xl border border-[#d5cfbe] bg-[#f4f1ea] px-2.5 py-3 text-center transition-[border-color,background-color] hover:border-[#b4832f] hover:bg-[#efe9da] sm:px-4 sm:text-left"
                aria-label={`Lihat ${s.label.toLowerCase()} terakhir`}
              >
                <dd className="font-serif text-2xl font-semibold leading-none text-[#161a20] sm:text-3xl">
                  {info ? s.value : "–"}
                </dd>
                <dt className="mt-1.5 font-mono text-[9px] font-bold uppercase leading-snug tracking-[0.08em] text-[#28425c] sm:text-[11px] sm:tracking-[0.14em]">
                  {s.label}
                </dt>
              </button>
            ))}
          </dl>
        </div>
      </header>

      {/* Tab */}
      <div className="grid grid-cols-2 gap-2 sm:flex" role="tablist" aria-label="Bagian profil">
        {[
          { key: "aktivitas", label: "Aktivitas Terakhir" },
          { key: "edit", label: "Edit Profil" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={tab === t.key
              ? "min-h-11 rounded-full bg-[#10161f] px-4 py-2 text-sm font-semibold text-[#f4f1ea] shadow-[0_4px_14px_rgba(16,22,31,0.25)]"
              : "min-h-11 rounded-full border border-[#d5cfbe] bg-[#fffdf8] px-4 py-2 text-sm font-medium text-[#161a20] transition-[border-color,color] hover:border-[#b4832f]/70 hover:text-[#33506e]"}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "aktivitas" ? (
        <section className="card space-y-4" aria-label="Aktivitas terakhir">
          <div className="flex flex-wrap gap-2" aria-label="Saring aktivitas">
            {[{ key: "semua", label: "Semua" }, ...Object.entries(ACTIVITY_KINDS).map(([key, v]) => ({ key, label: v.label }))].map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={filter === f.key
                  ? "rounded-full bg-[#33506e] px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-full border border-[#d5cfbe] bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 transition-[border-color,color] hover:border-[#b4832f]/70 hover:text-[#33506e]"}
              >
                {f.label}
              </button>
            ))}
          </div>

          {!info ? (
            <p className="text-sm text-zinc-500">Memuat aktivitas…</p>
          ) : shownActivity.length ? (
            <ul className="divide-y divide-[#e0dbce]">
              {shownActivity.map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  <Link href={ACTIVITY_KINDS[item.kind].href(item.id)} className="group flex items-start gap-3 py-3 sm:items-center">
                    <span className="min-w-0 flex-1">
                      <span className="badge">{ACTIVITY_KINDS[item.kind].label}</span>
                      <span className="mt-1.5 block break-words text-sm font-semibold leading-snug text-[#10161f] group-hover:text-[#33506e] group-hover:underline group-hover:decoration-[#b4832f]/60 group-hover:underline-offset-2">
                        {item.title}
                      </span>
                      {fmtDate(item.date) && <span className="mt-0.5 block text-xs text-[#5b636e]">{fmtDate(item.date)}</span>}
                    </span>
                    <span aria-hidden="true" className="shrink-0 pt-1 text-[#8a6420] transition-transform group-hover:translate-x-0.5 sm:pt-0">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-3 py-2 text-sm text-zinc-600">
              <p>{filter === "semua" ? "Belum ada aktivitas. Topik forum, artikel blog, dan build yang kamu buat akan tampil di sini." : ACTIVITY_KINDS[filter].empty}</p>
              <Link href={filter === "semua" ? "/forum" : ACTIVITY_KINDS[filter].ctaHref} className="btn-ghost">
                {filter === "semua" ? "Mulai di Forum" : ACTIVITY_KINDS[filter].cta}
              </Link>
            </div>
          )}
        </section>
      ) : (
        <form onSubmit={submit} className="card space-y-4" aria-label="Edit profil">
          <div className="flex items-center gap-4">
            <Avatar name={displayName} src={form.avatar_url} size={72} className="ring-2 ring-[#e0dbce]" />
            <div className="min-w-0">
              <p className="break-words font-serif text-lg font-bold leading-tight text-[#10161f]">{displayName}</p>
              <p className="break-all text-sm font-medium text-[#3f4753]">{email}</p>
              <span className="badge mt-1">{role === "admin" ? "Admin" : "Pengguna"}</span>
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
          {msg && <p className="text-sm text-zinc-700" role="status">{msg}</p>}
          <button className="btn w-full justify-center" disabled={busy || !editable}>
            {busy ? "Menyimpan…" : "Simpan Profil"}
          </button>
        </form>
      )}

      {tab === "aktivitas" && msg && <p className="text-sm text-zinc-600" role="status">{msg}</p>}
    </div>
  );
}
