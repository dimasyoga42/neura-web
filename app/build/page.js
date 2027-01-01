"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../components/Avatar";
import LikeButton from "../../components/LikeButton";
import ShareButton from "../../components/ShareButton";
import { computeBuild, weaponLabel, fmtNum } from "../../components/BuildStats";
import { formatTanggal, excerpt } from "../../lib/clientImage";

export default function BuildListPage() {
  const { status } = useSession();
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    fetch("/api/builds").then((r) => r.json()).then(setData).catch(() => setData({ builds: [], error: "Gagal memuat build." }));
  }, []);
  useEffect(load, [load]);

  return (
    <div className="space-y-5">
      <div className="page-head flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Build Karakter</p>
          <h1 className="page-title mt-1">Build Komunitas</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Build dari kalkulator stat: equipment, senjata, stat, dan crysta. Semua orang bisa melihat dan membagikan link-nya;
            user login bisa menyimpan build, menyukai, dan berkomentar.
          </p>
        </div>
        <Link href="/kalkulator" className="btn">{status === "authenticated" ? "Buat Build di Kalkulator" : "Buka Kalkulator"}</Link>
      </div>

      {data?.error && <div className="card border-[#33506e]/40 text-sm text-zinc-700">{data.error}</div>}

      {!data ? (
        <p className="text-sm text-zinc-500">Memuat…</p>
      ) : data.builds?.length ? (
        <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.builds.map((b) => {
            const r = computeBuild(b.data);
            const stats = b.data?.stats || {};
            return (
              <article key={b.id} className="card space-y-3">
                <div>
                  <Link href={`/build/${b.id}`} className="block font-serif text-xl font-semibold leading-snug hover:text-[#33506e]">
                    {b.name}
                  </Link>
                  <p className="mt-1 flex flex-wrap gap-1.5">
                    <span className="badge">{weaponLabel(b.data)}</span>
                    <span className="badge">Lv {b.data?.level || "-"}</span>
                    {["STR", "INT", "VIT", "AGI", "DEX"].filter((k) => Number(stats[k]) > 1).map((k) => (
                      <span key={k} className="badge">{k} {stats[k]}</span>
                    ))}
                  </p>
                </div>
                {b.description && <p className="line-clamp-2 text-sm text-zinc-600">{excerpt(b.description)}</p>}
                {r && (
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {[["ATK", fmtNum(r.atk)], ["MATK", fmtNum(r.matk)], ["CR", fmtNum(r.critRate)], ["CD", `${fmtNum(r.critDmg)}%`]].map(([k, v]) => (
                      <div key={k} className="rounded-lg border border-[#e0dbce] bg-[#f4f1ea] px-1 py-2">
                        <p className="label">{k}</p>
                        <p className="font-mono text-sm font-semibold">{v}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2.5">
                  <Avatar name={b.author_name} src={b.author_avatar} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{b.author_name}</p>
                    <p className="text-xs text-zinc-500">{formatTanggal(b.created_at)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-[#e0dbce] pt-3">
                  <LikeButton postId={b.id} endpoint={`/api/builds/${b.id}/like`} initialCount={b.like_count || 0} initialLiked={b.liked_by_me} />
                  <Link href={`/build/${b.id}#komentar`} className="btn-ghost min-h-10 px-3">Komentar {b.comment_count || 0}</Link>
                  <ShareButton path={`/build/${b.id}`} />
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        !data.error && (
          <div className="card text-sm text-zinc-600">
            Belum ada build. Atur equipment di <Link href="/kalkulator" className="text-[#33506e] underline">Kalkulator Stat</Link>,
            lalu simpan sebagai build (perlu login).
          </div>
        )
      )}
    </div>
  );
}
