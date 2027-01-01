"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../components/Avatar";
import LikeButton from "../../components/LikeButton";
import MarkdownEditor from "../../components/MarkdownEditor";
import { formatTanggal, excerpt, compressImage } from "../../lib/clientImage";

export default function BlogPage() {
  const { data: session, status } = useSession();
  const [data, setData] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", body: "", cover_url: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch("/api/blog").then((r) => r.json()).then(setData).catch(() => setData({ posts: [], error: "Gagal memuat blog." }));
  }, []);
  useEffect(load, [load]);

  async function pickCover(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 1200, 0.8);
      setForm((f) => ({ ...f, cover_url: dataUrl }));
    } catch (err) {
      setMsg(err.message);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const r = await fetch("/api/blog", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok && d.id) location.href = `/blog/${d.id}`;
    else setMsg(d.error || "Gagal menerbitkan artikel.");
  }

  return (
    <div className="space-y-5">
      <div className="page-head flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Tulisan Komunitas</p>
          <h1 className="page-title mt-1">Blog Neura</h1>
          <p className="mt-1 text-sm text-zinc-500">Artikel, panduan, dan cerita pemain Toram. User login bisa menulis, menyukai, dan berkomentar.</p>
        </div>
        {status === "authenticated" ? (
          <button className="btn" onClick={() => setShowForm((v) => !v)}>{showForm ? "Tutup Form" : "Tulis Artikel"}</button>
        ) : (
          <Link href="/login" className="btn">Login untuk Menulis</Link>
        )}
      </div>

      {data?.error && <div className="card border-[#364f6a]/40 text-sm text-zinc-700">{data.error}</div>}

      {showForm && session && (
        <form onSubmit={submit} className="card space-y-3">
          <p className="label">Artikel Baru</p>
          <input className="input" placeholder="Judul artikel" value={form.title} maxLength={200}
            onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="URL sampul (opsional, https://…)"
              value={form.cover_url.startsWith("data:") ? "" : form.cover_url}
              onChange={(e) => setForm({ ...form, cover_url: e.target.value })} />
            <label className="btn-ghost cursor-pointer justify-center">
              Unggah Sampul
              <input type="file" accept="image/*" className="hidden" onChange={pickCover} />
            </label>
          </div>
          {form.cover_url && <img src={form.cover_url} alt="Pratinjau sampul" className="max-h-56 w-full rounded-md border border-[#dddad2] object-cover" />}
          <MarkdownEditor height={320} required ariaLabel="Isi artikel (Markdown)"
            placeholder={"Isi artikel. Mendukung Markdown: ## judul bagian, **tebal**, - daftar, > kutipan."}
            value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} />
          {msg && <p className="text-sm text-red-700">{msg}</p>}
          <button className="btn" disabled={busy}>{busy ? "Menerbitkan…" : "Terbitkan Artikel"}</button>
        </form>
      )}

      {!data ? (
        <p className="text-sm text-zinc-500">Memuat…</p>
      ) : data.posts?.length ? (
        <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.posts.map((p) => (
            <article key={p.id} className="card overflow-hidden p-0">
              {p.cover_url && (
                <Link href={`/blog/${p.id}`}>
                  <img src={p.cover_url} alt="" className="aspect-[16/9] w-full border-b border-[#dddad2] object-cover" loading="lazy" referrerPolicy="no-referrer" />
                </Link>
              )}
              <div className="space-y-3 p-4 sm:p-5">
                <Link href={`/blog/${p.id}`} className="block font-serif text-xl font-semibold leading-snug hover:text-[#364f6a]">
                  {p.title}
                </Link>
                <p className="line-clamp-3 text-sm text-zinc-600">{excerpt(p.body, 220)}</p>
                <div className="flex items-center gap-2.5">
                  <Avatar name={p.author_name} src={p.author_avatar} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.author_name}</p>
                    <p className="text-xs text-zinc-500">{formatTanggal(p.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 border-t border-[#dddad2] pt-3">
                  <LikeButton postId={p.id} initialCount={p.like_count || 0} initialLiked={p.liked_by_me} />
                  <Link href={`/blog/${p.id}#komentar`} className="btn-ghost min-h-10 px-3">
                    Komentar {p.comment_count || 0}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !data.error && <div className="card text-sm text-zinc-600">Belum ada artikel. {session ? "Tulis artikel pertama lewat tombol di atas." : "Login lalu tulis artikel pertama."}</div>
      )}
    </div>
  );
}
