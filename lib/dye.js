// Scraping HTML publik Tanaka (bukan API). Atribusi wajib: tanaka0.work.
export async function fetchDye() {
  const res = await fetch("https://tanaka0.work/AIO/en/DyePredictor/ColorWeapon", {
    headers: { "user-agent": "neura/0.1 (web Toram Tracy)" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Tanaka ${res.status}`);
  const html = await res.text();
  const month = (html.match(/Boss Name \(\s*(\d{6})/) || [])[1] || "";
  const rows = [];
  const re = /<tr>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<\/tr>/g;
  let m;
  while ((m = re.exec(html))) {
    const boss = m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const hex = (m[2].match(/color:\s*(#[0-9a-fA-F]{6})/) || [])[1] || "";
    const code = (m[2].replace(/<[^>]+>/g, " ").match(/\b([ABC]\d{1,2}|Hidden|Unknown)\b/) || [])[1] || "";
    if (boss && code) rows.push({ boss, code, hex });
  }
  return { month, rows };
}
