"use client";
import { useState } from "react";
import Link from "next/link";

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [msg, setMsg] = useState("");
  async function submit(e) {
    e.preventDefault(); setMsg("");
    const r = await fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json();
    setMsg(r.ok ? `Berhasil daftar sebagai ${d.role}. Silakan login.` : d.error);
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="mx-auto w-full max-w-md space-y-5 pt-2 sm:pt-8">
      <div><p className="label">Akun</p><h1 className="page-title mt-1">Daftar Neura</h1></div>
      <form onSubmit={submit} className="card space-y-3 border-t-4 border-t-[#b4832f] p-6 shadow-[0_16px_40px_rgba(22,26,32,0.10)] sm:p-7">
        <input className="input" placeholder="Nama" value={form.name} onChange={set("name")} />
        <input className="input" type="email" placeholder="Email" value={form.email} onChange={set("email")} required />
        <input className="input" type="password" placeholder="Password (min. 6 karakter)" value={form.password} onChange={set("password")} required />
        {msg && <p className="text-sm text-zinc-700">{msg}</p>}
        <button className="btn w-full justify-center">Daftar</button>
      </form>
      <p className="text-sm text-zinc-500">User pertama otomatis jadi admin. Sudah punya akun? <Link href="/login" className="text-[#33506e] underline">Login</Link></p>
    </div>
  );
}
