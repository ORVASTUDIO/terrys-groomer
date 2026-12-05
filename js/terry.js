/* Terry's Groomer · lógica compartida por las tres plantillas
   - Armador de cita: arma el mensaje y lo manda por WhatsApp o Instagram
   - Aparición suave de elementos con la clase .rv

   Marcado que usa (cualquier plantilla puede acomodarlo como quiera):
   [data-field="nombre|colonia|notas"]   campos de texto
   [data-group="tamano|pelo|servicio|dias|horario"] con botones [data-v]; [data-multi] permite varios
   [data-preview]   donde se muestra el mensaje
   [data-progress]  barra (se le pone width) · [data-pct] texto del porcentaje
   [data-send="wa|ig"]  botones de envío · [data-hint] texto de ayuda
   [data-pick="Baño completo"]  enlaces que preseleccionan un servicio
*/
(() => {
  // WhatsApp de Terry's Groomer: 81 8684 9209 (tomado de su post de contacto)
  const WHATSAPP = "528186849209";
  const INSTAGRAM = "terrys_groomer";

  // Si la página pregunta cómo llega el perrito (data-group="entrega"), la colonia solo se pide cuando pasan por él
  const LLEVO = "Yo lo llevo a la estética";
  const hasEntrega = !!document.querySelector('[data-group="entrega"]');
  const required = () => ["nombre", "tamano", "pelo", "servicio", ...(hasEntrega ? ["entrega"] : []), ...(state.entrega === LLEVO ? [] : ["colonia"])];
  const NAMES = { nombre: "nombre", tamano: "tamaño", pelo: "pelo", servicio: "servicio", entrega: "cómo llega", colonia: "colonia" };
  const state = { nombre: "", tamano: "", pelo: "", servicio: "", entrega: "", colonia: "", dias: [], horario: "", notas: "" };
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  let text = "";

  $$("[data-field]").forEach(el => el.addEventListener("input", () => {
    state[el.dataset.field] = el.value.trim(); render();
  }));

  $$("[data-group]").forEach(g => {
    const key = g.dataset.group, multi = g.hasAttribute("data-multi");
    g.querySelectorAll("[data-v]").forEach(b => b.setAttribute("aria-pressed", "false"));
    g.addEventListener("click", e => {
      const b = e.target.closest("[data-v]"); if (!b) return;
      const on = b.getAttribute("aria-pressed") !== "true";
      if (!multi) g.querySelectorAll("[data-v]").forEach(x => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", on);
      state[key] = multi
        ? [...g.querySelectorAll('[aria-pressed="true"]')].map(x => x.dataset.v)
        : (on ? b.dataset.v : "");
      render();
      document.dispatchEvent(new CustomEvent("cita:pick", { detail: { key, value: state[key] } }));
    });
  });

  $$("[data-pick]").forEach(a => a.addEventListener("click", () => {
    const b = document.querySelector(`[data-group="servicio"] [data-v="${a.dataset.pick}"]`);
    if (b && b.getAttribute("aria-pressed") !== "true") b.click();
  }));

  function render() {
    const cuando = [state.dias.join(", "), state.horario.toLowerCase()].filter(Boolean).join(" · ").replace(/^./, c => c.toUpperCase());
    // [etiqueta, valor, opcional]  (sin valor = línea fija)
    const rows = [
      [hasEntrega ? "Hola Terry's Groomer, quiero agendar una cita 🐶" : "Hola Terry's Groomer, quiero agendar una cita a domicilio 🐶"],
      [""],
      ["Perrito: ", state.nombre], ["Tamaño: ", state.tamano], ["Pelo: ", state.pelo],
      ["Servicio: ", state.servicio],
      ...(hasEntrega ? [["Entrega: ", state.entrega]] : []),
      ["Colonia: ", state.colonia, state.entrega === LLEVO],
      ["Cuándo: ", cuando, true], ["Notas: ", state.notas, true],
      [""],
      ["¿Qué horarios tienen y cuál sería el precio?"],
    ].filter(([, v, opt]) => !opt || v);

    text = rows.map(([k, v]) => k + (v ?? "")).join("\n");
    const html = rows.map(([k, v]) => esc(k) + (v === undefined ? "" : v ? `<b>${esc(v)}</b>` : "<em>—</em>")).join("\n");
    $$("[data-preview]").forEach(p => p.innerHTML = html);

    const REQ = required();
    const done = REQ.filter(k => state[k]).length;
    const pct = Math.round(done / REQ.length * 100);
    const ready = done === REQ.length;
    $$("[data-progress]").forEach(b => b.style.width = pct + "%");
    $$("[data-pct]").forEach(b => b.textContent = pct + "%");
    $$("[data-send]").forEach(b => b.setAttribute("aria-disabled", !ready));
    $$("[data-hint]").forEach(h => h.textContent = ready
      ? "Listo. Elige por dónde mandarlo."
      : "Falta: " + REQ.filter(k => !state[k]).map(k => NAMES[k]).join(", ") + ".");
    $$('[data-send="wa"]').forEach(a => { a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`; a.target = "_blank"; a.rel = "noopener"; });
    $$('[data-send="ig"]').forEach(a => { a.href = `https://ig.me/m/${INSTAGRAM}`; a.target = "_blank"; a.rel = "noopener"; });
  }

  // Instagram no permite mandar texto en el enlace: se copia y el cliente lo pega
  const toast = Object.assign(document.createElement("div"), { textContent: "Mensaje copiado. En el chat solo pégalo." });
  toast.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translate(-50%,16px);background:#161514;color:#fff;padding:13px 20px;border-radius:10px;font:500 14px/1.3 system-ui,sans-serif;opacity:0;transition:.3s;z-index:999;pointer-events:none";
  document.body.append(toast);
  $$('[data-send="ig"]').forEach(a => a.addEventListener("click", () => {
    navigator.clipboard?.writeText(text).catch(() => {});
    toast.style.opacity = 1; toast.style.transform = "translate(-50%,0)";
    setTimeout(() => { toast.style.opacity = 0; toast.style.transform = "translate(-50%,16px)"; }, 2600);
  }));

  // Aparición al hacer scroll. En los grupos .stagger cada elemento entra después del anterior (--i)
  $$(".stagger").forEach(g => [...g.children].forEach((c, i) => c.style.setProperty("--i", i)));
  // Se repite cada vez: al salir de la pantalla se reinicia y al volver entra de nuevo
  const io = new IntersectionObserver(es => es.forEach(e => {
    const el = e.target;
    if (e.isIntersecting && e.intersectionRatio >= .08) {
      if (el.classList.contains("in")) return;
      el.classList.add("in");
      // ya que entró todo, quitar los retrasos para que el hover responda al instante
      if (el.classList.contains("stagger")) { clearTimeout(el._done); el._done = setTimeout(() => el.classList.add("done"), 300 + el.children.length * 60 + 900); }
    } else if (!e.isIntersecting) {
      clearTimeout(el._done);
      el.classList.remove("in", "done");
    }
  }), { threshold: [0, .08] });
  $$(".rv").forEach(el => io.observe(el));

  window.Cita = { state, required, filled: k => Array.isArray(state[k]) ? state[k].length > 0 : !!state[k] };
  render();
})();
