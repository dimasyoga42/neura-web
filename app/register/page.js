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
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="text-3xl font-extrabold">Daftar Neura</h1>
      <form onSubmit={submit} className="card space-y-3">
        <input className="input" placeholder="Nama" value={form.name} onChange={set("name")} />
        <input className="input" type="email" placeholder="Email" value={form.email} onChange={set("email")} required />
        <input className="input" type="password" placeholder="Password (min. 6 karakter)" value={form.password} onChange={set("password")} required />
        {msg && <p className="text-sm text-amber-200">{msg}</p>}
        <button className="btn w-full justify-center">Daftar</button>
      </form>
      <p className="text-sm text-slate-400">User pertama otomatis jadi admin. Sudah punya akun? <Link href="/login" className="text-teal-300 underline">Login</Link></p>
    </div>
  );
}
