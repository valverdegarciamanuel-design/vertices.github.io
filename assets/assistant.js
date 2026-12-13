/* Vértice — asistente + mini anuncios de ayuda.
   Sin backend: respuestas guiadas y enlaces a las secciones. */
(function () {
  "use strict";

  const root = document.getElementById("assistant");
  const panel = document.getElementById("assistantPanel");
  const launcher = document.getElementById("assistantLauncher");
  const closeBtn = document.getElementById("assistantClose");
  const body = document.getElementById("assistantBody");
  const quick = document.getElementById("assistantQuick");
  const form = document.getElementById("assistantForm");
  const input = document.getElementById("assistantInput");
  const tipsEl = document.getElementById("tips");
  if (!root || !panel) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let opened = false;
  let greeted = false;

  const norm = (s) =>
    s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const esc = (s) =>
    s.replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );

  /* ---------------- mensajes ---------------- */
  function addMsg(kind, html) {
    const el = document.createElement("div");
    el.className = "msg " + kind;
    el.innerHTML = html;
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }

  function addTyping() {
    const el = document.createElement("div");
    el.className = "msg bot typing";
    el.innerHTML = "<i></i><i></i><i></i>";
    el.setAttribute("aria-label", "Escribiendo");
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }

  function setChips(items) {
    quick.innerHTML = "";
    (items || []).forEach((it) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = it.label;
      b.addEventListener("click", () => {
        if (it.go) {
          closeAssistant();
          const target = document.querySelector(it.go);
          if (target) {
            target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
          }
        } else {
          send(it.q, it.label);
        }
      });
      quick.appendChild(b);
    });
  }

  function botReply(html, chips, delay) {
    const t = addTyping();
    setTimeout(() => {
      t.remove();
      addMsg("bot", html);
      setChips(chips);
    }, delay == null ? 560 : delay);
  }

  const GREETING =
    "¡Hola! 👋 Soy el asistente de Vértice. Te ayudo con precios, plazos o con saber qué pack te encaja. ¿Qué necesitas?";

  const INITIAL = [
    { label: "Precios", q: "precios" },
    { label: "Página 40 €", q: "pagina expres" },
    { label: "Diagnóstico gratis", q: "diagnostico" },
    { label: "Quiero una web", q: "quiero una web" },
    { label: "Quiero una tienda", q: "quiero una tienda" },
    { label: "Hablar con una persona", q: "persona" },
  ];

  function resolve(qRaw) {
    const q = norm(qRaw);

    if (/(precio|precios|coste|cuesta|tarifa|presupuesto|packs?)/.test(q)) {
      return {
        html:
          "Estas son las opciones:<br>• <strong>Página exprés</strong> — 40 € (pago único)<br>• <strong>Landing</strong> — 390 €<br>• <strong>Web completa</strong> — 890 €<br>• <strong>Tienda online</strong> — 1.490 €<br><br>¿Cuál encaja contigo?",
        chips: [
          { label: "¿Cuál me conviene?", q: "no se cual elegir" },
          { label: "Ver packs", go: "#precios" },
          { label: "Hablar con una persona", q: "persona" },
        ],
      };
    }

    if (/(cual|conviene|elegir|no se|recomiend)/.test(q)) {
      return {
        html:
          "Depende de lo que necesites:<br>• Empezar ya con una página sencilla → <strong>Página exprés 40 €</strong>.<br>• Una página pensada para captar clientes → <strong>Landing 390 €</strong>.<br>• Contar tu negocio entero y tener blog → <strong>Web completa 890 €</strong>.<br>• Vender productos → <strong>Tienda 1.490 €</strong>.<br><br>Si me cuentas a qué te dedicas, te oriento mejor.",
        chips: [
          { label: "Ir al formulario", go: "#contacto" },
          { label: "Ver trabajos", go: "#trabajos" },
          { label: "Ver precios", go: "#precios" },
        ],
      };
    }

    if (/(plazo|tiempo|tarda|tardais|entrega|dias|semanas|cuando estara)/.test(q)) {
      return {
        html:
          "Los plazos son:<br>• <strong>Página exprés</strong>: 72 h.<br>• <strong>Landing</strong>: 4–5 días.<br>• <strong>Web completa</strong>: 7–10 días.<br>• <strong>Tienda</strong>: 2–3 semanas.<br><br>La fecha se fija antes de empezar y se mantiene.",
        chips: [
          { label: "Ver packs", go: "#precios" },
          { label: "Hablar con una persona", q: "persona" },
        ],
      };
    }

    if (/(pagina expres|pagina express|pagina de 40|web de 40|40|barat|economic|plantilla|presencia)/.test(q)) {
      return {
        html:
          "La <strong>Página exprés</strong> son 40 €, pago único. Incluye 1 página de plantilla con hasta 4 secciones, formulario, WhatsApp, móvil y SEO básico. Entrega en 72 h. Dominio y hosting aparte. Si luego amplías, los 40 € se descuentan.",
        chips: [
          { label: "Empezar por 40 €", go: "#contacto" },
          { label: "Ver packs", go: "#precios" },
          { label: "Hablar con una persona", q: "persona" },
        ],
      };
    }

    if (/(tienda|ecommerce|vender|productos)/.test(q)) {
      return {
        html:
          "La <strong>Tienda online</strong> son 1.490 €: catálogo, pagos, envíos y checkout optimizado. Entrega en 2–3 semanas. ¿Te paso al formulario?",
        chips: [
          { label: "Rellenar formulario", go: "#contacto" },
          { label: "Ver precios", go: "#precios" },
          { label: "Hablar con una persona", q: "persona" },
        ],
      };
    }

    if (/(diagnostico|revis|auditoria|analizar|mi web)/.test(q)) {
      return {
        html:
          "Haz el <strong>diagnóstico gratis</strong>: 6 preguntas y en 30 segundos sabrás si tu web está frenando clientes y qué arreglar primero. Sin registro.",
        chips: [
          { label: "Hacer el diagnóstico", go: "#diagnostico" },
          { label: "Hablar con una persona", q: "persona" },
        ],
      };
    }

    if (/(web|landing|pagina|negocio|proyecto)/.test(q)) {
      return {
        html:
          "La <strong>Web completa</strong> son 890 €: diseño a medida, hasta 6 páginas + blog, SEO técnico y formación. Entrega en 7–10 días. Si solo necesitas una página, la <strong>Landing</strong> son 390 €. Y si buscas algo mínimo para empezar, la <strong>Página exprés</strong> son 40 €.<br><br>¿Empezamos?",
        chips: [
          { label: "Rellenar formulario", go: "#contacto" },
          { label: "Ver trabajos", go: "#trabajos" },
          { label: "Ver precios", go: "#precios" },
        ],
      };
    }

    if (/(seo|google|posicion)/.test(q)) {
      return {
        html:
          "Incluyo SEO técnico en todos los packs: velocidad, títulos, sitemap y datos estructurados. Lo básico bien hecho, sin prometer el primer puesto.",
        chips: [
          { label: "Ver servicios", go: "#servicios" },
          { label: "Ver precios", go: "#precios" },
        ],
      };
    }

    if (/(mantenimiento|cuota|mensual|actualizacion)/.test(q)) {
      return {
        html:
          "No hay cuota mensual obligatoria: la web es tuya y puedes editarla con la formación que incluyo. Si buscas algo pequeño para empezar, la Página exprés son 40 € (pago único).",
        chips: [
          { label: "Ver página exprés", go: "#precios" },
          { label: "Hablar con una persona", q: "persona" },
        ],
      };
    }

    if (/(persona|humano|contacto|hablar|llamar|email|correo|whatsapp)/.test(q)) {
      return {
        html:
          "Claro. Escríbeme a <a href='mailto:valverdegarcia.manuel@gmail.com'>valverdegarcia.manuel@gmail.com</a> o por WhatsApp al <a href='https://wa.me/34622384475' target='_blank' rel='noopener'>+34 622 38 44 75</a>. Respondo en menos de 24 h.",
        chips: [
          { label: "Ir al formulario", go: "#contacto" },
          { label: "Ver WhatsApp", go: "#contacto" },
        ],
      };
    }

    if (/(hola|buenas|hey|que tal)/.test(q)) {
      return {
        html: "¡Hola! ¿Buscas una web nueva, una tienda o una página exprés de 40 € para empezar?",
        chips: INITIAL,
      };
    }

    if (/(gracias|genial|perfecto)/.test(q)) {
      return {
        html: "¡Gracias a ti! Si te surge otra duda, aquí estoy. ✳",
        chips: [
          { label: "Ver precios", go: "#precios" },
          { label: "Ir al formulario", go: "#contacto" },
        ],
      };
    }

    return {
      html:
        "No quiero inventarme datos. Te paso con una persona: <a href='mailto:valverdegarcia.manuel@gmail.com'>valverdegarcia.manuel@gmail.com</a>, o elige una opción:",
      chips: [
        { label: "Ver precios", go: "#precios" },
        { label: "Ir al formulario", go: "#contacto" },
        { label: "Hablar con una persona", q: "persona" },
      ],
    };
  }

  function send(text, label) {
    const value = (text || "").trim();
    if (!value) return;
    addMsg("user", esc(label || value));
    const r = resolve(value);
    botReply(r.html, r.chips, 650);
  }

  /* ---------------- abrir / cerrar ---------------- */
  function openAssistant() {
    if (opened) return;
    opened = true;
    root.classList.add("open");
    document.body.classList.add("assistant-open");
    panel.setAttribute("aria-hidden", "false");
    panel.inert = false;
    launcher.setAttribute("aria-expanded", "true");
    clearTimeout(tipTimer);
    if (tipsEl) tipsEl.innerHTML = "";
    if (!greeted) {
      greeted = true;
      botReply(GREETING, INITIAL, 380);
    }
    setTimeout(() => {
      const first = quick.querySelector("button");
      if (first) first.focus({ preventScroll: true });
    }, 500);
  }

  function closeAssistant() {
    if (!opened) return;
    opened = false;
    root.classList.remove("open");
    document.body.classList.remove("assistant-open");
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus({ preventScroll: true });
    scheduleTip();
  }

  launcher.addEventListener("click", () => (opened ? closeAssistant() : openAssistant()));
  closeBtn.addEventListener("click", closeAssistant);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && opened) closeAssistant();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) return;
    input.value = "";
    send(v, v);
  });

  /* ---------------- mini anuncios ---------------- */
  const TIPS = [
    {
      tag: "Oferta",
      text: "¿Aún no tienes web? Empieza con una página exprés por 40 €, lista en 72 h.",
      label: "Ver página exprés",
      href: "#precios",
    },
    {
      tag: "Gratis",
      text: "¿Tu web está perdiendo clientes? Haz el diagnóstico de 6 preguntas y sal de dudas.",
      label: "Hacer diagnóstico",
      href: "#diagnostico",
    },
    {
      tag: "Ayuda",
      text: "¿No sabes qué pack elegir? El asistente te lo resuelve en dos preguntas.",
      label: "Abrir asistente",
      action: "assistant",
    },
    {
      tag: "SEO",
      text: "Si no apareces en Google cuando te buscan, estás regalando clientes.",
      label: "Ver packs",
      href: "#precios",
    },
  ];

  let tipIndex = 0;
  let tipTimer = null;
  let tipsClosed = 0;
  let tipsShown = 0;

  function scheduleTip(delay) {
    clearTimeout(tipTimer);
    if (!tipsEl || tipsClosed >= 2) return;
    tipTimer = setTimeout(showTip, delay == null ? 12000 : delay);
  }

  function dismissTip(el) {
    if (!el || !el.isConnected) return;
    clearTimeout(tipTimer);
    el.classList.add("out");
    setTimeout(() => {
      el.remove();
      scheduleTip();
    }, 340);
  }

  function showTip() {
    if (!tipsEl || opened || tipsClosed >= 2 || tipsShown >= TIPS.length) return;
    const t = TIPS[tipIndex % TIPS.length];
    tipIndex++;
    tipsShown++;
    tipsEl.innerHTML = "";

    const el = document.createElement("div");
    el.className = "tip";
    el.setAttribute("role", "status");
    el.innerHTML =
      '<div class="tip-top"><span class="tip-tag">' + t.tag + "</span>" +
      '<button class="tip-close" type="button" aria-label="Cerrar anuncio de ayuda">×</button></div>' +
      "<p>" + t.text + "</p>" +
      '<span class="tip-link" role="button" tabindex="0">' + t.label + " ↗</span>";

    el.querySelector(".tip-close").addEventListener("click", () => {
      tipsClosed++;
      dismissTip(el);
    });

    const link = el.querySelector(".tip-link");
    const activate = () => {
      dismissTip(el);
      if (t.action === "assistant") {
        openAssistant();
      } else {
        const target = document.querySelector(t.href);
        if (target) {
          target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        }
      }
    };
    link.addEventListener("click", activate);
    link.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });

    tipsEl.appendChild(el);
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => dismissTip(el), 14000);
  }

  if (tipsEl) scheduleTip(7000);
})();
