/* Flat, screenprint-style illustrations drawn as SVG. Palette matches styles.css. */
const Art = (() => {
  const C = { ink: "#33201C", blue: "#21409A", berry: "#A9264A", pink: "#F2BFC0", butter: "#F6D56B", sugar: "#FFFBF4", leaf: "#4F7A4A", crust: "#D99A4E" };
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const el = (cx, cy, rx, ry, fill, extra = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const path = (d, fill = "none", extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;

  const cherry = (x, y, r) =>
    path(`M${x} ${y - r * .7}q${r * .2} ${-r * 1.5} ${r * 1.5} ${-r * 1.7}`, "none", `stroke="${C.leaf}" stroke-width="${Math.max(2.5, r / 6)}"`) +
    el(x, y, r, r * .95, C.berry) +
    path(`M${x - r * .55} ${y - r * .15}q0 ${-r * .4} ${r * .4} ${-r * .5}`, "none", `stroke="${C.sugar}"`);

  // piped dollops along the front half of an ellipse (or the back half)
  const piping = (cx, cy, rx, ry, color, r, back = false) => {
    const n = Math.max(6, Math.round(rx * Math.PI / (r * 1.7)));
    let out = "";
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * i / n * (back ? -1 : 1);
      const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
      out += el(x, y, r, r * .82, color) + path(`M${x - r * .45} ${y}q${r * .45} ${-r * .7} ${r * .9} ${-r * .1}`, "none", `stroke-width="2"`);
    }
    return out;
  };

  function tier(cx, base, rx, h, o) {
    const ry = rx * .2, top = base - h;
    let s = path(`M${cx - rx} ${top}V${base}a${rx} ${ry} 0 0 0 ${rx * 2} 0V${top}z`, o.frosting);
    // side shading as a flat second tone
    s += path(`M${cx + rx * .62} ${top + ry * .8}V${base + ry * .78}Q${cx + rx * .9} ${base + ry * .5} ${cx + rx} ${base}V${top}z`, C.ink, `opacity=".12" stroke="none"`);
    if (o.cut) {
      const w = rx * .78, x = cx - w / 2, y0 = top + ry + 4, y1 = base + ry - 8, unit = (y1 - y0) / 8;
      let y = y0;
      s += `<g>`;
      [[2, o.sponge], [1, o.filling], [2, o.sponge], [1, o.filling], [2, o.sponge]].forEach(([u, fill]) => {
        s += `<rect x="${x}" y="${y}" width="${w}" height="${u * unit}" fill="${fill}" stroke="none"/>`;
        if (u === 2) for (let k = 1; k < 6; k++) s += el(x + w * k / 6 + (k % 2 ? 5 : -3), y + unit * (k % 2 ? .7 : 1.35), 2.4, 1.8, C.ink, `opacity=".25" stroke="none"`);
        y += u * unit;
      });
      s += `<rect x="${x}" y="${y0}" width="${w}" height="${y1 - y0}" fill="none" stroke-width="4"/></g>`;
    }
    s += el(cx, top, rx, ry, o.frosting);
    if (o.drip) {
      let d = `M${cx - rx} ${top}`;
      const n = 11;
      for (let i = 0; i < n; i++) {
        const x0 = cx - rx + 2 * rx * i / n, x1 = cx - rx + 2 * rx * (i + 1) / n, m = (x0 + x1) / 2;
        const sag = ry * Math.sin(Math.PI * (i + .5) / n), len = [34, 16, 44, 22][i % 4] * Math.min(1, h / 110);
        d += `Q${x0 + 3} ${top + sag + 8} ${m - 7} ${top + sag + len}q7 10 14 0Q${x1 - 3} ${top + sag + 8} ${x1} ${top + ry * Math.sin(Math.PI * (i + 1) / n)}`;
      }
      s += path(d + `A${rx} ${ry} 0 0 0 ${cx - rx} ${top}z`, "#4A261B") + el(cx, top, rx - 7, ry - 4, "#5A3024", `stroke="none"`);
    }
    s += piping(cx, base, rx, ry, o.frosting, 11) ;
    return s;
  }

  function toppings(cx, top, rx, finishes) {
    const ry = rx * .2;
    let s = "";
    if (finishes.includes("sprinkles")) {
      const cols = [C.blue, C.berry, C.butter, C.sugar, C.leaf];
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4, d = Math.sqrt((i + .5) / 46) * .88;
        const x = cx + Math.cos(a) * rx * d, y = top + Math.sin(a) * ry * d;
        s += path(`M${x} ${y}l${Math.cos(i * 1.7) * 9} ${Math.sin(i * 1.7) * 5}`, "none", `stroke="${cols[i % 5]}" stroke-width="4.5"`);
      }
    }
    if (finishes.includes("flowers")) {
      [[-.55, -.1, 17], [-.3, .35, 13], [.62, .15, 15]].forEach(([fx, fy, r]) => {
        const x = cx + fx * rx, y = top + fy * ry - 6;
        s += path(`M${x + r} ${y + 4}q${r} ${-r} ${r * 1.7} 0q${-r} ${r * .8} ${-r * 1.7} 0z`, C.leaf);
        for (let k = 0; k < 5; k++) { const a = k * 1.2566; s += el(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .5, r * .62, r * .48, C.sugar); }
        s += el(x, y, r * .45, r * .36, C.butter);
      });
    }
    if (finishes.includes("cherries")) {
      [-.62, -.22, .18, .56].forEach((f, i) => { s += cherry(cx + f * rx, top - 8 + (i % 2 ? 7 : -3), Math.max(12, rx * .095)); });
    }
    return s;
  }

  /* sizes in inches, bottom tier first */
  function cake({ tiers, sponge, filling, frosting, finishes = [], cut = false, center = true }) {
    const baseY = 440;
    const heights = tiers.length === 3 ? [118, 104, 94] : tiers.length === 2 ? [140, 120] : [172];
    const radius = { 6: 118, 8: 156, 10: 194 };
    let y = baseY, s = "";
    // stand
    s += path(`M262 ${baseY + 34}Q286 ${baseY + 82} 236 ${baseY + 112}H364Q314 ${baseY + 82} 338 ${baseY + 34}z`, C.blue);
    s += el(300, baseY + 114, 92, 16, C.blue);
    s += path(`M62 ${baseY}v12a238 46 0 0 0 476 0v-12z`, C.blue);
    s += el(300, baseY, 238, 46, C.sugar);
    s += el(300, baseY, 214, 39, "none", `stroke="${C.blue}" stroke-width="2"`);
    tiers.forEach((size, i) => {
      const rx = radius[size], h = heights[i];
      s += tier(300, y, rx, h, { sponge, filling, frosting, cut, drip: finishes.includes("drip") });
      y -= h;
      if (i === tiers.length - 1) s += piping(300, y, rx - 12, rx * .2 - 6, frosting, 9, true) + toppings(300, y, rx - 16, finishes) + piping(300, y, rx - 12, rx * .2 - 6, frosting, 9);
    });
    // lift smaller cakes so they sit in the middle of the frame
    const used = baseY - y;
    const shift = center ? -Math.max(0, (380 - used) / 2) : 0;
    return svg(600, 600, `<g transform="translate(0 ${shift})">${s}</g>`);
  }

  const cookie = () => {
    let chips = [[62, 58, 13], [118, 48, 10], [141, 100, 14], [88, 110, 11], [54, 128, 9], [114, 148, 12], [96, 76, 7]]
      .map(([x, y, r]) => path(`M${x - r} ${y}l${r * .7} ${-r * .8}l${r * 1.1} ${r * .3}l${r * .1} ${r}l${-r * 1.3} ${r * .4}z`, "#4A261B")).join("");
    return svg(200, 200, path("M100 14C132 10 150 34 170 46C194 66 190 92 188 112C186 146 162 156 140 176C114 194 90 186 66 180C36 170 30 148 16 122C6 94 20 76 30 52C48 26 72 20 100 14z", C.crust) + chips);
  };
  const cupcake = () => svg(200, 220,
    path("M42 118L60 206H140L158 118z", C.pink) + [66, 88, 112, 134].map((x) => path(`M${x} 126L${100 + (x - 100) * .72} 202`)).join("") +
    path("M30 122C18 98 44 86 52 92C46 66 76 58 86 64C82 40 108 34 112 18C130 36 126 52 118 62C142 52 160 74 148 90C170 88 182 110 170 122Q100 144 30 122z", C.sugar) +
    cherry(66, 74, 16));
  const cherryOne = () => svg(100, 100, cherry(44, 62, 30));

  const shelf = () => {
    const jar = (x, w, h, fill) => `<rect x="${x}" y="${190 - h}" width="${w}" height="${h}" rx="14" fill="${C.sugar}"/>` +
      `<rect x="${x + 7}" y="${190 - h * .62}" width="${w - 14}" height="${h * .62 - 7}" rx="8" fill="${fill}"/>` +
      `<rect x="${x + 8}" y="${174 - h}" width="${w - 16}" height="17" rx="4" fill="${C.blue}"/>`;
    return svg(400, 250,
      jar(28, 78, 118, C.butter) + jar(122, 64, 88, C.berry) +
      path("M208 190V150H300V190z", C.blue) + path("M218 150C206 122 230 112 240 122C238 96 276 98 274 120C292 112 310 132 290 150z", C.sugar) +
      path("M322 190L316 120H370L364 190z", C.sugar) + path("M328 120L312 34M344 120V22M358 120L376 44", "none", `stroke-width="6"`) +
      el(312, 36, 9, 17, C.butter) + el(344, 24, 10, 18, C.blue) + el(376, 46, 9, 16, C.berry) +
      `<rect x="6" y="190" width="388" height="16" rx="3" fill="${C.sugar}"/>` +
      path("M44 206v34l34-34M356 206v34l-34-34", C.blue));
  };
  const parcel = () => svg(320, 230,
    path("M30 92H290V214H30z", C.pink) + path("M16 62H304V98H16z", C.pink) +
    path("M146 62H174V214H146z", C.sugar) + path("M30 144H290M30 154H290", "none", `stroke="${C.berry}" stroke-width="4" stroke-dasharray="12 7"`) +
    path("M160 62C120 4 76 34 104 52C118 62 144 62 160 62C176 62 202 62 216 52C244 34 200 4 160 62zM160 62L132 98M160 62L192 96", "none", `stroke="${C.berry}" stroke-width="7"`));
  const plate = () => {
    const c = (x, y, r) => el(x, y, r, r * .55, C.crust) + [[-.4, -.1], [.2, -.2], [.4, .15], [-.1, .2]].map(([a, b]) => el(x + a * r, y + b * r, r * .11, r * .08, "#4A261B")).join("");
    return svg(320, 190, el(160, 140, 150, 42, C.sugar) + el(160, 140, 122, 31, "none", `stroke="${C.blue}" stroke-width="6"`) +
      c(104, 132, 62) + c(212, 134, 62) + c(158, 112, 64) + cherry(262, 158, 17) + cherry(232, 170, 15));
  };
  const pie = () => svg(200, 200,
    path("M16 108Q22 170 100 172Q178 170 184 108z", C.blue) + el(100, 108, 88, 38, C.crust) + el(100, 106, 68, 27, C.berry) +
    path("M50 90L130 130M76 82L156 116M70 130L150 90M46 114L120 82", "none", `stroke="${C.crust}" stroke-width="11"`) + el(100, 106, 68, 27, "none"));
  const bars = () => {
    const b = (x, y, top, side) => path(`M${x} ${y}l44-22 44 22-44 22z`, top) + path(`M${x} ${y}v30l44 22v-30z`, side) + path(`M${x + 88} ${y}v30l-44 22v-30z`, side);
    return svg(200, 200, b(14, 114, "#7A4A37", "#4A261B") + b(98, 114, "#E8B65C", "#C08A3A") + b(56, 66, "#7A4A37", "#4A261B"));
  };
  const table = () => svg(200, 200,
    path("M100 34V172M56 176H144", "none", `stroke="${C.blue}" stroke-width="10"`) + el(100, 124, 90, 14, C.sugar) + el(100, 66, 60, 11, C.sugar) +
    [36, 70, 130, 164].map((x, i) => path(`M${x - 14} 100h28l-5 20h-18z`, C.pink) + el(x, 98, 16, 11, i % 2 ? C.butter : C.sugar)).join("") +
    cherry(76, 48, 12) + cherry(104, 46, 13) + cherry(130, 50, 11));

  return { cake, cookie, cupcake, cherry: cherryOne, cookies: cookie, cupcakes: cupcake, shelf, parcel, plate, pie, bars, table };
})();
