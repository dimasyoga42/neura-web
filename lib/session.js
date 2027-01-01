import { getServerSession } from "next-auth";
import { authOptions } from "./auth";

// Sesi aman: bila NEXTAUTH_SECRET belum terisi, anggap tamu (bukan error 500).
export async function safeSession() {
  try {
    return await getServerSession(authOptions);
  } catch {
    return null;
  }
}
