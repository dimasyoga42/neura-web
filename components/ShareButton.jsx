"use client";
import { useState } from "react";

// Tombol salin link publik (build/blog/forum).
export default function ShareButton({ path, label = "Salin Link" }) {
  const [copied, setCopied] = useState(false);

  async function copy(e) {
    e.preventDefault();
    const url = `${location.origin}${path}`;
    try {
      if (navigator.share) {
        await navigator.share({ url });
        return;
      }
      throw new Error("no-share");
    } catch (err) {
      if (err?.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        prompt("Salin link ini:", url);
        return;
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button onClick={copy} className="btn-ghost min-h-10 px-3" title="Bagikan link publik">
      {copied ? "Link Tersalin" : label}
    </button>
  );
}
