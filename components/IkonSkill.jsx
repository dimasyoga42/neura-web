// Icon satu skill dari sprite sheet lokal (public/icons/skill/).
// Sel 40x40 pada koordinat x/y dari data Raffy Club; ditampilkan
// apa adanya lewat background-image + background-position.
// Skill tanpa icon di sumber (5 dari 503) memakai icon tree-nya
// sebagai penanda, bukan gambar karangan.
export default function IkonSkill({ skill, iconTree = null, ukuran = 40 }) {
  const icon = skill?.icon;
  if (!icon) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex shrink-0 items-center justify-center rounded-md border border-[#e6e4dc] bg-[#f7f6f2]"
        style={{ width: ukuran, height: ukuran }}
      >
        {iconTree ? (
          <img src={iconTree} alt="" width={ukuran - 8} height={ukuran - 8} loading="lazy" decoding="async" className="opacity-60" />
        ) : null}
      </span>
    );
  }
  const skala = ukuran / (icon.size || 40);
  return (
    <span
      role="img"
      aria-label={`Icon skill ${skill.name}`}
      className="inline-block shrink-0 rounded-md border border-[#e6e4dc] bg-[#f7f6f2] bg-no-repeat"
      style={{
        width: ukuran,
        height: ukuran,
        backgroundImage: `url(${icon.sheet})`,
        backgroundPosition: `${-icon.x * skala}px ${-icon.y * skala}px`,
        backgroundSize: icon.width ? `${icon.width * skala}px ${icon.height * skala}px` : "auto",
      }}
    />
  );
}
