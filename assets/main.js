(() => {
  const data = JSON.parse(document.getElementById("site-data").textContent);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const find = (key, id) => data[key].find((o) => o.id === id);
  const money = (n) => "$" + n;

  /* illustrations */
  $$("[data-art]").forEach((node) => {
    const kind = node.dataset.art;
    node.innerHTML = kind === "showpiece"
      ? Art.cake({ tiers: [10, 8, 6], frosting: "#FFF4DC", finishes: ["cherries", "flowers"], center: false })
      : Art[kind]();
  });

  /* cake builder */
  const builder = $("#builder");
  const selection = () => {
    const f = new FormData(builder);
    return { size: f.get("size"), sponge: f.get("sponge"), filling: f.get("filling"), frosting: f.get("frosting"), finishes: f.getAll("finish") };
  };
  const cakePrice = (c) => find("sizes", c.size).price + c.finishes.reduce((n, id) => n + find("finishes", id).price, 0);
  const describe = (c) => {
    const extras = c.finishes.map((id) => find("finishes", id).label.toLowerCase());
    return `${find("sponges", c.sponge).label} sponge, ${find("fillings", c.filling).label.toLowerCase()}, ${find("frostings", c.frosting).label.toLowerCase()}` +
      (extras.length ? `, ${extras.join(", ")}` : "");
  };
  function drawPreview() {
    const c = selection(), size = find("sizes", c.size);
    $("#preview").innerHTML = Art.cake({
      tiers: size.tiers, sponge: find("sponges", c.sponge).color, filling: find("fillings", c.filling).color,
      frosting: find("frostings", c.frosting).color, finishes: c.finishes, cut: true,
    });
    $("#preview").setAttribute("aria-label", `${size.label} cake: ${describe(c)}`);
    $("#summary").textContent = `${size.label}, serves ${size.serves}. ${describe(c)}.`;
    $("#price").textContent = money(cakePrice(c));
  }
  builder.addEventListener("change", drawPreview);
  builder.addEventListener("submit", (e) => e.preventDefault());

  /* order */
  const form = $("#order-form");
  const cakes = [];
  const boxInputs = $$('input[name^="box_"]');
  const qty = (input) => Math.min(20, Math.max(0, Math.floor(Number(input.value) || 0)));

  function orderLines() {
    const lines = cakes.map((c, i) => ({ title: `${find("sizes", c.size).label} cake`, detail: describe(c), cost: cakePrice(c), cake: i }));
    boxInputs.forEach((input) => {
      const n = qty(input), box = find("boxes", input.name.slice(4));
      if (n) lines.push({ title: `${n} × ${box.label}`, detail: "", cost: n * box.price });
    });
    return lines;
  }
  function renderTicket() {
    const lines = orderLines(), list = $("#lines");
    list.textContent = "";
    if (!lines.length) list.innerHTML = '<li class="empty">Nothing yet. <a href="#cakes">Build a cake</a> or <a href="#boxes">add a box</a>.</li>';
    const delivery = form.elements.handoff.value === "delivery" && lines.length;
    const shown = delivery ? [...lines, { title: "Delivery", detail: "", cost: data.deliveryFee }] : lines;
    shown.forEach((line) => {
      const li = document.createElement("li"), left = document.createElement("span"), right = document.createElement("span");
      left.textContent = line.title;
      if (line.detail) { const d = document.createElement("small"); d.textContent = line.detail; left.append(d); }
      if (line.cake !== undefined) {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = "Remove"; b.setAttribute("aria-label", `Remove ${line.title}`);
        b.onclick = () => { cakes.splice(line.cake, 1); renderTicket(); resetAdd(); $("#ticket-title").focus(); };
        left.append(b);
      }
      right.textContent = money(line.cost);
      li.append(left, right);
      list.append(li);
    });
    $("#total").textContent = money(shown.reduce((n, l) => n + l.cost, 0));
  }

  const addButton = $("#add-cake");
  const resetAdd = () => { addButton.textContent = "Add this cake to my order"; delete addButton.dataset.added; };
  addButton.addEventListener("click", () => {
    if (addButton.dataset.added) { $("#order").scrollIntoView(); form.elements.name.focus({ preventScroll: true }); return; }
    if (cakes.length >= 5) { addButton.textContent = "Five cakes is the limit per request"; return; }
    cakes.push(selection());
    renderTicket();
    addButton.textContent = "Added. See your order";
    addButton.dataset.added = "1";
  });
  builder.addEventListener("change", resetAdd);

  $$(".qty").forEach((group) => {
    const input = $("input", group);
    $$("button", group).forEach((b) => b.addEventListener("click", () => { input.value = qty({ value: qty(input) + Number(b.dataset.step) }); renderTicket(); }));
    input.addEventListener("change", () => { input.value = qty(input); renderTicket(); });
  });

  const pad = (n) => String(n).padStart(2, "0");
  const earliest = new Date();
  earliest.setDate(earliest.getDate() + data.leadDays);
  form.elements.date.min = `${earliest.getFullYear()}-${pad(earliest.getMonth() + 1)}-${pad(earliest.getDate())}`;
  form.elements.date.max = `${earliest.getFullYear() + 1}-${pad(earliest.getMonth() + 1)}-${pad(Math.min(earliest.getDate(), 28))}`;

  form.addEventListener("change", (e) => {
    if (e.target.name !== "handoff") return; // redrawing on every blur would swallow clicks on Remove
    const delivery = form.elements.handoff.value === "delivery";
    $("#address-field").hidden = !delivery;
    form.elements.address.required = delivery;
    renderTicket();
  });
  function clearErrors() {
    $$(".error", form).forEach((n) => n.remove());
    $$("[aria-invalid]", form).forEach((n) => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-describedby"); });
  }
  form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid")) clearErrors(); });

  const status = $("#status");
  function say(message) {
    status.textContent = "";
    const p = document.createElement("p");
    p.textContent = message;
    status.append(p);
    status.hidden = false;
    status.focus({ preventScroll: true });
    status.scrollIntoView({ block: "nearest" });
  }

  function problem() {
    const f = form.elements;
    const checks = [
      [f.name, !f.name.value.trim(), "Add your name."],
      [f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()), "Add an email address we can reply to, like name@example.com."],
      [f.date, !f.date.value || f.date.value < f.date.min || f.date.value > f.date.max, `Choose a date at least ${data.leadDays} days from today and within a year.`],
      [f.address, f.handoff.value === "delivery" && !f.address.value.trim(), "Add a delivery address, or switch to pickup."],
    ];
    const bad = checks.find((c) => c[1]);
    if (bad) {
      const [field, , message] = bad, note = document.createElement("span");
      note.className = "error"; note.id = "field-error"; note.textContent = message;
      field.after(note);
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", note.id);
      field.focus({ preventScroll: true });
      field.closest("label").scrollIntoView({ block: "center" });
      return null;
    }
    if (!orderLines().length && f.notes.value.trim().length < 10) return "Add a cake or a box to your order, or describe what you want in the notes.";
    return "";
  }

  function asText(order) {
    return [
      `Order request for ${data.name}`,
      `Name: ${order.name}`, `Email: ${order.email}`, `Phone: ${order.phone || "none"}`,
      `Date: ${order.date}`, `Handoff: ${order.handoff}${order.handoff === "delivery" ? ", " + order.address : ""}`,
      ...orderLines().map((l) => `- ${l.title}${l.detail ? ": " + l.detail : ""} (${money(l.cost)})`),
      `Estimate: ${$("#total").textContent}`,
      `Allergies: ${order.allergies || "none listed"}`, `Notes: ${order.notes || "none"}`,
    ].join("\n");
  }

  function fallback(order, reason, headline = "Your request has not been sent.") {
    const text = asText(order);
    say(`${reason} ${headline} Copy it below and email it to ${data.email}.`);
    const pre = document.createElement("pre"), row = document.createElement("div"), copy = document.createElement("button"), mail = document.createElement("a");
    pre.textContent = text;
    row.className = "row";
    copy.type = "button"; copy.className = "btn btn-small"; copy.textContent = "Copy request";
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(text); copy.textContent = "Copied"; }
      catch { const r = document.createRange(); r.selectNodeContents(pre); getSelection().removeAllRanges(); getSelection().addRange(r); copy.textContent = "Selected, now copy it"; }
    };
    mail.href = `mailto:${data.email}?subject=${encodeURIComponent("Order request from " + order.name)}&body=${encodeURIComponent(text)}`;
    mail.textContent = "Open in your email app";
    row.append(copy, mail);
    status.append(pre, row);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();
    status.hidden = true;
    const error = problem();
    if (error === null) return; // shown beside the field
    if (error) { say(error); return; }
    const order = Object.fromEntries(new FormData(form));
    order.cakes = cakes;
    order.boxes = Object.fromEntries(boxInputs.filter(qty).map((i) => [i.name.slice(4), qty(i)]));
    const button = $('[type="submit"]', form);
    button.disabled = true; button.textContent = "Sending";
    try {
      const res = await fetch("order.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(order), signal: AbortSignal.timeout(20000) });
      const reply = await res.json();
      if (res.ok && reply.ok) {
        say(`Request sent. Your reference is ${reply.ref}. We'll email your quote to ${order.email}.`);
        form.reset(); cakes.length = 0; boxInputs.forEach((i) => (i.value = 0));
        $("#address-field").hidden = true; form.elements.address.required = false;
        renderTicket(); resetAdd();
      } else if (res.status === 422 || res.status === 429) say(reply.error);
      else if (reply.ref) fallback(order, `Your request is saved as ${reply.ref}, but our email alert failed.`, "Please make sure we see it.");
      else fallback(order, "Our order system had a problem.");
    } catch {
      fallback(order, "We couldn't reach our order system.");
    } finally {
      button.disabled = false; button.textContent = "Send request";
    }
  });

  /* parallax: scroll depth everywhere, a little pointer depth in the hero */
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const hero = $(".hero"), interlude = $(".interlude");
  const layers = $$(".hero .layer"), drifts = $$(".drift");
  let px = 0, py = 0, queued = false;
  function paint() {
    queued = false;
    if (still.matches) { [...layers, ...drifts].forEach((n) => (n.style.transform = "")); return; }
    const wide = innerWidth > 900, y = scrollY;
    if (hero.getBoundingClientRect().bottom > 0) {
      layers.forEach((n) => {
        const depth = wide ? Number(n.dataset.depth || 0) : 0;
        // foreground pieces only travel a short way on small screens
        const speed = Number(n.dataset.speed || 0) * (wide ? 1 : .35);
        n.style.transform = `translate3d(${(px * depth).toFixed(1)}px,${(y * speed + py * depth * .5).toFixed(1)}px,0)`;
      });
    }
    const r = interlude.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) {
      const offset = r.top + r.height / 2 - innerHeight / 2;
      drifts.forEach((n) => (n.style.transform = `translate3d(0,${(offset * n.dataset.drift * (innerWidth > 1100 ? 1 : .2)).toFixed(1)}px,0) rotate(${(offset * n.dataset.drift * .08).toFixed(1)}deg)`));
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  still.addEventListener("change", queue);
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    px = .5 - e.clientX / innerWidth; py = .5 - e.clientY / innerHeight; queue();
  });

  drawPreview();
  renderTicket();
  paint();
})();
