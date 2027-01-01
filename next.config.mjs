/** @type {import('next').NextConfig} */
export default {
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
  // youtubei.js (pencarian musik InnerTube) dibiarkan sebagai paket
  // eksternal server supaya tidak ikut dibundel webpack; di Vercel
  // ia dimuat langsung dari node_modules saat runtime.
  serverExternalPackages: ["youtubei.js"],
};
