/* Vértice — nube de puntos 3D interactiva.
   Sin librerías: proyección en perspectiva sobre canvas 2D.
   Las anclas (puntos coral) revelan una cualidad al pasar el cursor. */
(function () {
  "use strict";

  const orb = document.getElementById("orb");
  const canvas = document.getElementById("vertexCanvas");
  const label = document.getElementById("orbLabel");
  const hint = document.getElementById("orbHint");
  if (!orb || !canvas || !label) return;

  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  const FOCAL = 2.9;

  const COL_FAR = [143, 160, 255];
  const COL_NEAR = [46, 75, 255];
  const CORAL = [255, 90, 54];

  let W = 1, H = 1, R = 1;

  /* ---------- geometría ---------- */
  const pts = [];
  const N = 1150;
  const GA = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = GA * i;
    const j = 1 + (Math.random() - 0.5) * 0.05;
    pts.push({ x: Math.cos(a) * r * j, y: y * j, z: Math.sin(a) * r * j, dust: false });
  }
  for (let i = 0; i < 240; i++) {
    const u = Math.random() * 2 - 1;
    const a = Math.random() * TAU;
    const r = Math.cbrt(Math.random()) * 0.92;
    const rr = Math.sqrt(1 - u * u);
    pts.push({ x: Math.cos(a) * rr * r, y: u * r, z: Math.sin(a) * rr * r, dust: true });
  }

  const rad = (d) => (d * Math.PI) / 180;
  const defs = [
    { lat: 18, lon: 10, t: "Diseño a medida", d: "Nada de plantillas" },
    { lat: -10, lon: 68, t: "Rendimiento 98+", d: "Carga en menos de 1,5 s" },
    { lat: 34, lon: 132, t: "SEO técnico", d: "Visible en Google" },
    { lat: -26, lon: 198, t: "Responsive real", d: "Impecable en móvil" },
    { lat: 6, lon: 250, t: "Accesibilidad AA", d: "Para todas las personas" },
    { lat: -42, lon: 305, t: "Código limpio", d: "Fácil de mantener" },
    { lat: 48, lon: 338, t: "Entrega en 7 días", d: "Sin sorpresas" },
    { lat: 2, lon: 108, t: "Animación sutil", d: "Sin marear" },
  ];
  const anchors = defs.map((a) => {
    const la = rad(a.lat), lo = rad(a.lon);
    return {
      t: a.t, d: a.d, lon: a.lon,
      x: Math.cos(la) * Math.cos(lo) * 1.02,
      y: Math.sin(la) * 1.02,
      z: Math.cos(la) * Math.sin(lo) * 1.02,
    };
  });

  /* ---------- estado ---------- */
  let spin = 0.6;
  let pitch = -0.1;
  let easeX = 0, easeY = 0, targetX = 0, targetY = 0;
  const pointer = { x: -9999, y: -9999, inside: false };
  let active = null;
  let hinted = false;
  let autoIdx = 0;
  let autoAt = 0;
  let autoStarted = false;
  const AUTO_MS = 2800;

  function resize() {
    const rect = orb.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W, H) * 0.355;
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(orb);
  resize();

  /* ---------- puntero ---------- */
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.inside = true;
    targetX = (pointer.y / H - 0.5) * 0.75;
    targetY = (pointer.x / W - 0.5) * 1.05;
  }, { passive: true });

  function leave() {
    pointer.inside = false;
    pointer.x = pointer.y = -9999;
    targetX = 0;
    targetY = 0;
  }
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointercancel", leave);

  /* ---------- utilidades ---------- */
  function project(p, cy, sy, cp, sp) {
    const x1 = p.x * cy + p.z * sy;
    const z1 = -p.x * sy + p.z * cy;
    const y1 = p.y * cp - z1 * sp;
    const z2 = p.y * sp + z1 * cp;
    const f = FOCAL / (FOCAL - z2);
    return {
      x: W * 0.5 + x1 * R * f,
      y: H * 0.5 - y1 * R * f,
      z: z2,
      f: f,
    };
  }

  function mix(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t),
    ];
  }

  /* ---------- bucle ---------- */
  let last = 0;
  function frame(now) {
    const t = now || 0;
    const dt = Math.min(40, t - last || 16);
    last = t;

    if (!reduce) spin += dt * 0.00022;
    easeX += (targetX - easeX) * 0.07;
    easeY += (targetY - easeY) * 0.07;

    const yaw = spin + easeY;
    const pit = pitch + easeX;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pit), sp = Math.sin(pit);

    ctx.clearRect(0, 0, W, H);

    /* aro técnico */
    ctx.save();
    ctx.strokeStyle = "rgba(20,19,17,.08)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.24, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.38, 0, TAU); ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const a = k * (Math.PI / 2) + yaw * 0.5;
      const c = Math.cos(a), s = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(W / 2 + c * R * 1.24, H / 2 + s * R * 1.24);
      ctx.lineTo(W / 2 + c * R * 1.38, H / 2 + s * R * 1.38);
      ctx.stroke();
    }
    ctx.restore();

    /* proyecta nube */
    const proj = new Array(pts.length);
    for (let i = 0; i < pts.length; i++) proj[i] = project(pts[i], cy, sy, cp, sp);
    const order = proj.map((_, i) => i).sort((a, b) => proj[a].z - proj[b].z);

    for (let k = 0; k < order.length; k++) {
      const i = order[k];
      const p = proj[i];
      const zn = Math.max(0, Math.min(1, (p.z + 1) / 2));
      const size = (pts[i].dust ? 0.75 : 1.1) * p.f * (0.6 + 0.9 * zn);
      const alpha = (pts[i].dust ? 0.08 : 0.14) + 0.65 * zn * zn;
      const c = mix(COL_FAR, COL_NEAR, zn);
      ctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + alpha.toFixed(3) + ")";
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
    }

    /* proyecta anclas y detecta hover */
    let best = null, bestD = 48 * 48;
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const p = project(a, cy, sy, cp, sp);
      a._x = p.x; a._y = p.y; a._z = p.z; a._f = p.f;
      if (!pointer.inside || p.z < -0.15) continue;
      const dx = p.x - pointer.x, dy = p.y - pointer.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = a; }
    }

    /* foco: hover del usuario o ciclo automático */
    let focus = null;
    if (pointer.inside && best) {
      focus = best;
      if (best && !hinted) {
        hinted = true;
        if (hint) hint.classList.add("hide");
      }
    } else {
      if (!autoStarted) {
        autoStarted = true;
        autoAt = t;
      } else if (t - autoAt > AUTO_MS) {
        autoAt = t;
        for (let k = 0; k < anchors.length; k++) {
          autoIdx = (autoIdx + 1) % anchors.length;
          if (anchors[autoIdx]._z > 0.05) break;
        }
      }
      focus = anchors[autoIdx];
    }
    active = focus;

    /* anclas */
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const zn = Math.max(0, Math.min(1, (a._z + 1) / 2));
      const pulse = (Math.sin(t * 0.0024 + a.lon * 0.1) + 1) / 2;
      const r = (2.1 + 1.9 * zn) * (a._f / FOCAL) * (1 + pulse * 0.22);
      const on = a === active;
      const bright = (0.28 + 0.72 * zn) * (on ? 1 : 0.9);

      ctx.beginPath();
      ctx.arc(a._x, a._y, r * 3.1, 0, TAU);
      ctx.fillStyle = "rgba(255,90,54," + (0.07 + 0.1 * bright).toFixed(3) + ")";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(a._x, a._y, r, 0, TAU);
      ctx.fillStyle = "rgba(255,90,54," + (0.55 + 0.45 * bright).toFixed(3) + ")";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(a._x, a._y, r * 0.42, 0, TAU);
      ctx.fillStyle = "rgba(255,246,240," + (0.6 + 0.4 * bright).toFixed(3) + ")";
      ctx.fill();

      if (on) {
        const ring = r * (3.4 + 1.6 * pulse);
        ctx.beginPath();
        ctx.arc(a._x, a._y, ring, 0, TAU);
        ctx.strokeStyle = "rgba(255,90,54,.45)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    /* etiqueta DOM */
    if (active) {
      label.style.left = Math.max(70, Math.min(W - 70, active._x)) + "px";
      label.style.top = active._y + "px";
      label.classList.toggle("below", active._y < 96);
      if (label.dataset.id !== active.t) {
        label.dataset.id = active.t;
        label.querySelector("strong").textContent = active.t;
        label.querySelector("span").textContent = active.d;
      }
      label.classList.add("show");
    } else {
      label.classList.remove("show");
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
