"use client";
// Editor rich text WYSIWYG berbasis Quill (tema Snow): toolbar tebal,
// miring, garis bawah, coret, judul, kutipan, blok kode, daftar,
// tautan, dan bersihkan format. Nilai yang dipertukarkan dengan form
// adalah HTML yang sudah disanitasi (lihat lib/richtext.js); konten
// lama yang masih Markdown dikonversi saat dimuat.
//
// Quill dimuat malas (dynamic import) saat editor pertama tampil,
// supaya halaman yang belum membuka editor tidak ikut menanggung
// bundelnya.
import { useEffect, useRef, useState } from "react";
import { escapeHtml, plainText, sanitizeHtml, toEditorHtml } from "../lib/richtext";

const TOOLBAR = [
  [{ header: [2, 3, false] }],
  ["bold", "italic", "underline", "strike"],
  ["blockquote", "code-block"],
  [{ list: "ordered" }, { list: "bullet" }],
  ["link", "clean"],
];

const FORMATS = [
  "header", "bold", "italic", "underline", "strike",
  "blockquote", "code-block", "list", "link", "indent", "align",
];

export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "",
  // Tinggi keseluruhan editor (toolbar + area tulis) dalam px.
  height = 256,
  required = false,
  ariaLabel = "Editor teks",
}) {
  const hostRef = useRef(null);
  const quillRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;
  // HTML terakhir yang dikirim ke form, agar sinkronisasi nilai dari
  // luar tidak menimpa ketikan yang sedang berjalan.
  const lastEmittedRef = useRef(null);
  const [siap, setSiap] = useState(false);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let dibatalkan = false;
    (async () => {
      const [{ default: Quill }] = await Promise.all([
        import("quill"),
        import("quill/dist/quill.snow.css"),
      ]);
      if (dibatalkan || !hostRef.current) return;
      const quill = new Quill(hostRef.current, {
        theme: "snow",
        placeholder,
        formats: FORMATS,
        modules: { toolbar: TOOLBAR },
      });
      quill.root.setAttribute("aria-label", ariaLabel);
      const awal = toEditorHtml(valueRef.current);
      if (awal) quill.setContents(quill.clipboard.convert({ html: awal }), "silent");
      lastEmittedRef.current = sanitizeHtml(quill.root.innerHTML);
      quill.on("text-change", () => {
        const html = sanitizeHtml(quill.root.innerHTML);
        lastEmittedRef.current = html;
        onChangeRef.current?.(html);
      });
      quillRef.current = quill;
      setSiap(true);
    })().catch(() => {
      if (!dibatalkan) setGagal(true);
    });
    return () => {
      dibatalkan = true;
      quillRef.current = null;
      // Quill menyisipkan toolbar sebagai saudara elemen host;
      // bersihkan keduanya agar tidak dobel saat komponen dipasang ulang.
      const host = hostRef.current;
      if (host) {
        host.previousElementSibling?.classList.contains("ql-toolbar") &&
          host.previousElementSibling.remove();
        host.className = "";
        host.innerHTML = "";
      }
    };
    // Editor dibuat sekali; placeholder/ariaLabel tetap selama komponen
    // hidup di semua pemakaian saat ini.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sinkronkan perubahan nilai dari luar (reset form, muat data edit)
  // tanpa mengganggu ketikan pengguna.
  useEffect(() => {
    const quill = quillRef.current;
    if (!quill || !siap) return;
    if ((value || "") === (lastEmittedRef.current || "")) return;
    const html = toEditorHtml(value);
    if (html === sanitizeHtml(quill.root.innerHTML)) {
      lastEmittedRef.current = value || "";
      return;
    }
    if (html) quill.setContents(quill.clipboard.convert({ html }), "silent");
    else quill.setText("", "silent");
    lastEmittedRef.current = value || "";
  }, [value, siap]);

  // Cadangan bila Quill gagal dimuat: textarea teks polos tetap bisa
  // dipakai, isinya dibungkus paragraf aman saat dikirim ke form.
  if (gagal) {
    return (
      <textarea
        className="input leading-relaxed"
        style={{ height }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        value={plainText(value)}
        onChange={(e) => {
          const teks = e.target.value;
          onChange?.(
            teks.trim()
              ? teks
                  .split(/\n{2,}/)
                  .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
                  .join("")
              : ""
          );
        }}
        required={required}
      />
    );
  }

  return (
    <div
      className="rich-editor relative flex flex-col overflow-hidden rounded-md border border-[#cfcbc2] bg-[#fffefb] transition-[border-color,box-shadow] focus-within:border-[#364f6a] focus-within:ring-2 focus-within:ring-[#364f6a]/20"
      style={{ height }}
    >
      <div ref={hostRef} className="min-h-0 flex-1" />
      {!siap && (
        <p className="pointer-events-none absolute left-3 top-2.5 text-sm text-zinc-400">
          {plainText(value) || placeholder || "Memuat editor…"}
        </p>
      )}
      {required && (
        // Penjaga validasi form bawaan browser (pengganti required di
        // textarea lama): tak terlihat, tapi tetap bisa difokuskan
        // browser saat form dikirim dalam keadaan kosong. Nilainya
        // teks polos agar editor berisi paragraf kosong tetap invalid.
        <textarea
          aria-hidden="true"
          tabIndex={-1}
          required
          value={plainText(value)}
          onChange={() => {}}
          className="pointer-events-none absolute inset-0 h-full w-full resize-none opacity-0"
        />
      )}
    </div>
  );
}
