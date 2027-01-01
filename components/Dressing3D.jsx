"use client";
import { useEffect, useRef, useState } from "react";

// Model karakter 3D procedural buatan sendiri (Three.js, tanpa aset Toram asli).
// Gambar avatar/pakaian dari database Supabase dipakai sebagai tekstur panel
// pakaian + latar referensi; warna & bentuk (topi/sayap/telinga/rok) berubah
// mengikuti pilihan. Ini representasi, bukan model resmi Toram Online.
const PALETTE = [0xb4832f, 0x33506e, 0x7a4a6e, 0x4a7a5c, 0xa84a3a, 0x5c6ee0, 0xd98cb3, 0x3aa6a0, 0xe0a33a, 0x6e5a8e];
const hash = (s) => { let h = 0; for (const c of String(s || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const colorOf = (item, fallback) => (item ? PALETTE[hash(item.name) % PALETTE.length] : fallback);

export default function Dressing3D({ avatar, outfit, additional }) {
  const mountRef = useRef(null);
  const stateRef = useRef({});
  const [auto, setAuto] = useState(true);
  const [failed, setFailed] = useState(false);
  stateRef.current.auto = auto;

  useEffect(() => {
    let renderer, scene, camera, group, raf, disposed = false;
    const textures = [];
    (async () => {
      try {
        const THREE = await import("three");
        if (disposed || !mountRef.current) return;
        const el = mountRef.current;
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        el.appendChild(renderer.domElement);
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
        camera.position.set(0, 1.55, 5.2);
        camera.lookAt(0, 1.25, 0);
        scene.add(new THREE.AmbientLight(0xfff6e0, 1.15));
        const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(3, 6, 4); scene.add(sun);
        const rim = new THREE.DirectionalLight(0xb4832f, 1.1); rim.position.set(-4, 3, -3); scene.add(rim);

        const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true, ...opts });
        const add = (parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
          const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
        };
        const textureOf = (url) => {
          if (!url) return null;
          const t = new THREE.TextureLoader().setCrossOrigin("anonymous").load(url, undefined, undefined, () => {});
          t.colorSpace = THREE.SRGBColorSpace; textures.push(t); return t;
        };

        group = new THREE.Group(); scene.add(group);
        const skin = mat(0xf2c9a4), dark = mat(0x2a2f38);
        const hairColor = colorOf(avatar, 0x4a3525);
        const outfitColor = colorOf(outfit || avatar, 0x33506e);
        const accentColor = colorOf(additional, 0xb4832f);
        const outfitTex = textureOf(outfit?.image || avatar?.image);
        const avatarTex = textureOf(avatar?.image);

        // Panggung
        add(scene, new THREE.CylinderGeometry(1.25, 1.4, 0.14, 36), mat(0x10161f), 0, -0.07, 0);
        add(scene, new THREE.TorusGeometry(1.25, 0.035, 10, 48), mat(0xb4832f, { metalness: 0.5, roughness: 0.35 }), 0, 0.01, 0, Math.PI / 2);

        // Latar referensi: gambar avatar database di belakang model
        if (avatarTex) {
          const bg = add(scene, new THREE.PlaneGeometry(2.3, 2.9),
            new THREE.MeshBasicMaterial({ map: avatarTex, transparent: true, opacity: 0.32 }), 0, 1.55, -1.15);
          bg.name = "referensi";
        }

        // Kaki + sepatu
        for (const s of [-1, 1]) {
          add(group, new THREE.CylinderGeometry(0.11, 0.13, 0.72, 10), skin, 0.17 * s, 0.42, 0);
          add(group, new THREE.BoxGeometry(0.2, 0.13, 0.34), mat(accentColor), 0.17 * s, 0.07, 0.06);
        }
        // Rok / bawahan pakaian
        const dressy = /dress|gown|robe|kimono|skirt|gaun|yukata|maid/i.test(outfit?.name || avatar?.name || "");
        add(group, new THREE.CylinderGeometry(0.34, dressy ? 0.72 : 0.46, dressy ? 0.95 : 0.62, 14, 1, true),
          mat(outfitColor, outfitTex ? { map: outfitTex } : {}), 0, dressy ? 0.95 : 1.02, 0);
        // Torso pakaian dengan tekstur gambar database
        add(group, new THREE.CylinderGeometry(0.3, 0.38, 0.78, 14),
          mat(0xffffff, outfitTex ? { map: outfitTex } : { color: outfitColor }), 0, 1.62, 0);
        add(group, new THREE.TorusGeometry(0.37, 0.055, 10, 24), mat(accentColor, { metalness: 0.4 }), 0, 1.27, 0, Math.PI / 2);
        // Panel dada: gambar pakaian/avatar apa adanya sebagai tekstur
        if (outfitTex) add(group, new THREE.PlaneGeometry(0.52, 0.62), new THREE.MeshStandardMaterial({ map: outfitTex, roughness: 0.85 }), 0, 1.64, 0.345);
        // Lengan
        for (const s of [-1, 1]) {
          add(group, new THREE.CylinderGeometry(0.09, 0.1, 0.68, 10), mat(outfitColor), 0.44 * s, 1.62, 0, 0, 0, 0.5 * s);
          add(group, new THREE.SphereGeometry(0.1, 12, 10), skin, 0.62 * s, 1.34, 0);
        }
        // Kepala, wajah, rambut
        add(group, new THREE.SphereGeometry(0.34, 24, 18), skin, 0, 2.32, 0);
        for (const s of [-1, 1]) add(group, new THREE.SphereGeometry(0.045, 10, 8), dark, 0.12 * s, 2.36, 0.31);
        add(group, new THREE.SphereGeometry(0.05, 10, 8), mat(0xe88ca0), 0, 2.2, 0.325);
        const hair = add(group, new THREE.SphereGeometry(0.37, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), mat(hairColor), 0, 2.38, -0.02);
        hair.rotation.x = -0.25;
        add(group, new THREE.CylinderGeometry(0.3, 0.36, 0.75, 14, 1, true), mat(hairColor), 0, 2.05, -0.16);

        // Additional: bentuk mengikuti kata kunci nama
        const addName = (additional?.name || "").toLowerCase();
        if (additional) {
          if (/wing|sayap|angel|fairy/.test(addName)) {
            for (const s of [-1, 1]) {
              const w = add(group, new THREE.ConeGeometry(0.34, 1.25, 6), mat(accentColor, { transparent: true, opacity: 0.9 }), 0.55 * s, 1.95, -0.32, 0, 0, 1.05 * s);
              w.scale.z = 0.25;
            }
          } else if (/ear|telinga|cat|neko|bunny|rabbit|horn|tanduk|devil/.test(addName)) {
            for (const s of [-1, 1]) add(group, new THREE.ConeGeometry(0.13, 0.42, 8), mat(accentColor), 0.22 * s, 2.78, 0, 0, 0, -0.25 * s);
          } else if (/crown|mahkota|tiara/.test(addName)) {
            add(group, new THREE.CylinderGeometry(0.24, 0.27, 0.18, 12, 1, true), mat(0xd9a94f, { metalness: 0.65, roughness: 0.3 }), 0, 2.72, 0);
            for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(group, new THREE.ConeGeometry(0.05, 0.18, 6), mat(0xd9a94f, { metalness: 0.65 }), Math.cos(a) * 0.24, 2.88, Math.sin(a) * 0.24); }
          } else if (/ribbon|pita|bow/.test(addName)) {
            for (const s of [-1, 1]) { const b = add(group, new THREE.ConeGeometry(0.16, 0.34, 6), mat(accentColor), 0.3 * s, 2.68, 0.12, 0, 0, 1.35 * s); b.scale.z = 0.45; }
            add(group, new THREE.SphereGeometry(0.09, 12, 10), mat(accentColor), 0, 2.68, 0.14);
          } else {
            // Topi generik
            add(group, new THREE.CylinderGeometry(0.46, 0.48, 0.05, 24), mat(accentColor), 0, 2.62, 0);
            add(group, new THREE.CylinderGeometry(0.27, 0.31, 0.34, 18), mat(accentColor), 0, 2.8, 0);
          }
          const addTex = textureOf(additional.image);
          if (addTex) add(group, new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshStandardMaterial({ map: addTex, transparent: true, roughness: 0.85 }), 0.78, 2.25, 0.25);
        }

        const resize = () => {
          const w = el.clientWidth || 480, h = el.clientHeight || 520;
          renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize); ro.observe(el);
        stateRef.current.ro = ro;

        let dragging = false, px = 0, vel = 0.008;
        const down = (e) => { dragging = true; px = e.clientX; };
        const move = (e) => { if (!dragging) return; vel = (e.clientX - px) * 0.0006; group.rotation.y += (e.clientX - px) * 0.012; px = e.clientX; };
        const up = () => { dragging = false; };
        renderer.domElement.style.touchAction = "pan-y";
        renderer.domElement.style.cursor = "grab";
        renderer.domElement.addEventListener("pointerdown", down);
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        stateRef.current.cleanup = () => {
          renderer.domElement.removeEventListener("pointerdown", down);
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
        };

        const tick = () => {
          if (disposed) return;
          if (!dragging) { group.rotation.y += stateRef.current.auto ? 0.012 : vel; vel *= 0.95; }
          group.position.y = Math.sin(Date.now() / 650) * 0.035;
          renderer.render(scene, camera);
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch { if (!disposed) setFailed(true); }
    })();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      stateRef.current.ro?.disconnect();
      stateRef.current.cleanup?.();
      textures.forEach((t) => t.dispose());
      renderer?.dispose();
      renderer?.domElement?.remove();
    };
  }, [avatar?.id, outfit?.id, additional?.id]);

  if (failed) return <div className="card text-zinc-700">Pratinjau 3D gagal dimuat di perangkat ini. Gambar avatar/pakaian terpilih tetap bisa dilihat di kartu pilihan.</div>;
  return (
    <div>
      <div ref={mountRef} className="hero h-[520px] w-full overflow-hidden rounded-2xl" role="img" aria-label="Model karakter 3D procedural dengan pakaian terpilih, bisa digeser untuk memutar" />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setAuto((v) => !v)} className="btn min-h-10 px-4">{auto ? "Hentikan Putaran" : "Putar Otomatis"}</button>
        <span className="text-xs text-zinc-500">Geser model untuk memutar manual.</span>
      </div>
    </div>
  );
}
