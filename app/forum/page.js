"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../components/Avatar";
import MarkdownEditor from "../../components/MarkdownEditor";
import { formatTanggal, excerpt } from "../../lib/clientImage";

export default function ForumPage() {
  const { data: session, status } = useSession();
  const [data, setData] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", body: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch("/api/forum").then((r) => r.json()).then(setData).catch(() => setData({ topics: [], error: "Gagal memuat forum." }));
  }, []);
  useEffect(load, [load]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const r = await fetch("/api/forum", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok && d.id) location.href = `/forum/${d.id}`;
    else setMsg(d.error || "Gagal membuat topik.");
  }

  return (
    <div className="space-y-5">
      <div className="page-head flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Komunitas</p>
          <h1 className="page-title mt-1">Forum Neura</h1>
          <p className="mt-1 text-sm text-zinc-500">Diskusi Toram Online. Tamu bisa membaca, user login bisa membuat topik dan membalas.</p>
        </div>
        {status === "authenticated" ? (
          <button className="btn" onClick={() => setShowForm((v) => !v)}>{showForm ? "Tutup Form" : "Buat Topik"}</button>
        ) : (
          <Link href="/login" className="btn">Login untuk Berdiskusi</Link>
        )}
      </div>

      {data?.error && <div className="card border-[#364f6a]/40 text-sm text-zinc-700">{data.error}</div>}

      {showForm && session && (
        <form onSubmit={submit} className="card space-y-3">
          <p className="label">Topik Baru</p>
          <input className="input" placeholder="Judul topik" value={form.title} maxLength={160}
            onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <MarkdownEditor height={224} required ariaLabel="Isi topik (Markdown)"
            placeholder={"Isi topik. Mendukung Markdown: **tebal**, *miring*, - daftar, > kutipan."}
            value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} />
          {msg && <p className="text-sm text-red-700">{msg}</p>}
          <button className="btn" disabled={busy}>{busy ? "Mengirim…" : "Terbitkan Topik"}</button>
        </form>
      )}

      {!data ? (
        <p className="text-sm text-zinc-500">Memuat…</p>
      ) : data.topics?.length ? (
        <div className="divide-y divide-[#dddad2] rounded-lg border border-[#dddad2] bg-[#fffefb]">
          {data.topics.map((t) => (
            <article key={t.id} className="flex gap-3 p-4 transition-colors hover:bg-[#f3f2ee]/70 sm:p-5">
              <Avatar name={t.author_name} src={t.author_avatar} size={40} />
              <div className="min-w-0 flex-1">
                <Link href={`/forum/${t.id}`} className="font-serif text-lg font-semibold leading-snug text-[#17191c] hover:text-[#364f6a]">
                  {t.title}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{excerpt(t.body)}</p>
                <p className="mt-2 text-xs text-zinc-500">
                  {t.author_name} · {formatTanggal(t.created_at)} · {t.reply_count || 0} balasan
                  {t.last_reply_at !== t.created_at && <> · aktivitas terakhir {formatTanggal(t.last_reply_at)}</>}
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !data.error && <div className="card text-sm text-zinc-600">Belum ada topik. {session ? "Buat topik pertama lewat tombol di atas." : "Login lalu buat topik pertama."}</div>
      )}
    </div>
  );
}
