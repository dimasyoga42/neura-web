"use client";
import { useEffect, useRef, useState } from "react";

// Model karakter 3D buatan sendiri di Blender (public/models/karakter-{perempuan,laki}.glb,
// dibuat via script tools/blender/buat_model.py), dimuat Three.js.
// Warna model disamakan dengan foto pakaian/avatar dari database: gambar
// dianalisis di canvas (warna dominan per pita atas/tengah/bawah, latar
// dibuang) lalu diterapkan ke rambut/torso/rok/lengan/aksen, dan foto
// pakaian dipetakan sebagai tekstur torso+rok. Gambar asal coryn.club tidak
// mengirim header CORS, jadi dibaca lewat proxy same-origin
// /api/ava/image; bila analisis gagal, warna cadangan dari nama dipakai.
// Ini representasi, bukan aset/model resmi Toram Online.
const PALETTE = [0xb4832f, 0x33506e, 0x7a4a6e, 0x4a7a5c, 0xa84a3a, 0x5c6ee0, 0xd98cb3, 0x3aa6a0, 0xe0a33a, 0x6e5a8e];
const hash = (s) => { let h = 0; for (const c of String(s || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const fallbackColor = (item, fb) => (item ? PALETTE[hash(item.name) % PALETTE.length] : fb);
const hexCss = (n) => `#${n.toString(16).padStart(6, "0")}`;

const proxied = (url) => {
  try {
    const u = new URL(url);
    return /(^|\.)coryn\.club$/.test(u.hostname) ? `/api/ava/image?u=${encodeURIComponent(url)}` : url;
  } catch { return url; }
};

const analysisCache = new Map();
function analyzeImage(url) {
  if (!url) return Promise.resolve(null);
  if (analysisCache.has(url)) return analysisCache.get(url);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const W = 120, H = 144;
        const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        const ctx = cv.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, W, H);
        const data = ctx.getImageData(0, 0, W, H).data; // melempar bila canvas taint (CORS)
        const px = (x, y) => { const i = (y * W + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; };
        const corners = [px(2, 2), px(W - 3, 2), px(2, H - 3), px(W - 3, H - 3)];
        const bg = [0, 1, 2].map((i) => corners.reduce((s, c) => s + c[i], 0) / 4);
        const band = (y0, y1) => {
          const clusters = new Map();
          for (let y = Math.floor(H * y0); y < H * y1; y += 2) {
            for (let x = Math.floor(W * 0.16); x < W * 0.84; x += 2) {
              const [r, g, b, a] = px(x, y);
              if (a < 200) continue;
              const distBg = Math.hypot(r - bg[0], g - bg[1], b - bg[2]);
              if (distBg < 34) continue; // latar foto
              const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
              if (mx < 20) continue;
              const sat = mx === 0 ? 0 : (mx - mn) / mx;
              // Kulit karakter di foto diturunkan bobotnya agar warna baju yang menang.
              const skinLike = r > 150 && g > 95 && b > 65 && r > g && g > b && r - b > 35 && r - b < 115 && sat < 0.55;
              const center = 1 - Math.abs(x / W - 0.5) * 0.7;
              const w = (0.55 + sat * 1.6) * center * (skinLike ? 0.22 : 1);
              const key = `${r >> 5},${g >> 5},${b >> 5}`;
              const c = clusters.get(key) || { r: 0, g: 0, b: 0, w: 0, sat: 0 };
              c.r += r * w; c.g += g * w; c.b += b * w; c.w += w; c.sat += sat * w;
              clusters.set(key, c);
            }
          }
          return [...clusters.values()]
            .sort((a, b) => b.w - a.w)
            .slice(0, 4)
            .map((c) => ({
              rgb: [c.r / c.w, c.g / c.w, c.b / c.w].map(Math.round),
              sat: c.sat / c.w, w: c.w,
            }));
        };
        const top = band(0.04, 0.3), mid = band(0.3, 0.62), low = band(0.62, 0.96);
        const all = [...top, ...mid, ...low];
        if (!all.length) return resolve(null);
        const toNum = (c) => c ? (c.rgb[0] << 16) | (c.rgb[1] << 8) | c.rgb[2] : null;
        const accent = [...all].sort((a, b) => (b.sat * Math.sqrt(b.w)) - (a.sat * Math.sqrt(a.w)))[0];
        resolve({
          top: toNum(top[0]), mid: toNum(mid[0] || top[0]), low: toNum(low[0] || mid[0]),
          accent: toNum(accent),
          palette: [...new Map(all.map((c) => [toNum(c), c])).keys()].slice(0, 5),
        });
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = proxied(url);
  });
  analysisCache.set(url, p);
  return p;
}

export default function Dressing3D({ avatar, outfit, additional }) {
  const mountRef = useRef(null);
  const stateRef = useRef({});
  const [auto, setAuto] = useState(true);
  const [gender, setGender] = useState("perempuan");
  const [failed, setFailed] = useState(false);
  const [swatches, setSwatches] = useState([]);
  const [colorNote, setColorNote] = useState("");
  stateRef.current.auto = auto;

  useEffect(() => {
    let renderer, scene, camera, group, raf, disposed = false;
    const textures = [];
    (async () => {
      try {
        const THREE = await import("three");
        // Analisis warna foto database dulu (paralel), baru bangun model.
        const [outfitColors, avatarColors, addColors] = await Promise.all([
          analyzeImage(outfit?.image || avatar?.image),
          analyzeImage(avatar?.image),
          analyzeImage(additional?.image),
        ]);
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

        // Warna persis dari foto; cadangan palet nama bila analisis gagal.
        const torsoColor = outfitColors?.mid ?? fallbackColor(outfit || avatar, 0x33506e);
        const skirtColor = outfitColors?.low ?? torsoColor;
        const accentColor = outfitColors?.accent ?? fallbackColor(additional, 0xb4832f);
        const hairColor = avatarColors?.top ?? outfitColors?.top ?? fallbackColor(avatar, 0x4a3525);
        const addColor = addColors?.mid ?? addColors?.accent ?? accentColor;
        const fromPhoto = Boolean(outfitColors);
        if (!disposed) {
          setSwatches([
            ["Rambut", hairColor], ["Torso", torsoColor], ["Rok/Bawahan", skirtColor],
            ["Aksen", accentColor], ...(additional ? [["Additional", addColor]] : []),
          ]);
          setColorNote(fromPhoto
            ? "Warna model diambil langsung dari foto pakaian di database (analisis warna dominan), tekstur torso/rok memakai foto yang sama."
            : "Foto pakaian tidak bisa dianalisis warnanya (CORS/jaringan), warna cadangan dari nama dipakai.");
        }

        const textureOf = (url, repeat, offset) => {
          if (!url) return null;
          const t = new THREE.TextureLoader().load(proxied(url), undefined, undefined, () => {
            // Proxy gagal: coba URL asal (tekstur saja, tanpa baca piksel).
            const direct = new THREE.TextureLoader().setCrossOrigin("anonymous").load(url, undefined, undefined, () => {});
            direct.colorSpace = THREE.SRGBColorSpace; textures.push(direct);
            t.image = direct.image; t.needsUpdate = true;
          });
          t.colorSpace = THREE.SRGBColorSpace;
          if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.offset.set(...offset); }
          textures.push(t); return t;
        };
        // Tekstur dipotong ke area karakter di tengah foto agar motif baju
        // yang tampil, bukan latar gelap di sekelilingnya.
        const torsoTex = textureOf(outfit?.image || avatar?.image, [0.52, 0.42], [0.24, 0.34]);
        const skirtTex = textureOf(outfit?.image || avatar?.image, [1.6, 0.4], [0.2, 0.04]);
        const avatarTex = textureOf(avatar?.image);

        const name = `${outfit?.name || ""} ${avatar?.name || ""}`.toLowerCase();
        const addName = (additional?.name || "").toLowerCase();
        const dressy = /dress|gown|robe|kimono|skirt|gaun|yukata|maid/.test(name);
        const heavy = /heavy|plate|armor|armour|knight/.test(name);
        const cape = /cape|cloak|mantle/.test(name) || /cape|cloak/.test(addName);

        group = new THREE.Group(); scene.add(group);
        const add = (parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
          const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
        };
        const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true, ...opts });

        // Panggung + latar referensi foto avatar
        add(scene, new THREE.CylinderGeometry(1.25, 1.4, 0.14, 36), mat(0xd8d5cb), 0, -0.07, 0);
        add(scene, new THREE.TorusGeometry(1.25, 0.035, 10, 48), mat(0xb4832f, { metalness: 0.5, roughness: 0.35 }), 0, 0.01, 0, Math.PI / 2);
        if (avatarTex) add(scene, new THREE.PlaneGeometry(2.3, 2.9),
          new THREE.MeshBasicMaterial({ map: avatarTex, transparent: true, opacity: 0.3 }), 0, 1.55, -1.15);

        // --- Model Blender (GLB); material per bagian diwarnai dari foto ---
        let glbOk = false;
        try {
          const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
          const gltf = await new GLTFLoader().loadAsync(`/models/karakter-${gender}.glb`);
          if (disposed) return;
          const tint = (hex, f) => new THREE.Color(hex).lerp(new THREE.Color(0xffffff), f);
          const byMaterial = {
            Hair: { color: hairColor },
            Torso: { color: tint(torsoColor, torsoTex ? 0.55 : 0), map: torsoTex },
            Skirt: { color: tint(skirtColor, skirtTex ? 0.45 : 0), map: skirtTex },
            Sleeve: { color: torsoColor },
            Accent: { color: accentColor },
            Shoes: { color: accentColor },
            Additional: { color: addColor },
          };
          const show = {
            SkirtLong: dressy, SkirtShort: !dressy,
            ShoulderPads: heavy, Cape: cape,
            Wings: Boolean(additional) && /wing|sayap|angel|fairy/.test(addName),
            Ears: Boolean(additional) && /ear|telinga|cat|neko|bunny|rabbit|horn|tanduk|devil/.test(addName),
            Crown: Boolean(additional) && /crown|mahkota|tiara/.test(addName),
            Ribbon: Boolean(additional) && /ribbon|pita|bow/.test(addName),
            Hat: Boolean(additional) && !/wing|sayap|angel|fairy|ear|telinga|cat|neko|bunny|rabbit|horn|tanduk|devil|crown|mahkota|tiara|ribbon|pita|bow/.test(addName),
          };
          gltf.scene.traverse((o) => {
            if (!o.isMesh) return;
            if (o.name in show) o.visible = show[o.name];
            const spec = byMaterial[o.material?.name];
            if (spec) {
              o.material = o.material.clone();
              o.material.color.set(spec.color);
              if (spec.map) o.material.map = spec.map;
              o.material.needsUpdate = true;
            }
          });
          group.add(gltf.scene);
          glbOk = true;
        } catch { glbOk = false; }

        if (!glbOk) {
          // Cadangan procedural bila GLB gagal dimuat (warna foto tetap dipakai).
          const skin = mat(0xf2c9a4), dark = mat(0x2a2f38);
          for (const s of [-1, 1]) {
            add(group, new THREE.CylinderGeometry(0.11, 0.13, 0.72, 10), skin, 0.17 * s, 0.42, 0);
            add(group, new THREE.BoxGeometry(0.2, 0.13, 0.34), mat(accentColor), 0.17 * s, 0.07, 0.06);
          }
          add(group, new THREE.CylinderGeometry(0.34, dressy ? 0.72 : 0.46, dressy ? 0.95 : 0.62, 14, 1, true),
            mat(skirtColor, skirtTex ? { map: skirtTex } : {}), 0, dressy ? 0.95 : 1.02, 0);
          add(group, new THREE.CylinderGeometry(heavy ? 0.38 : 0.3, 0.38, 0.78, 14),
            mat(torsoColor, torsoTex ? { map: torsoTex } : {}), 0, 1.62, 0);
          add(group, new THREE.TorusGeometry(0.37, 0.055, 10, 24), mat(accentColor, { metalness: 0.4 }), 0, 1.27, 0, Math.PI / 2);
          for (const s of [-1, 1]) {
            add(group, new THREE.CylinderGeometry(0.09, 0.1, 0.68, 10), mat(torsoColor), 0.44 * s, 1.62, 0, 0, 0, 0.5 * s);
            add(group, new THREE.SphereGeometry(0.1, 12, 10), skin, 0.62 * s, 1.34, 0);
            if (heavy) add(group, new THREE.SphereGeometry(0.19, 14, 10), mat(accentColor, { metalness: 0.35 }), 0.42 * s, 1.92, 0);
          }
          if (cape) add(group, new THREE.CylinderGeometry(0.42, 0.78, 1.5, 14, 1, true, Math.PI * 0.65, Math.PI * 0.7), mat(skirtColor), 0, 1.25, -0.08);
          add(group, new THREE.SphereGeometry(0.34, 24, 18), skin, 0, 2.32, 0);
          for (const s of [-1, 1]) add(group, new THREE.SphereGeometry(0.045, 10, 8), dark, 0.12 * s, 2.36, 0.31);
          add(group, new THREE.SphereGeometry(0.05, 10, 8), mat(0xe88ca0), 0, 2.2, 0.325);
          const hair = add(group, new THREE.SphereGeometry(0.37, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), mat(hairColor), 0, 2.38, -0.02);
          hair.rotation.x = -0.25;
          add(group, new THREE.CylinderGeometry(0.3, 0.36, 0.75, 14, 1, true), mat(hairColor), 0, 2.05, -0.16);
          if (additional) {
            if (/wing|sayap|angel|fairy/.test(addName)) {
              for (const s of [-1, 1]) { const w = add(group, new THREE.ConeGeometry(0.34, 1.25, 6), mat(addColor, { transparent: true, opacity: 0.9 }), 0.55 * s, 1.95, -0.32, 0, 0, 1.05 * s); w.scale.z = 0.25; }
            } else if (/ear|telinga|cat|neko|bunny|rabbit|horn|tanduk|devil/.test(addName)) {
              for (const s of [-1, 1]) add(group, new THREE.ConeGeometry(0.13, 0.42, 8), mat(addColor), 0.22 * s, 2.78, 0, 0, 0, -0.25 * s);
            } else if (/crown|mahkota|tiara/.test(addName)) {
              add(group, new THREE.CylinderGeometry(0.24, 0.27, 0.18, 12, 1, true), mat(0xd9a94f, { metalness: 0.65, roughness: 0.3 }), 0, 2.72, 0);
              for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(group, new THREE.ConeGeometry(0.05, 0.18, 6), mat(0xd9a94f, { metalness: 0.65 }), Math.cos(a) * 0.24, 2.88, Math.sin(a) * 0.24); }
            } else if (/ribbon|pita|bow/.test(addName)) {
              for (const s of [-1, 1]) { const b = add(group, new THREE.ConeGeometry(0.16, 0.34, 6), mat(addColor), 0.3 * s, 2.68, 0.12, 0, 0, 1.35 * s); b.scale.z = 0.45; }
              add(group, new THREE.SphereGeometry(0.09, 12, 10), mat(addColor), 0, 2.68, 0.14);
            } else {
              add(group, new THREE.CylinderGeometry(0.46, 0.48, 0.05, 24), mat(addColor), 0, 2.62, 0);
              add(group, new THREE.CylinderGeometry(0.27, 0.31, 0.34, 18), mat(addColor), 0, 2.8, 0);
            }
          }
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
  }, [avatar?.id, outfit?.id, additional?.id, gender]);

  if (failed) return <div className="card text-zinc-700">Pratinjau 3D gagal dimuat di perangkat ini. Gambar avatar/pakaian terpilih tetap bisa dilihat di kartu pilihan.</div>;
  return (
    <div>
      <div ref={mountRef} className="h-[520px] w-full overflow-hidden rounded-lg border border-[#e6e4dc] bg-[#f7f6f2]" role="img" aria-label="Model karakter 3D buatan Blender dengan warna mengikuti foto pakaian terpilih, bisa digeser untuk memutar" />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setAuto((v) => !v)} className="btn min-h-10 px-4">{auto ? "Hentikan Putaran" : "Putar Otomatis"}</button>
        {[["perempuan", "Karakter Perempuan"], ["laki", "Karakter Laki-laki"]].map(([g, label]) => (
          <button key={g} type="button" aria-pressed={gender === g} onClick={() => setGender(g)}
            className={gender === g ? "btn-brass min-h-10 px-4" : "btn min-h-10 px-4"}>{label}</button>
        ))}
        <span className="text-xs text-zinc-500">Geser model untuk memutar manual.</span>
      </div>
      {swatches.length > 0 && (
        <div className="mt-3">
          <div className="flex flex-wrap gap-2" aria-label="Warna model dari foto pakaian">
            {swatches.map(([label, hex]) => (
              <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e4dc] bg-[#ffffff] py-1 pl-1.5 pr-2.5 text-xs text-zinc-600">
                <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: hexCss(hex) }} />
                {label} {hexCss(hex)}
              </span>
            ))}
          </div>
          {colorNote && <p className="mt-2 text-xs leading-relaxed text-zinc-500">{colorNote}</p>}
        </div>
      )}
    </div>
  );
}
