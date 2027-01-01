"use client";
// Editor Markdown berbasis CodeMirror 6: mode Markdown, syntax highlight,
// nomor baris, dan tema terang mengikuti gaya arsip wiki Neura.
// Dipakai untuk tulis/edit artikel blog, topik & balasan forum,
// deskripsi build, dan komentar.
//
// CodeMirror dimuat malas (dynamic import) saat editor pertama tampil,
// supaya halaman yang belum membuka editor tidak ikut menanggung bundelnya.
import { useEffect, useRef, useState } from "react";

async function buatEditor({ parent, doc, placeholder, lineNumbers, ariaLabel, onChange }) {
  const [{ basicSetup, EditorView }, { placeholder: cmPlaceholder }, { markdown }, { HighlightStyle, syntaxHighlighting }, { tags }] =
    await Promise.all([
      import("codemirror"),
      import("@codemirror/view"),
      import("@codemirror/lang-markdown"),
      import("@codemirror/language"),
      import("@lezer/highlight"),
    ]);

  // Tema terang arsip wiki: kertas hangat, permukaan putih, aksen biru baja.
  const temaArsip = EditorView.theme(
    {
      "&": {
        backgroundColor: "#fffefb",
        color: "#17191c",
        fontSize: "14px",
        height: "100%",
      },
      "&.cm-focused": { outline: "none" },
      ".cm-scroller": {
        fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
        lineHeight: "1.65",
        overflow: "auto",
      },
      ".cm-content": { padding: "10px 4px", caretColor: "#364f6a" },
      ".cm-line": { padding: "0 8px" },
      ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#364f6a" },
      "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": {
        backgroundColor: "rgba(54, 79, 106, 0.18)",
      },
      ".cm-activeLine": { backgroundColor: "rgba(243, 242, 238, 0.65)" },
      ".cm-gutters": {
        backgroundColor: "#f3f2ee",
        color: "#8a8f98",
        borderRight: "1px solid #dddad2",
        fontSize: "12px",
      },
      ".cm-activeLineGutter": { backgroundColor: "#e9e6dd", color: "#364f6a" },
      ".cm-placeholder": { color: "#a1a1aa" },
      ".cm-foldPlaceholder": {
        backgroundColor: "#f3f2ee",
        border: "1px solid #dddad2",
        color: "#364f6a",
      },
    },
    { dark: false }
  );

  // Warna syntax Markdown yang tenang, selaras palet arsip wiki.
  const sorotArsip = HighlightStyle.define([
    { tag: tags.heading, color: "#364f6a", fontWeight: "700" },
    { tag: tags.heading1, color: "#2b4057", fontWeight: "700", fontSize: "1.15em" },
    { tag: tags.heading2, color: "#2b4057", fontWeight: "700", fontSize: "1.08em" },
    { tag: tags.strong, color: "#17191c", fontWeight: "700" },
    { tag: tags.emphasis, color: "#3f4650", fontStyle: "italic" },
    { tag: tags.strikethrough, color: "#8a8f98", textDecoration: "line-through" },
    { tag: tags.link, color: "#2f5d8f", textDecoration: "underline" },
    { tag: tags.url, color: "#2f5d8f" },
    { tag: tags.monospace, color: "#7a4a21", backgroundColor: "#f3f2ee" },
    { tag: tags.quote, color: "#595e66", fontStyle: "italic" },
    { tag: tags.list, color: "#364f6a" },
    { tag: tags.meta, color: "#8a8f98" },
    { tag: tags.processingInstruction, color: "#8a8f98" },
    { tag: tags.contentSeparator, color: "#8a8f98" },
  ]);

  const extensions = [
    basicSetup,
    markdown(),
    syntaxHighlighting(sorotArsip),
    temaArsip,
    EditorView.lineWrapping,
    EditorView.updateListener.of((update) => {
      if (update.docChanged) onChange(update.state.doc.toString());
    }),
    EditorView.contentAttributes.of({ "aria-label": ariaLabel }),
  ];
  if (placeholder) extensions.push(cmPlaceholder(placeholder));
  if (!lineNumbers) {
    // basicSetup menyertakan nomor baris + fold gutter; sembunyikan
    // gutter-nya untuk editor pendek agar tetap ringkas.
    extensions.push(EditorView.theme({ ".cm-gutters": { display: "none" } }, { dark: false }));
  }

  return new EditorView({ doc, extensions, parent });
}

export default function MarkdownEditor({
  value = "",
  onChange,
  placeholder = "",
  // Tinggi area editor dalam px; editor bisa di-scroll di dalamnya.
  height = 256,
  // Nomor baris cocok untuk tulisan panjang (artikel/topik/deskripsi),
  // dimatikan untuk komentar/balasan pendek.
  lineNumbers = true,
  required = false,
  ariaLabel = "Editor Markdown",
}) {
  const hostRef = useRef(null);
  const viewRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;
  const [siap, setSiap] = useState(false);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let dibatalkan = false;
    buatEditor({
      parent: hostRef.current,
      doc: valueRef.current || "",
      placeholder,
      lineNumbers,
      ariaLabel,
      onChange: (teks) => onChangeRef.current?.(teks),
    })
      .then((view) => {
        if (dibatalkan) {
          view.destroy();
          return;
        }
        viewRef.current = view;
        setSiap(true);
        // Nilai bisa saja berubah selama CodeMirror dimuat.
        const terbaru = valueRef.current || "";
        if (terbaru !== view.state.doc.toString()) {
          view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: terbaru },
          });
        }
      })
      .catch(() => {
        if (!dibatalkan) setGagal(true);
      });
    return () => {
      dibatalkan = true;
      viewRef.current?.destroy();
      viewRef.current = null;
    };
    // Editor dibuat sekali; placeholder/ariaLabel/lineNumbers tetap selama
    // komponen hidup di semua pemakaian saat ini.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sinkronkan perubahan nilai dari luar (reset form, muat data edit)
  // tanpa mengganggu ketikan pengguna.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value || "" },
      });
    }
  }, [value]);

  // Cadangan bila CodeMirror gagal dimuat: textarea biasa tetap bisa dipakai.
  if (gagal) {
    return (
      <textarea
        className="input font-mono !text-[13px] leading-relaxed"
        style={{ height }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        required={required}
      />
    );
  }

  return (
    <div className="relative overflow-hidden rounded-md border border-[#cfcbc2] bg-[#fffefb] transition-[border-color,box-shadow] focus-within:border-[#364f6a] focus-within:ring-2 focus-within:ring-[#364f6a]/20">
      <div ref={hostRef} style={{ height }} />
      {!siap && (
        <p className="pointer-events-none absolute left-3 top-2.5 font-mono text-[13px] text-zinc-400">
          {value ? value.split("\n")[0] : placeholder || "Memuat editor…"}
        </p>
      )}
      {required && (
        // Penjaga validasi form bawaan browser (pengganti required di
        // textarea lama): tak terlihat, tapi tetap bisa difokuskan browser
        // saat form dikirim dalam keadaan kosong.
        <textarea
          aria-hidden="true"
          tabIndex={-1}
          required
          value={value}
          onChange={() => {}}
          className="pointer-events-none absolute inset-0 h-full w-full resize-none opacity-0"
        />
      )}
    </div>
  );
}
