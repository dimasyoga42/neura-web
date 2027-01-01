"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [err, setErr] = useState("");
  async function submit(e) {
    e.preventDefault(); setErr("");
    const r = await signIn("credentials", { email, password, redirect: false });
    if (r?.error) setErr("Login gagal. Cek email/username dan password.");
    else location.href = "/admin";
  }
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="text-3xl font-extrabold">Login Neura</h1>
      <form onSubmit={submit} className="card space-y-3">
        <input className="input" placeholder="Email (atau username admin env)" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {err && <p className="text-sm text-red-300">{err}</p>}
        <button className="btn w-full justify-center">Masuk</button>
        <button type="button" className="btn-ghost w-full justify-center" onClick={() => signIn("github", { callbackUrl: "/admin" })}>Masuk dengan GitHub</button>
      </form>
      <p className="text-sm text-slate-400">Belum punya akun? <Link href="/register" className="text-teal-300 underline">Daftar</Link></p>
    </div>
  );
}
