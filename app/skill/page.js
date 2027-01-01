import Link from "next/link";
import IkonSkill from "../../components/IkonSkill";
import {
  META_SKILL, TREE_SKILL, LABEL_GRUP_SKILL, cariTree, skillPerTree, cariSkill,
} from "../../lib/skills";

export const metadata = {
  title: "Database Skill — Neura Sigma",
  description: "Database skill Toram Online: 503 skill dari 36 skill tree, lengkap dengan icon, MP cost, dan deskripsi. Data Raffy Club.",
};

function BarisSkill({ skill, tampilTree = false }) {
  const tree = cariTree(skill.tree);
  const meta = [
    skill.tier != null ? `Tier ${skill.tier}` : null,
    skill.activation_type,
    skill.damage_type,
    skill.element,
    skill.mp_cost_text ? `MP ${skill.mp_cost_text}` : null,
    skill.range ? `Jangkauan ${skill.range}` : null,
  ].filter(Boolean);
  return (
    <li className="flex gap-3.5 py-4 sm:gap-4">
      <IkonSkill skill={skill} iconTree={tree?.icon} />
      <div className="min-w-0">
        <h3 className="font-serif text-[1.05rem] font-semibold leading-snug tracking-tight text-[#1c1c1a]">
          {skill.name}
          {tampilTree && tree ? (
            <Link
              href={`/skill?tree=${tree.key}`}
              className="ml-2 align-middle font-sans text-xs font-medium text-zinc-500 underline decoration-[#a97a2f]/50 underline-offset-4 hover:text-[#1c1c1a]"
            >
              {tree.name}
            </Link>
          ) : null}
        </h3>
        {meta.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-1.5">
            {meta.map((m) => (
              <span key={m} className="badge">{m}</span>
            ))}
          </p>
        )}
        {skill.description && (
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-zinc-600">{skill.description}</p>
        )}
        {skill.availability && (
          <p className="mt-1 text-xs text-zinc-500">{skill.availability}</p>
        )}
      </div>
    </li>
  );
}

// /skill — database skill dari snapshot lokal Raffy Club (lib/skills.js).
// Pilih tree lewat ?tree=<kunci>, cari lintas tree lewat ?q=<kata>.
export default async function SkillPage({ searchParams }) {
  const params = (await searchParams) || {};
  const q = String(params.q || "").trim().slice(0, 100);
  const treeDipilih = q ? null : cariTree(params.tree) || TREE_SKILL[0];
  const hasil = q ? cariSkill(q) : skillPerTree(treeDipilih.key) || [];

  return (
    <div className="space-y-8">
      <div className="page-head">
        <p className="label">Indeks Skill</p>
        <h1 className="page-title mt-1">Database Skill</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-zinc-600">
          {META_SKILL.skill_count} skill dari {META_SKILL.tree_count} skill tree Toram Online,
          lengkap dengan icon, MP cost, dan deskripsi. Pilih tree di bawah atau cari nama skill
          lintas tree.
        </p>
      </div>

      <form action="/skill" method="get" className="flex max-w-xl gap-2">
        <input
          className="input"
          type="search"
          name="q"
          defaultValue={q}
          maxLength={100}
          placeholder="Cari nama skill, mis. Rampage…"
          aria-label="Cari skill"
        />
        <button type="submit" className="btn shrink-0">Cari</button>
        {q && (
          <Link href="/skill" className="btn-ghost shrink-0">Reset</Link>
        )}
      </form>

      <section aria-label="Daftar skill tree">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#e6e4dc] bg-[#e6e4dc] sm:grid-cols-3 lg:grid-cols-4">
          {TREE_SKILL.map((tree) => {
            const aktif = treeDipilih?.key === tree.key;
            return (
              <Link
                key={tree.key}
                href={`/skill?tree=${tree.key}`}
                aria-current={aktif ? "page" : undefined}
                className={`flex items-center gap-3 px-3.5 py-3 transition-colors ${
                  aktif ? "bg-[#f7f3e8]" : "bg-white hover:bg-[#f7f6f2]"
                }`}
              >
                <img
                  src={tree.icon}
                  alt=""
                  aria-hidden="true"
                  width={32}
                  height={32}
                  loading="lazy"
                  decoding="async"
                  className="shrink-0"
                />
                <span className="min-w-0">
                  <span className={`block truncate text-sm ${aktif ? "font-semibold text-[#1c1c1a]" : "font-medium text-[#44443f]"}`}>
                    {tree.name}
                  </span>
                  <span className="block text-xs text-zinc-500">
                    {LABEL_GRUP_SKILL[tree.group] || tree.group} · {tree.skill_count} skill
                  </span>
                </span>
                {aktif && <span aria-hidden="true" className="ml-auto h-6 w-0.5 shrink-0 bg-[#a97a2f]" />}
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-label={q ? "Hasil pencarian skill" : `Skill tree ${treeDipilih.name}`}>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-[#e6e4dc] pb-3">
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#1c1c1a]">
            {q ? `Hasil untuk “${q}”` : `${treeDipilih.name} Skills`}
          </h2>
          <p className="text-sm text-zinc-500">
            {hasil.length} skill
            {!q && treeDipilih ? ` · ${LABEL_GRUP_SKILL[treeDipilih.group] || treeDipilih.group}` : ""}
          </p>
        </div>
        {hasil.length === 0 ? (
          <p className="py-8 text-sm leading-relaxed text-zinc-600">
            Tidak ada skill yang cocok dengan “{q}”. Coba kata lain, atau pilih skill tree di atas.
          </p>
        ) : (
          <ul className="divide-y divide-[#e6e4dc]">
            {hasil.map((skill) => (
              <BarisSkill key={skill.id} skill={skill} tampilTree={Boolean(q)} />
            ))}
          </ul>
        )}
      </section>

      <p className="border-t border-[#e6e4dc] pt-5 text-xs leading-relaxed text-zinc-500">
        Data &amp; icon skill: Raffy Club · Deskripsi skill: Coryn Club · Toram Online © ASOBIMO, Inc.
        Neura adalah fan wiki tidak resmi dan tidak berafiliasi dengan ASOBIMO, Inc.
        Data ini juga tersedia lewat{" "}
        <Link href="/pengembang" className="underline underline-offset-2 hover:text-[#1c1c1a]">API Publik</Link>{" "}
        (endpoint /api/public/v1/skills).
      </p>
    </div>
  );
}
