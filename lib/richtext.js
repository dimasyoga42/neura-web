// Teks kaya (rich text) dari editor Quill: disimpan sebagai HTML,
// tetapi selalu disanitasi dengan daftar putih (allowlist) sebelum
// disimpan di server dan sebelum ditampilkan. Konten lama yang masih
// Markdown tetap dikenali renderer dan bisa dimuat ke editor Quill
// lewat markdownToHtml().

const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "s", "strike", "del",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "blockquote", "pre", "code", "ul", "ol", "li", "a", "span", "div",
]);

// Tag yang isinya dibuang seluruhnya, bukan hanya tag-nya.
const DROP_CONTENT_TAGS = new Set([
  "script", "style", "iframe", "object", "embed", "form", "button",
  "input", "textarea", "select", "svg", "math", "template", "noscript",
  "title", "head", "link", "meta", "video", "audio", "source", "img",
]);

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

export function decodeEntities(text) {
  return String(text ?? "")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => safeCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => safeCodePoint(parseInt(dec, 10)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

function safeCodePoint(n) {
  try {
    return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  } catch {
    return "";
  }
}

export function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseAttributes(raw) {
  const attrs = {};
  const re = /([a-zA-Z-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(raw))) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return attrs;
}

function cleanClass(value) {
  // Hanya kelas Quill yang dikenal yang dipertahankan (mis. blok kode).
  const allowed = new Set([
    "ql-code-block-container", "ql-code-block", "ql-syntax", "ql-ui",
    "ql-indent-1", "ql-indent-2", "ql-indent-3",
    "ql-align-center", "ql-align-right", "ql-align-justify",
  ]);
  return String(value || "")
    .split(/\s+/)
    .filter((c) => allowed.has(c))
    .join(" ");
}

function renderAttributes(tag, rawAttrs) {
  const attrs = parseAttributes(rawAttrs);
  const out = [];
  if (tag === "a") {
    const href = String(attrs.href || "").trim();
    if (SAFE_URL.test(href)) {
      out.push(`href="${escapeHtml(href)}"`, 'target="_blank"', 'rel="noreferrer noopener"');
    }
  }
  if (tag === "li" && ["bullet", "ordered", "checked", "unchecked"].includes(attrs["data-list"])) {
    out.push(`data-list="${attrs["data-list"]}"`);
  }
  if (["div", "span", "pre", "code", "p", "li", "h1", "h2", "h3"].includes(tag)) {
    const cls = cleanClass(attrs.class);
    if (cls) out.push(`class="${cls}"`);
  }
  return out.length ? ` ${out.join(" ")}` : "";
}

// Sanitasi HTML: hanya tag/atribut daftar putih yang lolos, semua
// event handler (onclick dll.), style, dan URL berbahaya dibuang.
export function sanitizeHtml(html) {
  const source = String(html ?? "");
  if (!source.trim()) return "";
  let out = "";
  let i = 0;
  let dropDepth = 0;
  const tagRe = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)\s*(\/?)>/g;
  let last = 0;
  let m;
  const pushText = (text) => {
    if (dropDepth === 0 && text) out += escapeHtml(decodeEntities(text));
  };
  while ((m = tagRe.exec(source))) {
    pushText(source.slice(last, m.index));
    last = tagRe.lastIndex;
    if (!m[1]) continue; // komentar HTML
    const tag = m[1].toLowerCase();
    const isClose = m[0].startsWith("</");
    const selfClose = m[3] === "/" || tag === "br" || tag === "img" || tag === "input" || tag === "meta" || tag === "link";
    if (DROP_CONTENT_TAGS.has(tag)) {
      if (isClose) dropDepth = Math.max(0, dropDepth - 1);
      else if (!selfClose) dropDepth += 1;
      continue;
    }
    if (dropDepth > 0) continue;
    if (!ALLOWED_TAGS.has(tag)) continue; // tag lain dibuka bungkusnya saja
    if (tag === "br") {
      out += "<br>";
    } else if (isClose) {
      out += `</${tag}>`;
    } else {
      out += `<${tag}${renderAttributes(tag, m[2] || "")}>`;
      if (selfClose) out += `</${tag}>`;
    }
  }
  pushText(source.slice(last));
  const clean = out.trim();
  // Editor kosong Quill menghasilkan <p><br></p>; anggap kosong.
  if (!plainText(clean)) return "";
  return clean;
}

export function isRichHtml(text) {
  // Keluaran Quill selalu diawali tag blok. Syarat ketat ini menjaga
  // Markdown lama (termasuk stat boss & deskripsi event yang mungkin
  // memuat tag sebaris) tetap dirender sebagai Markdown.
  return /^\s*<(p|h[1-6]|ul|ol|blockquote|pre|div)\b[^>]*>/i.test(String(text ?? ""));
}

// Teks polos dari HTML Quill maupun Markdown lama (untuk cuplikan daftar).
export function plainText(text) {
  const source = String(text ?? "");
  if (isRichHtml(source)) {
    return decodeEntities(
      source
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<\/(p|h[1-6]|li|blockquote|pre|div)>/gi, " ")
        .replace(/<[^>]*>/g, "")
    )
      .replace(/\s+/g, " ")
      .trim();
  }
  return source
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// --- Markdown lama -> HTML, agar konten sebelum era Quill bisa diedit ---

function inlineToHtml(text) {
  const placeholders = [];
  const keep = (html) => {
    placeholders.push(html);
    return `\u0000${placeholders.length - 1}\u0000`;
  };
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, (_, code) => keep(`<code>${code}</code>`));
  s = s.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, (_, alt, url) =>
    keep(`<a href="${url}" target="_blank" rel="noreferrer noopener">${alt || url}</a>`)
  );
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) =>
    SAFE_URL.test(url)
      ? keep(`<a href="${url}" target="_blank" rel="noreferrer noopener">${label}</a>`)
      : label
  );
  s = s
    .replace(/(\*\*\*|___)(.+?)\1/g, "<strong><em>$2</em></strong>")
    .replace(/(\*\*|__)(.+?)\1/g, "<strong>$2</strong>")
    .replace(/~~(.+?)~~/g, "<s>$1</s>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/(^|\W)_([^_\n]+)_(?!\w)/g, "$1<em>$2</em>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, n) => placeholders[Number(n)] ?? "");
}

export function markdownToHtml(markdown) {
  const source = String(markdown ?? "").replace(/\r\n?/g, "\n").trim();
  if (!source) return "";
  if (isRichHtml(source)) return sanitizeHtml(source);
  const lines = source.split("\n");
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }
    if (trimmed.startsWith("```")) {
      const code = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) code.push(lines[i++]);
      i += 1;
      blocks.push(
        `<div class="ql-code-block-container">${code
          .map((line) => `<div class="ql-code-block">${escapeHtml(line) || "<br>"}</div>`)
          .join("")}</div>`
      );
      continue;
    }
    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length <= 2 ? 2 : 3;
      blocks.push(`<h${level}>${inlineToHtml(heading[2])}</h${level}>`);
      i += 1;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      i += 1;
      continue;
    }
    if (trimmed.startsWith(">")) {
      const quote = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quote.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(`<blockquote>${inlineToHtml(quote.join(" "))}</blockquote>`);
      continue;
    }
    const listMatch = trimmed.match(/^([-*+]|\d+[.)])\s+(.*)$/);
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[1]);
      const items = [];
      while (i < lines.length) {
        const mm = lines[i].trim().match(/^([-*+]|\d+[.)])\s+(.*)$/);
        if (!mm || /^\d/.test(mm[1]) !== ordered) break;
        items.push(mm[2].replace(/^\[[ xX]\]\s+/, ""));
        i += 1;
      }
      const tag = ordered ? "ol" : "ul";
      blocks.push(
        `<${tag}>${items
          .map((item) => `<li data-list="${ordered ? "ordered" : "bullet"}">${inlineToHtml(item)}</li>`)
          .join("")}</${tag}>`
      );
      continue;
    }
    const para = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^#{1,6}\s+/.test(next) ||
        /^([-*+]|\d+[.)])\s+/.test(next) ||
        next.startsWith(">") ||
        next.startsWith("```")
      ) {
        break;
      }
      para.push(next);
      i += 1;
    }
    blocks.push(`<p>${para.map(inlineToHtml).join("<br>")}</p>`);
  }
  return sanitizeHtml(blocks.join(""));
}

// Nilai siap simpan dari klien: HTML Quill disanitasi, Markdown lama
// dibiarkan apa adanya (renderer menampilkannya sebagai teks aman).
export function cleanRichText(value) {
  const source = String(value ?? "").trim();
  return isRichHtml(source) ? sanitizeHtml(source) : source;
}

// Nilai yang siap dimuat ke Quill dari konten tersimpan apa pun.
export function toEditorHtml(value) {
  const source = String(value ?? "");
  if (!source.trim()) return "";
  return isRichHtml(source) ? sanitizeHtml(source) : markdownToHtml(source);
}
