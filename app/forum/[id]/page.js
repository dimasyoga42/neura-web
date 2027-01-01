"use client";
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../../components/Avatar";
import Markdown from "../../../components/Markdown";
import MarkdownEditor from "../../../components/MarkdownEditor";
import { formatTanggal } from "../../../lib/clientImage";

function isMine(session, row) {
  if (!session?.user || !row) return false;
  const email = (session.user.email || "").toLowerCase();
  return session.user.role === "admin" || session.user.id === row.author_id || (email && email === (row.author_email || "").toLowerCase());
}

export default function ForumTopicPage({ params }) {
  const { id } = use(params);
  const { data: session, status } = useSession();
  const [data, setData] = useState(null);
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/forum/${id}`).then((r) => r.json()).then(setData).catch(() => setData({ error: "Gagal memuat topik." }));
  }, [id]);
  useEffect(load, [load]);

  async function reply(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const r = await fetch(`/api/forum/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setBody(""); load(); }
    else setMsg(d.error || "Gagal membalas.");
  }

  async function remove(url, after) {
    if (!confirm("Hapus permanen?")) return;
    const r = await fetch(url, { method: "DELETE" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) after();
    else alert(d.error || "Gagal menghapus.");
  }

  if (!data) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (data.error && !data.topic)
    return (
      <div className="space-y-4">
        <div className="card border-[#364f6a]/40 text-sm text-zinc-700">{data.error}</div>
        <Link href="/forum" className="text-sm text-[#364f6a] underline">Kembali ke forum</Link>
      </div>
    );

  const { topic, replies } = data;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/forum" className="text-sm text-[#364f6a] underline">← Semua topik</Link>
      <article className="card">
        <p className="label">Topik Forum</p>
        <h1 className="page-title mt-1">{topic.title}</h1>
        <div className="mt-4 flex items-center gap-3 border-b border-[#dddad2] pb-4">
          <Avatar name={topic.author_name} src={topic.author_avatar} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{topic.author_name}</p>
            <p className="text-xs text-zinc-500">{formatTanggal(topic.created_at)}</p>
          </div>
          {isMine(session, topic) && (
            <button className="btn-ghost min-h-10 px-3 text-red-700" onClick={() => remove(`/api/forum/${id}`, () => (location.href = "/forum"))}>
              Hapus Topik
            </button>
          )}
        </div>
        <div className="pt-4"><Markdown text={topic.body} /></div>
      </article>

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold">{replies.length} Balasan</h2>
        {replies.map((r) => (
          <article key={r.id} className="card flex gap-3">
            <Avatar name={r.author_name} src={r.author_avatar} size={40} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{r.author_name}</span>
                <span className="text-xs text-zinc-500">{formatTanggal(r.created_at)}</span>
                {isMine(session, r) && (
                  <button className="ml-auto text-xs text-red-700 underline" onClick={() => remove(`/api/forum/replies/${r.id}`, load)}>Hapus</button>
                )}
              </p>
              <div className="mt-2"><Markdown text={r.body} /></div>
            </div>
          </article>
        ))}
        {!replies.length && <p className="text-sm text-zinc-500">Belum ada balasan.</p>}
      </section>

      {status === "authenticated" ? (
        <form onSubmit={reply} className="card space-y-3">
          <div className="flex items-center gap-3">
            <Avatar name={session.user?.name} src={session.user?.image} size={36} />
            <p className="label">Balas sebagai {session.user?.name}</p>
          </div>
          <MarkdownEditor height={144} lineNumbers={false} required ariaLabel="Balasan (Markdown)"
            placeholder="Tulis balasan. Mendukung Markdown."
            value={body} onChange={setBody} />
          {msg && <p className="text-sm text-red-700">{msg}</p>}
          <button className="btn" disabled={busy}>{busy ? "Mengirim…" : "Kirim Balasan"}</button>
        </form>
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-700">
          <span>Login untuk ikut membalas topik ini.</span>
          <Link href="/login" className="btn">Login</Link>
        </div>
      )}
    </div>
  );
}
