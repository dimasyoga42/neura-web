// Renderer isi tulisan yang aman, dua format:
// - HTML rich text dari editor Quill (blog/forum/build): disanitasi
//   daftar putih di lib/richtext.js, baru ditampilkan.
// - Markdown (stat boss, deskripsi event, konten lama): semua node
//   dibuat sebagai elemen React, jadi tag/script dari data tampil
//   sebagai teks biasa.
import React from "react";
import { isRichHtml, sanitizeHtml } from "../lib/richtext";

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

function renderInline(text, keyPrefix = "i") {
  const source = String(text ?? "");
  const nodes = [];
  let buffer = "";
  let i = 0;
  let key = 0;

  const flush = () => {
    if (buffer) nodes.push(buffer);
    buffer = "";
  };
  const push = (node) => {
    flush();
    nodes.push(React.cloneElement(node, { key: `${keyPrefix}-${key++}` }));
  };

  while (i < source.length) {
    const rest = source.slice(i);
    let match;

    // Gambar ![alt](url)
    if ((match = rest.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/))) {
      push(<img src={match[2]} alt={match[1]} className="md-image" loading="lazy" />);
      i += match[0].length;
      continue;
    }
    // Tautan [teks](url), hanya skema aman.
    if ((match = rest.match(/^\[([^\]]+)\]\(([^)\s]+)\)/))) {
      if (SAFE_URL.test(match[2])) {
        push(
          <a href={match[2]} target="_blank" rel="noreferrer">
            {renderInline(match[1], `${keyPrefix}-a${key}`)}
          </a>
        );
      } else {
        buffer += match[1];
      }
      i += match[0].length;
      continue;
    }
    // Kode inline `teks`
    if ((match = rest.match(/^`([^`]+)`/))) {
      push(<code>{match[1]}</code>);
      i += match[0].length;
      continue;
    }
    // Tebal + miring ***teks*** / ___teks___
    if ((match = rest.match(/^(\*\*\*|___)(.+?)\1/))) {
      push(
        <strong>
          <em>{renderInline(match[2], `${keyPrefix}-bi${key}`)}</em>
        </strong>
      );
      i += match[0].length;
      continue;
    }
    // Tebal **teks** / __teks__
    if ((match = rest.match(/^(\*\*|__)(.+?)\1/))) {
      push(<strong>{renderInline(match[2], `${keyPrefix}-b${key}`)}</strong>);
      i += match[0].length;
      continue;
    }
    // Coret ~~teks~~
    if ((match = rest.match(/^~~(.+?)~~/))) {
      push(<del>{renderInline(match[1], `${keyPrefix}-d${key}`)}</del>);
      i += match[0].length;
      continue;
    }
    // Miring *teks* / _teks_ (garis bawah hanya di batas kata, agar
    // nama seperti item_name tidak ikut termiringkan).
    if ((match = rest.match(/^\*([^*\n]+)\*/)) || (match = rest.match(/^_([^_\n]+)_(?![\w])/))) {
      push(<em>{renderInline(match[1], `${keyPrefix}-e${key}`)}</em>);
      i += match[0].length;
      continue;
    }
    // URL telanjang.
    if ((match = rest.match(/^https?:\/\/[^\s<>()[\]]+/))) {
      const url = match[0].replace(/[.,;:!?]+$/, "");
      push(
        <a href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
      );
      i += url.length;
      continue;
    }
    // Penanda tebal/miring yang tidak berpasangan tidak ditampilkan mentah.
    if (rest.startsWith("**") || rest.startsWith("__") || rest.startsWith("~~")) {
      i += 2;
      continue;
    }
    if (source[i] === "*") {
      i += 1;
      continue;
    }
    buffer += source[i];
    i += 1;
  }
  flush();
  return nodes;
}

export function MarkdownInline({ text }) {
  return <>{renderInline(String(text ?? "").trim(), "inline")}</>;
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

const isTableDivider = (line) => /^\|?[\s:|-]+\|?$/.test(line) && line.includes("-");

export default function Markdown({ text, className = "" }) {
  const raw = String(text ?? "");
  if (isRichHtml(raw)) {
    const clean = sanitizeHtml(raw);
    if (!clean) return null;
    return (
      <div
        className={`markdown ${className}`.trim()}
        // Sudah disanitasi daftar putih; tag/atribut berbahaya dibuang.
        dangerouslySetInnerHTML={{ __html: clean }}
      />
    );
  }
  const source = raw.replace(/\r\n?/g, "\n").trim();
  if (!source) return null;

  const lines = source.split("\n");
  const blocks = [];
  let i = 0;
  let key = 0;
  const nextKey = () => `md-${key++}`;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Blok kode ``` ... ```
    if (trimmed.startsWith("```")) {
      const code = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) code.push(lines[i++]);
      i += 1; // pagar penutup
      blocks.push(
        <pre key={nextKey()}>
          <code>{code.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // Judul # sampai ######, ditampilkan kecil sesuai gaya arsip.
    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = Math.min(heading[1].length + 2, 6); // h3..h6
      const Tag = `h${level}`;
      blocks.push(<Tag key={nextKey()}>{renderInline(heading[2], nextKey())}</Tag>);
      i += 1;
      continue;
    }

    // Garis pemisah --- / *** / ___
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={nextKey()} />);
      i += 1;
      continue;
    }

    // Tabel pipa sederhana.
    if (trimmed.includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1].trim())) {
      const head = splitTableRow(trimmed);
      const rows = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes("|")) rows.push(splitTableRow(lines[i++]));
      blocks.push(
        <div key={nextKey()} className="md-table-wrap">
          <table>
            <thead>
              <tr>
                {head.map((cell, c) => (
                  <th key={c}>{renderInline(cell, `${nextKey()}-h${c}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>{renderInline(cell, `${nextKey()}-c${r}-${c}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Kutipan > teks
    if (trimmed.startsWith(">")) {
      const quote = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quote.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote key={nextKey()}>
          <Markdown text={quote.join("\n")} />
        </blockquote>
      );
      continue;
    }

    // Daftar berpoin / bernomor (termasuk kotak centang).
    const listMatch = trimmed.match(/^([-*+]|\d+[.)])\s+(.*)$/);
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[1]);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].trim().match(/^([-*+]|\d+[.)])\s+(.*)$/);
        if (!m || /^\d/.test(m[1]) !== ordered) break;
        items.push(m[2].replace(/^\[[ xX]\]\s+/, ""));
        i += 1;
      }
      const Tag = ordered ? "ol" : "ul";
      blocks.push(
        <Tag key={nextKey()}>
          {items.map((item, n) => (
            <li key={n}>{renderInline(item, `${nextKey()}-li${n}`)}</li>
          ))}
        </Tag>
      );
      continue;
    }

    // Paragraf: gabungkan baris berurutan, jeda baris tunggal jadi <br>.
    const para = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^#{1,6}\s+/.test(next) ||
        /^([-*+]|\d+[.)])\s+/.test(next) ||
        next.startsWith(">") ||
        next.startsWith("```") ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(next)
      ) {
        break;
      }
      para.push(next);
      i += 1;
    }
    blocks.push(
      <p key={nextKey()}>
        {para.map((part, n) => (
          <React.Fragment key={n}>
            {n > 0 && <br />}
            {renderInline(part, `${nextKey()}-p${n}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className={`markdown ${className}`.trim()}>{blocks}</div>;
}
