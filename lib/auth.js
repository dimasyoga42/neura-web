import CredentialsProvider from "next-auth/providers/credentials";
import GithubProvider from "next-auth/providers/github";
import bcrypt from "bcryptjs";
import { getSupabase, supabaseWritable } from "./supabase";

const providers = [
  CredentialsProvider({
    name: "Akun Neura",
    credentials: { email: { label: "Email / Username", type: "text" }, password: { label: "Password", type: "password" } },
    async authorize(cred) {
      const id = (cred?.email || "").trim().toLowerCase();
      const pass = cred?.password || "";
      // 1) User dari tabel web_users Supabase (bcrypt), bila terkonfigurasi.
      if (supabaseWritable() && id.includes("@")) {
        try {
          const { data } = await getSupabase().from("web_users").select("*").eq("email", id).maybeSingle();
          if (data && (await bcrypt.compare(pass, data.password_hash))) {
            return { id: data.id, name: data.name || data.email, email: data.email, role: data.role, image: data.avatar_url || "" };
          }
        } catch { /* tabel belum dibuat -> fallback env di bawah */ }
      }
      // 2) Fallback admin dari env.
      const user = process.env.ADMIN_USERNAME || "admin";
      if (process.env.ADMIN_PASSWORD && id === user.toLowerCase() && pass === process.env.ADMIN_PASSWORD) {
        return { id: "admin-env", name: user, role: "admin" };
      }
      return null;
    },
  }),
];
if (process.env.GITHUB_ID && process.env.GITHUB_SECRET) {
  providers.push(GithubProvider({ clientId: process.env.GITHUB_ID, clientSecret: process.env.GITHUB_SECRET }));
}

export const authOptions = {
  providers,
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ profile }) {
      const allow = (process.env.ADMIN_GITHUB_USERS || "").split(",").map((s) => s.trim()).filter(Boolean);
      if (profile?.login && allow.length && !allow.includes(profile.login)) return false;
      return true;
    },
    async jwt({ token, user, profile, trigger, session }) {
      if (user) {
        token.role = user.role || (profile?.login ? "admin" : "user");
        token.uid = user.id || token.sub || "";
        if (user.image !== undefined) token.picture = user.image || null;
      }
      // Ganti nama/foto profil dari halaman /profil tanpa login ulang.
      if (trigger === "update" && session) {
        if (typeof session.name === "string" && session.name.trim()) token.name = session.name.trim();
        if (session.image !== undefined) token.picture = session.image || null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role || "user";
        session.user.id = token.uid || token.sub || "";
        session.user.image = token.picture || "";
      }
      return session;
    },
  },
};
