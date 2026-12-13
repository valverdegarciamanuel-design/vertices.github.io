/* Vértice — interacciones */
(function () {
  "use strict";

  /* Año del footer */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* Header con fondo al hacer scroll */
  const header = document.getElementById("header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Barra de progreso de lectura */
  const progress = document.getElementById("scrollProgress");
  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    progress.style.width = pct + "%";
  };
  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  /* Menú móvil */
  const menuBtn = document.getElementById("menuBtn");
  const nav = document.getElementById("nav");
  const closeMenu = () => {
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  };
  menuBtn.addEventListener("click", () => {
    const open = menuBtn.getAttribute("aria-expanded") === "true";
    menuBtn.setAttribute("aria-expanded", String(!open));
    nav.classList.toggle("open", !open);
    document.body.style.overflow = open ? "" : "hidden";
  });
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });

  /* Animación de entrada */
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls = document.querySelectorAll(".reveal");

  if (reduce || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in"));
  } else {
    revealEls.forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((c) =>
        c.classList.contains("reveal")
      );
      const i = siblings.indexOf(el);
      el.style.transitionDelay = Math.min(i * 70, 280) + "ms";
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* Contadores */
  const counters = document.querySelectorAll("[data-count]");
  const animateCount = (el) => {
    const target = Number(el.dataset.count);
    if (reduce) { el.textContent = target; return; }
    const start = performance.now();
    const dur = 1200;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target;
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const co = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            co.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => co.observe(el));
  }

  /* Scrollspy */
  const links = Array.from(nav.querySelectorAll("a"));
  const ids = links.map((a) => a.getAttribute("href")).filter((h) => h && h.startsWith("#"));
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((a) => a.removeAttribute("aria-current"));
          const active = links.find((a) => a.getAttribute("href") === "#" + entry.target.id);
          if (active) active.setAttribute("aria-current", "true");
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    ids.forEach((id) => {
      const sec = document.querySelector(id);
      if (sec) spy.observe(sec);
    });
  }

  /* Inclinación 3D de las tarjetas de trabajo */
  const canTilt =
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    window.matchMedia("(hover: hover)").matches;
  if (canTilt) {
    document.querySelectorAll(".work").forEach((card) => {
      const thumb = card.querySelector(".thumb");
      if (!thumb) return;
      card.addEventListener("pointermove", (e) => {
        const r = thumb.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add("tilting");
        thumb.style.transform =
          "rotateX(" + (-py * 7).toFixed(2) + "deg) rotateY(" +
          (px * 9).toFixed(2) + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", () => {
        card.classList.remove("tilting");
        thumb.style.transform = "";
      });
    });
  }

  /* Formulario -> mailto */
  const form = document.getElementById("contactForm");
  const note = document.getElementById("formNote");
  const EMAIL = "valverdegarcia.manuel@gmail.com"; // ← correo de contacto
  const submitBtn = form.querySelector('button[type="submit"]');

  const openMailto = (name, email, type, message) => {
    const subject = "Nuevo proyecto: " + type + " — " + name;
    const body = "Nombre: " + name + "\nEmail: " + email + "\nTipo: " + type + "\n\n" + message;
    window.location.href =
      "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  };

  const val = (field) => {
    const el = form.elements.namedItem(field);
    return el ? el.value.trim() : "";
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = val("name");
    const email = val("email");
    const type = val("type");
    const message = val("message");
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !emailOk || !message) {
      note.textContent = "Revisa el nombre, el email y el mensaje.";
      note.className = "form-note error";
      return;
    }

    /* En Netlify u otro hosting HTTP se envía de verdad.
       En local (file://) o si falla, se abre el correo como respaldo. */
    if (/^https?:$/.test(location.protocol)) {
      submitBtn.disabled = true;
      note.textContent = "Enviando…";
      note.className = "form-note";
      try {
        const res = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(new FormData(form)).toString(),
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        note.textContent = "Mensaje enviado. Te respondo en menos de 24 h.";
        note.className = "form-note ok";
        form.reset();
      } catch (err) {
        openMailto(name, email, type, message);
        note.textContent = "No se pudo enviar desde aquí. Abriendo tu correo… Si no ocurre nada, escríbeme a " + EMAIL + ".";
        note.className = "form-note ok";
        form.reset();
      } finally {
        submitBtn.disabled = false;
      }
      return;
    }

    openMailto(name, email, type, message);
    note.textContent = "Abriendo tu cliente de correo… Si no ocurre nada, escríbeme a " + EMAIL + ".";
    note.className = "form-note ok";
    form.reset();
  });

  /* Diagnóstico de web -> resultado + WhatsApp */
  const diagForm = document.getElementById("diagForm");
  if (diagForm) {
    const diagResult = document.getElementById("diagResult");
    const diagScore = document.getElementById("diagScore");
    const diagTitle = document.getElementById("diagTitle");
    const diagText = document.getElementById("diagText");
    const diagWhats = document.getElementById("diagWhats");
    const diagReset = document.getElementById("diagReset");
    const diagCount = document.getElementById("diagCount");
    const boxes = Array.from(diagForm.querySelectorAll('input[name="diag"]'));

    const results = [
      {
        title: "Tu web está en forma.",
        text: "No hay urgencias visibles. Si quieres, la reviso y te digo qué mejoraría sin tocar lo que ya funciona.",
      },
      {
        title: "Pierdes algunas oportunidades.",
        text: "Hay uno o dos detalles que suelen notarse rápido: velocidad, claridad y un botón de contacto visible. Puedes corregirlo sin rehacer la web.",
      },
      {
        title: "Tu web está frenando ventas.",
        text: "Cada visita se encuentra una barrera antes de contactar. Con una landing de 390 € o una página exprés de 40 € puedes empezar a corregirlo esta semana.",
      },
      {
        title: "Tu web te está costando clientes.",
        text: "Ahora mismo trabaja en tu contra: no se entiende, no se ve bien o no aparece. Merece una revisión urgente. Te digo por dónde empezar sin compromiso.",
      },
    ];

    const level = (n) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : 3);
    const checked = () => boxes.filter((b) => b.checked).length;
    const updateCount = () => {
      diagCount.textContent = checked();
    };
    boxes.forEach((b) => b.addEventListener("change", updateCount));

    diagForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const score = checked();
      const r = results[level(score)];

      diagScore.textContent = score;
      diagTitle.textContent = r.title;
      diagText.textContent = r.text;

      const msg =
        "Hola Manuel, he hecho el diagnóstico de mi web: " +
        score +
        "/6 problemas. ¿Me das tu opinión y me dices por dónde empezar?";
      diagWhats.href = "https://wa.me/34622384475?text=" + encodeURIComponent(msg);

      diagForm.hidden = true;
      diagResult.hidden = false;
      diagResult.focus({ preventScroll: true });
    });

    diagReset.addEventListener("click", () => {
      diagForm.reset();
      updateCount();
      diagResult.hidden = true;
      diagForm.hidden = false;
      const first = diagForm.querySelector("input");
      if (first) first.focus({ preventScroll: true });
    });
  }

  /* Calculadora orientativa de presupuesto */
  const calcForm = document.getElementById("calcForm");
  if (calcForm) {
    const calcPrice = document.getElementById("calcPrice");
    const calcDetail = document.getElementById("calcDetail");
    const calcNote = document.getElementById("calcNote");
    const calcWhats = document.getElementById("calcWhats");
    const format = (n) => new Intl.NumberFormat("es-ES").format(n) + " €";

    const updateCalc = () => {
      const pack = calcForm.querySelector('input[name="pack"]:checked');
      const extras = Array.from(calcForm.querySelectorAll('input[name="extra"]:checked'));
      if (!pack) return;
      const base = Number(pack.value);
      const total = base + extras.reduce((sum, el) => sum + Number(el.value), 0);
      const packName = pack.dataset.name || "Pack";
      const extraNames = extras.map((el) => el.dataset.name).filter(Boolean);

      calcPrice.textContent = format(total);
      calcDetail.textContent = extraNames.length
        ? packName + " + " + extraNames.join(", ")
        : packName;
      calcNote.textContent =
        total === 40
          ? "Pago único. Incluye diseño, desarrollo y una revisión en 72 h. Dominio y alojamiento aparte."
          : "Estimación orientativa. El precio final se confirma después de hablar. Dominio y alojamiento aparte.";

      const msg =
        "Hola Manuel, he usado la calculadora: " +
        packName +
        (extraNames.length ? " + " + extraNames.join(", ") : "") +
        " ≈ " +
        format(total) +
        ". ¿Me confirmas el presupuesto real?";
      calcWhats.href = "https://wa.me/34622384475?text=" + encodeURIComponent(msg);
    };

    calcForm.addEventListener("change", updateCalc);
    updateCalc();
  }

  /* Comparador antes/después */
  const compareStage = document.getElementById("compareStage");
  const compareRange = document.getElementById("compareRange");
  if (compareStage && compareRange) {
    const setCompare = () => compareStage.style.setProperty("--pos", compareRange.value + "%");
    compareRange.addEventListener("input", setCompare);
    setCompare();
  }

  /* Sello del hero arrastrable */
  const sticker = document.getElementById("heroSticker");
  const orb = document.getElementById("orb");
  if (sticker && orb) {
    let offsetX = 0;
    let offsetY = 0;
    let dragging = false;
    const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

    sticker.addEventListener("pointerdown", (e) => {
      const stickerRect = sticker.getBoundingClientRect();
      const orbRect = orb.getBoundingClientRect();
      offsetX = e.clientX - stickerRect.left;
      offsetY = e.clientY - stickerRect.top;
      sticker.style.left = stickerRect.left - orbRect.left + "px";
      sticker.style.top = stickerRect.top - orbRect.top + "px";
      sticker.style.right = "auto";
      sticker.style.bottom = "auto";
      dragging = true;
      sticker.classList.add("dragging");
      try {
        sticker.setPointerCapture(e.pointerId);
      } catch (err) {
        /* captura no disponible */
      }
      e.preventDefault();
    });

    sticker.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const orbRect = orb.getBoundingClientRect();
      const left = clamp(e.clientX - orbRect.left - offsetX, 0, orbRect.width - sticker.offsetWidth);
      const top = clamp(e.clientY - orbRect.top - offsetY, 0, orbRect.height - sticker.offsetHeight);
      sticker.style.left = left + "px";
      sticker.style.top = top + "px";
    });

    const stopDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      sticker.classList.remove("dragging");
      try {
        sticker.releasePointerCapture(e.pointerId);
      } catch (err) {
        /* ya liberado */
      }
    };
    sticker.addEventListener("pointerup", stopDrag);
    sticker.addEventListener("pointercancel", stopDrag);
    sticker.addEventListener("dblclick", () => {
      sticker.style.left = "";
      sticker.style.top = "";
      sticker.style.right = "";
      sticker.style.bottom = "";
    });
  }

  /* Modo oscuro */
  const themeToggle = document.getElementById("themeToggle");
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  const applyTheme = (theme) => {
    root.setAttribute("data-theme", theme);
    const dark = theme === "dark";
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#0e1116" : "#f4f1ea");
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(dark));
      themeToggle.setAttribute("aria-label", dark ? "Activar modo claro" : "Activar modo oscuro");
      const icon = themeToggle.querySelector("span");
      if (icon) icon.textContent = dark ? "☀" : "☾";
    }
  };

  applyTheme(root.getAttribute("data-theme") || "light");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("vertice-theme", next);
      } catch (err) {
        /* almacenamiento no disponible */
      }
    });
  }
})();
