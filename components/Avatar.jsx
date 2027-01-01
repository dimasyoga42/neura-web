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
        className={`shrink-0 rounded-full border border-[#dddad2] bg-[#f3f2ee] object-cover ${className}`}
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={style}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[#364f6a]/30 bg-[#364f6a]/10 font-mono font-semibold text-[#364f6a] ${size >= 64 ? "text-xl" : "text-xs"} ${className}`}
    >
      {initials}
    </span>
  );
}
