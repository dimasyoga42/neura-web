"use client";

// Avatar user: foto profil bila ada, selain itu inisial nama.
export default function Avatar({ name = "", src = "", size = 36, className = "" }) {
  const initials = String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "?";
  const style = { width: size, height: size };
  if (src) {
    return (
      <img
        src={src}
        alt={name ? `Foto profil ${name}` : "Foto profil"}
        style={style}
        className={`shrink-0 rounded-full border border-[#e6e4dc] bg-[#f7f6f2] object-cover ${className}`}
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={style}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[#44443f]/30 bg-[#44443f]/10 font-mono font-semibold text-[#44443f] ${size >= 64 ? "text-xl" : "text-xs"} ${className}`}
    >
      {initials}
    </span>
  );
}
