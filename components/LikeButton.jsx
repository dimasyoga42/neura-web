"use client";
import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

// Tombol suka artikel blog (toggle, khusus user login).
export default function LikeButton({ postId, initialCount = 0, initialLiked = false, endpoint }) {
  const { status } = useSession();
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(initialLiked);
  const [busy, setBusy] = useState(false);

  if (status !== "authenticated") {
    return (
      <Link href="/login" title="Login untuk menyukai" className="btn-ghost min-h-10 px-3">
        <span aria-hidden="true">♡</span> {count}
      </Link>
    );
  }

  async function toggle(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const r = await fetch(endpoint || `/api/blog/${postId}/like`, { method: "POST" });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) {
      setLiked(d.liked);
      setCount(d.like_count);
    } else alert(d.error || "Gagal menyukai artikel.");
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={liked}
      title={liked ? "Batalkan suka" : "Sukai artikel"}
      className={`btn-ghost min-h-10 px-3 ${liked ? "border-[#33506e] bg-[#33506e]/10 font-semibold text-[#33506e]" : ""}`}
    >
      <span aria-hidden="true">{liked ? "♥" : "♡"}</span> {count}
    </button>
  );
}
