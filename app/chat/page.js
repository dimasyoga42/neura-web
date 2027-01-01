"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "../../components/Avatar";

// Chat global komunitas: tamu boleh membaca, user login bisa mengirim.
// Polling ringan tiap 4 detik (berhenti saat tab tidak aktif) memakai
// kursor waktu; Supabase Realtime tidak dipakai supaya tabel tidak perlu
// policy anon. Riwayat awal 100 pesan, tombol untuk memuat yang lama.
export default function ChatPage() {
  const { data: session, status } = useSession();
  const [messages, setMessages] = useState([]);
  const [info, setInfo] = useState(null);
  const [teks, setTeks] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState("");
  const [memuatLama, setMemuatLama] = useState(false);
  const [adaLama, setAdaLama] = useState(true);
  const daftarRef = useRef(null);
  const terakhirRef = useRef(null);

  const gabung = useCallback((baru, diAwal = false) => {
    setMessages((lama) => {
      const ids = new Set(lama.map((m) => m.id));
      const segar = baru.filter((m) => !ids.has(m.id));
      const hasil = diAwal ? [...segar, ...lama] : [...lama, ...segar];
      hasil.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      terakhirRef.current = hasil.length ? hasil[hasil.length - 1].created_at : null;
      return hasil;
    });
  }, []);

  const muatAwal = useCallback(async () => {
    try {
      const r = await fetch("/api/chat");
      const d = await r.json();
      setInfo(d);
      if (d.messages) {
        setMessages(d.messages);
        terakhirRef.current = d.messages.length ? d.messages[d.messages.length - 1].created_at : null;
        setAdaLama(d.messages.length >= 100);
      }
    } catch {
      setGalat("Gagal memuat chat. Periksa koneksi lalu muat ulang.");
    }
  }, []);

  useEffect(() => { muatAwal(); }, [muatAwal]);

  useEffect(() => {
    const id = setInterval(async () => {
      if (document.hidden || !terakhirRef.current) return;
      try {
        const r = await fetch(`/api/chat?after=${encodeURIComponent(terakhirRef.current)}`);
        const d = await r.json();
        if (d.messages?.length) gabung(d.messages);
      } catch { /* polling berikutnya mencoba lagi */ }
    }, 4000);
    return () => clearInterval(id);
  }, [gabung]);

  useEffect(() => {
    const el = daftarRef.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 240) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  async function muatLebihLama() {
    if (!messages.length || memuatLama) return;
    setMemuatLama(true);
    try {
      const r = await fetch(`/api/chat?before=${encodeURIComponent(messages[0].created_at)}`);
      const d = await r.json();
      if (d.messages?.length) {
        gabung(d.messages, true);
        if (d.messages.length < 100) setAdaLama(false);
      } else setAdaLama(false);
    } catch {
      setGalat("Gagal memuat pesan lama.");
    } finally {
      setMemuatLama(false);
    }
  }

  async function kirim(e) {
    e.preventDefault();
    const body = teks.trim();
    if (!body || mengirim) return;
    setMengirim(true);
    setGalat("");
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Gagal mengirim pesan.");
      setTeks("");
      if (d.message) gabung([d.message]);
    } catch (err) {
      setGalat(err.message);
    } finally {
      setMengirim(false);
    }
  }

  async function hapus(id) {
    try {
      const r = await fetch(`/api/chat/${id}`, { method: "DELETE" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Gagal menghapus pesan.");
      setMessages((lama) => lama.filter((m) => m.id !== id));
    } catch (err) {
      setGalat(err.message);
    }
  }

  const isAdmin = session?.user?.role === "admin";
  const fmtWaktu = (iso) =>
    new Date(iso).toLocaleString("id-ID", {
      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
    });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <div className="page-head">
        <p className="label">Komunitas</p>
        <h1 className="page-title mt-1">Chat Global</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Satu ruangan untuk semua pemain. Tamu boleh membaca; login untuk ikut mengirim pesan.
        </p>
      </div>

      {info && !info.configured && (
        <div className="card text-zinc-700">Supabase belum dikonfigurasi, jadi chat belum bisa dipakai.</div>
      )}
      {info?.missing && <div className="card text-zinc-700">{info.error}</div>}
      {galat && <p className="text-sm text-red-700" role="alert">{galat}</p>}

      <section aria-label="Pesan chat global" className="border-y border-[#e6e4dc]">
        {adaLama && messages.length > 0 && (
          <div className="py-3 text-center">
            <button type="button" className="btn-ghost min-h-10 px-4" onClick={muatLebihLama} disabled={memuatLama}>
              {memuatLama ? "Memuat…" : "Muat pesan lebih lama"}
            </button>
          </div>
        )}
        <div ref={daftarRef} className="max-h-[60vh] divide-y divide-[#e6e4dc] overflow-y-auto">
          {messages.map((m) => (
            <article key={m.id} className="flex items-start gap-3 py-3.5">
              <Avatar name={m.author_name} src={m.author_avatar} size={36} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-semibold">{m.author_name}</span>
                  <time dateTime={m.created_at} className="text-xs text-zinc-400">{fmtWaktu(m.created_at)}</time>
                  {(m.mine || isAdmin) && (
                    <button type="button" onClick={() => hapus(m.id)}
                      className="text-xs font-medium text-zinc-400 underline-offset-2 hover:text-red-700 hover:underline">
                      Hapus
                    </button>
                  )}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-700">{m.body}</p>
              </div>
            </article>
          ))}
          {info && !info.missing && messages.length === 0 && (
            <p className="py-10 text-center text-sm text-zinc-500">Belum ada pesan. {session ? "Kirim pesan pertama di bawah." : "Login lalu kirim pesan pertama."}</p>
          )}
          {!info && <p className="py-10 text-center text-sm text-zinc-500">Memuat chat…</p>}
        </div>
      </section>

      {status === "authenticated" ? (
        <form onSubmit={kirim} className="flex items-end gap-2">
          <label className="sr-only" htmlFor="pesan-chat">Tulis pesan</label>
          <textarea
            id="pesan-chat"
            className="input max-h-32 flex-1 resize-y"
            rows={2}
            maxLength={500}
            placeholder="Tulis pesan… (maks 500 karakter)"
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); kirim(e); }
            }}
          />
          <button type="submit" className="btn min-h-11 px-5" disabled={mengirim || !teks.trim()}>
            {mengirim ? "Mengirim…" : "Kirim"}
          </button>
        </form>
      ) : status === "loading" ? (
        <p className="text-sm text-zinc-500">Memeriksa status login…</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-700">
          <p className="mr-auto">Login untuk ikut mengirim pesan.</p>
          <Link href="/login" className="btn min-h-10 px-4">Login</Link>
          <Link href="/register" className="btn-ghost min-h-10 px-4">Daftar</Link>
        </div>
      )}
    </div>
  );
}
