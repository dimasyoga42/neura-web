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
    <div className="mx-auto w-full max-w-md space-y-5 pt-2 sm:pt-8">
      <div><p className="label">Akun</p><h1 className="page-title mt-1">Login Neura</h1></div>
      <form onSubmit={submit} className="card space-y-3 border-t-4 border-t-[#b4832f] p-6 shadow-[0_16px_40px_rgba(22,26,32,0.10)] sm:p-7">
        <input className="input" placeholder="Email (atau username admin env)" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button className="btn w-full justify-center">Masuk</button>
        <button type="button" className="btn-ghost w-full justify-center" onClick={() => signIn("github", { callbackUrl: "/admin" })}>Masuk dengan GitHub</button>
      </form>
      <p className="text-sm text-zinc-500">Belum punya akun? <Link href="/register" className="text-[#33506e] underline">Daftar</Link></p>
    </div>
  );
}
