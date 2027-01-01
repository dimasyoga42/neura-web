"use client";
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../../components/Avatar";
import Markdown from "../../../components/Markdown";
import RichTextEditor from "../../../components/RichTextEditor";
import LikeButton from "../../../components/LikeButton";
import ShareButton from "../../../components/ShareButton";
import BuildStats, { BUILD_SLOT_LABELS, weaponLabel } from "../../../components/BuildStats";
import { formatTanggal } from "../../../lib/clientImage";
import GambarItem from "../../../components/GambarItem";
import IkonToram from "../../../components/IkonToram";
import { IKON_SLOT, IKON_SKILL_TREE, SKILL_TREE_DARI_SENJATA } from "../../../lib/aset-toram";

const REFINE_LABEL = (r) => (!r ? "" : r <= 9 ? ` +${r}` : ` +${"ABCDEFGHIJKL"[r - 10] || r}`);
function isOwner(session, row) {
  if (!session?.user || !row) return false;
  const email = (session.user.email || "").toLowerCase();
  return session.user.id === row.author_id || (email && email === (row.author_email || "").toLowerCase());
}
function canRemove(session, row) {
  return session?.user?.role === "admin" || isOwner(session, row);
}

export default function BuildDetailPage({ params }) {
  const { id } = use(params);
  const { data: session, status } = useSession();
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/builds/${id}`).then((r) => r.json()).then((d) => {
      setData(d);
      if (d.build) setForm({ name: d.build.name, description: d.build.description || "" });
    }).catch(() => setData({ error: "Gagal memuat build." }));
  }, [id]);
  useEffect(load, [load]);

  async function saveEdit(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const r = await fetch(`/api/builds/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setEditing(false); load(); }
    else setMsg(d.error || "Gagal menyimpan build.");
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
    const r = await fetch(`/api/builds/${id}/comments`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: comment }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setComment(""); load(); }
    else setMsg(d.error || "Gagal berkomentar.");
  }

  if (!data) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (data.error && !data.build)
    return (
      <div className="space-y-4">
        <div className="card border-[#44443f]/40 text-sm text-zinc-700">{data.error}</div>
        <Link href="/build" className="text-sm text-[#44443f] underline">Kembali ke daftar build</Link>
      </div>
    );

  const build = data.build;
  const cfg = build.data || {};
  const comments = build.comments || [];
  const openInCalculator = () => {
    try { localStorage.setItem("neura-kalkulator", JSON.stringify(cfg)); } catch { /* abaikan */ }
    location.href = "/kalkulator";
  };

  return (
    <div className="space-y-5">
      <Link href="/build" className="text-sm text-[#44443f] underline">← Semua build</Link>

      <div className="page-head">
        <p className="label inline-flex items-center gap-2"><IkonToram peta={IKON_SKILL_TREE} kunci={SKILL_TREE_DARI_SENJATA[cfg.weaponType]} ukuran={20} />Build Karakter · {weaponLabel(cfg)} · Lv {cfg.level || "-"}</p>
        <h1 className="page-title mt-1">{build.name}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Avatar name={build.author_name} src={build.author_avatar} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{build.author_name}</p>
            <p className="text-xs text-zinc-500">
              {formatTanggal(build.created_at)}
              {build.updated_at && build.updated_at !== build.created_at && <> · diedit {formatTanggal(build.updated_at)}</>}
            </p>
          </div>
          <ShareButton path={`/build/${build.id}`} label="Salin Link Build" />
          <button className="btn min-h-10 px-3.5" onClick={openInCalculator}>Buka di Kalkulator</button>
          {isOwner(session, build) && <button className="btn-ghost min-h-10 px-3" onClick={() => setEditing((v) => !v)}>Edit</button>}
          {canRemove(session, build) && (
            <button className="btn-ghost min-h-10 px-3 text-red-700" onClick={() => remove(`/api/builds/${id}`, () => (location.href = "/build"))}>Hapus</button>
          )}
        </div>
      </div>

      {editing && (
        <form onSubmit={saveEdit} className="card space-y-3">
          <p className="label">Edit Build</p>
          <input className="input" value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <RichTextEditor height={192} ariaLabel="Deskripsi build"
            placeholder="Deskripsi build…" value={form.description}
            onChange={(description) => setForm((f) => ({ ...f, description }))} />
          <p className="text-xs text-zinc-500">Untuk mengubah equipment/stat, buka build ini di Kalkulator, ubah, lalu simpan sebagai build baru atau timpa dari sana.</p>
          {msg && <p className="text-sm text-red-700">{msg}</p>}
          <div className="flex gap-2">
            <button className="btn" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
            <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>Batal</button>
          </div>
        </form>
      )}

      {build.description && (
        <article className="card"><Markdown text={build.description} /></article>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card space-y-4">
          <h2 className="label">Equipment &amp; Crysta</h2>
          <dl className="divide-y divide-[#e6e4dc]">
            {BUILD_SLOT_LABELS.map(([kind, label]) => {
              const s = cfg.slots?.[kind] || {};
              return (
                <div key={kind} className="py-3 first:pt-0 last:pb-0">
                  <dt className="label inline-flex items-center gap-2">
                    <IkonToram peta={IKON_SLOT} kunci={kind} ukuran={18} />
                    {label}
                  </dt>
                  <dd className="mt-1.5 flex items-center gap-3 font-medium">
                    {s.name ? <GambarItem id={s.itemId} nama={s.name} kategori={s.itemCategory} ukuran={44} /> : null}
                    <span>
                      {s.name || <span className="text-zinc-400">Kosong</span>}
                      {s.name && REFINE_LABEL(s.refine)}
                    </span>
                  </dd>
                  {s.effects && <dd className="mt-1 whitespace-pre-line font-mono text-[13px] leading-relaxed text-zinc-600">{s.effects}</dd>}
                  {s.crystaName && (
                    <dd className="mt-2 text-sm">
                      <span className="inline-flex items-center gap-2.5">
                        <GambarItem id={s.crystaId} nama={s.crystaName} kategori={s.crystaCategory} ukuran={32} />
                        <span><span className="badge mr-2">Crysta</span>{s.crystaName}</span>
                      </span>
                      {s.crystaEffects && <span className="mt-1 block whitespace-pre-line font-mono text-[13px] leading-relaxed text-zinc-600">{s.crystaEffects}</span>}
                    </dd>
                  )}
                </div>
              );
            })}
          </dl>
          <div className="border-t border-[#e6e4dc] pt-3">
            <p className="label">Stat Karakter</p>
            <p className="mt-1 font-mono text-sm">
              {Object.entries(cfg.stats || {}).map(([k, v]) => `${k} ${v}`).join(" · ")}
            </p>
            {cfg.custom && (
              <>
                <p className="label mt-3">Stat Custom / Buff</p>
                <p className="mt-1 whitespace-pre-line font-mono text-[13px] leading-relaxed text-zinc-600">{cfg.custom}</p>
              </>
            )}
          </div>
        </section>

        <aside className="card lg:sticky lg:top-24">
          <h2 className="label">Status Terhitung</h2>
          <div className="mt-3"><BuildStats data={cfg} /></div>
          <div className="mt-4 flex items-center gap-2 border-t border-[#e6e4dc] pt-4">
            <LikeButton key={`${build.like_count}-${build.liked_by_me}`} postId={build.id}
              endpoint={`/api/builds/${build.id}/like`} initialCount={build.like_count || 0} initialLiked={build.liked_by_me} />
            <span className="text-sm text-zinc-500">{comments.length} komentar</span>
            <span className="ml-auto"><ShareButton path={`/build/${build.id}`} /></span>
          </div>
        </aside>
      </div>

      <section id="komentar" className="mx-auto max-w-3xl space-y-3">
        <h2 className="font-serif text-xl font-semibold">Komentar ({comments.length})</h2>
        {comments.map((c) => (
          <article key={c.id} className="card flex gap-3">
            <Avatar name={c.author_name} src={c.author_avatar} size={40} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{c.author_name}</span>
                <span className="text-xs text-zinc-500">{formatTanggal(c.created_at)}</span>
                {canRemove(session, c) && (
                  <button className="ml-auto text-xs text-red-700 underline" onClick={() => remove(`/api/builds/comments/${c.id}`, load)}>Hapus</button>
                )}
              </p>
              <div className="mt-2"><Markdown text={c.body} /></div>
            </div>
          </article>
        ))}
        {!comments.length && <p className="text-sm text-zinc-500">Belum ada komentar.</p>}

        {status === "authenticated" ? (
          <form onSubmit={sendComment} className="card space-y-3">
            <div className="flex items-center gap-3">
              <Avatar name={session.user?.name} src={session.user?.image} size={36} />
              <p className="label">Komentar sebagai {session.user?.name}</p>
            </div>
            <RichTextEditor height={128} required ariaLabel="Komentar"
              placeholder="Tulis komentar…"
              value={comment} onChange={setComment} />
            {msg && <p className="text-sm text-red-700">{msg}</p>}
            <button className="btn" disabled={busy}>{busy ? "Mengirim…" : "Kirim Komentar"}</button>
          </form>
        ) : (
          <div className="card flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-700">
            <span>Login untuk menyukai dan berkomentar. Link build ini bisa dibagikan ke siapa saja.</span>
            <Link href="/login" className="btn">Login</Link>
          </div>
        )}
      </section>
    </div>
  );
}
