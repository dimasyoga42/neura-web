"use client";
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../../components/Avatar";
import Markdown from "../../../components/Markdown";
import LikeButton from "../../../components/LikeButton";
import MarkdownEditor from "../../../components/MarkdownEditor";
import { formatTanggal, compressImage } from "../../../lib/clientImage";

function isOwner(session, row) {
  if (!session?.user || !row) return false;
  const email = (session.user.email || "").toLowerCase();
  return session.user.id === row.author_id || (email && email === (row.author_email || "").toLowerCase());
}
function canRemove(session, row) {
  return session?.user?.role === "admin" || isOwner(session, row);
}

export default function BlogDetailPage({ params }) {
  const { id } = use(params);
  const { data: session, status } = useSession();
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: "", body: "", cover_url: "" });
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/blog/${id}`).then((r) => r.json()).then((d) => {
      setData(d);
      if (d.post) setForm({ title: d.post.title, body: d.post.body, cover_url: d.post.cover_url || "" });
    }).catch(() => setData({ error: "Gagal memuat artikel." }));
  }, [id]);
  useEffect(load, [load]);

  async function saveEdit(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const r = await fetch(`/api/blog/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setEditing(false); load(); }
    else setMsg(d.error || "Gagal menyimpan artikel.");
  }

  async function pickCover(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 1200, 0.8);
      setForm((f) => ({ ...f, cover_url: dataUrl }));
    } catch (err) { setMsg(err.message); }
  }

  async function remove(url, after) {
    if (!confirm("Hapus permanen?")) return;
    const r = await fetch(url, { method: "DELETE" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) after();
    else alert(d.error || "Gagal menghapus.");
  }

  async function sendComment(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const r = await fetch(`/api/blog/${id}/comments`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: comment }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setComment(""); load(); }
    else setMsg(d.error || "Gagal berkomentar.");
  }

  if (!data) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (data.error && !data.post)
    return (
      <div className="space-y-4">
        <div className="card border-[#364f6a]/40 text-sm text-zinc-700">{data.error}</div>
        <Link href="/blog" className="text-sm text-[#364f6a] underline">Kembali ke blog</Link>
      </div>
    );

  const post = data.post;
  const comments = post.comments || [];
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/blog" className="text-sm text-[#364f6a] underline">← Semua artikel</Link>

      {editing ? (
        <form onSubmit={saveEdit} className="card space-y-3">
          <p className="label">Edit Artikel</p>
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
          <MarkdownEditor height={384} required ariaLabel="Isi artikel (Markdown)"
            placeholder="Isi artikel. Mendukung Markdown."
            value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} />
          {msg && <p className="text-sm text-red-700">{msg}</p>}
          <div className="flex gap-2">
            <button className="btn" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
            <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>Batal</button>
          </div>
        </form>
      ) : (
        <article className="card overflow-hidden p-0">
          {post.cover_url && <img src={post.cover_url} alt="" className="aspect-[16/8] w-full border-b border-[#dddad2] object-cover" referrerPolicy="no-referrer" />}
          <div className="p-4 sm:p-6">
            <p className="label">Artikel Blog</p>
            <h1 className="page-title mt-1">{post.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-b border-[#dddad2] pb-4">
              <Avatar name={post.author_name} src={post.author_avatar} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{post.author_name}</p>
                <p className="text-xs text-zinc-500">
                  {formatTanggal(post.created_at)}
                  {post.updated_at && post.updated_at !== post.created_at && <> · diedit {formatTanggal(post.updated_at)}</>}
                </p>
              </div>
              {isOwner(session, post) && <button className="btn-ghost min-h-10 px-3" onClick={() => setEditing(true)}>Edit</button>}
              {canRemove(session, post) && (
                <button className="btn-ghost min-h-10 px-3 text-red-700" onClick={() => remove(`/api/blog/${id}`, () => (location.href = "/blog"))}>Hapus</button>
              )}
            </div>
            <div className="pt-4"><Markdown text={post.body} /></div>
            <div className="mt-6 flex items-center gap-2 border-t border-[#dddad2] pt-4">
              <LikeButton key={`${post.like_count}-${post.liked_by_me}`} postId={post.id} initialCount={post.like_count || 0} initialLiked={post.liked_by_me} />
              <span className="text-sm text-zinc-500">{comments.length} komentar</span>
            </div>
          </div>
        </article>
      )}

      <section id="komentar" className="space-y-3">
        <h2 className="font-serif text-xl font-semibold">Komentar ({comments.length})</h2>
        {comments.map((c) => (
          <article key={c.id} className="card flex gap-3">
            <Avatar name={c.author_name} src={c.author_avatar} size={40} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{c.author_name}</span>
                <span className="text-xs text-zinc-500">{formatTanggal(c.created_at)}</span>
                {canRemove(session, c) && (
                  <button className="ml-auto text-xs text-red-700 underline" onClick={() => remove(`/api/blog/comments/${c.id}`, load)}>Hapus</button>
                )}
              </p>
              <div className="mt-2"><Markdown text={c.body} /></div>
            </div>
          </article>
        ))}
        {!comments.length && <p className="text-sm text-zinc-500">Belum ada komentar.</p>}
      </section>

      {status === "authenticated" ? (
        <form onSubmit={sendComment} className="card space-y-3">
          <div className="flex items-center gap-3">
            <Avatar name={session.user?.name} src={session.user?.image} size={36} />
            <p className="label">Komentar sebagai {session.user?.name}</p>
          </div>
          <MarkdownEditor height={128} lineNumbers={false} required ariaLabel="Komentar (Markdown)"
            placeholder="Tulis komentar. Mendukung Markdown."
            value={comment} onChange={setComment} />
          {msg && <p className="text-sm text-red-700">{msg}</p>}
          <button className="btn" disabled={busy}>{busy ? "Mengirim…" : "Kirim Komentar"}</button>
        </form>
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-700">
          <span>Login untuk menyukai dan berkomentar.</span>
          <Link href="/login" className="btn">Login</Link>
        </div>
      )}
    </div>
  );
}
