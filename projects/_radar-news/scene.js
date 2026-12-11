/* Kanz Market Radar, NEWSPAPER look: printed cream paper, ink, purple = up, red = down. Shared by market-radar-daily-news (Cairo -> Tokyo)
 * and market-radar-europe-us-news. Used only while KANZ_LOOK=news (cloud/look.py); the dark look (../_radar) is untouched.
 *   opening   the day's news as a headline + the two countries that made it, as paper pieces with their numbers
 *   stops     one per country, on the hits of the music
 *   board     every market under the other, biggest rise first: the dashed line is the previous close, the land moves by its own %
 *   end       the Kanz sheet
 * Route and times in config.js (window.RADAR), numbers in data.js (window.DAY, written by ../_radar/run_edition.py, the same shape as the dark look).
 * Real things only: NASA relief, real landmark photos, real paper (SOURCE.md). */
const T = window.RADAR.t;
K.camSmooth = false; K.fps = 60; K.duration = T.dur;
const tl = K.tl, D = window.DAY, C = window.RADAR, MK = D.mk, BOX = window.PHOTO, CUT = window.CUT, M = window.MAP;
const stage = document.getElementById("stage"), world = document.getElementById("world"), overlay = document.getElementById("overlay");
const A = "../_radar-news/assets/", NS = "http://www.w3.org/2000/svg";
const HEX = { up: "#54188a", dn: "#c2321f", cl: "#8d8399" }, INK = "#17121c", NK = "#17121c";
const el = (cls, p, html, st) => { const e = K.el("div", cls, p, html); if (st) Object.assign(e.style, st); return e; };
const img = (src, cls, p, st) => { const e = K.el("img", cls, p); e.decoding = "sync"; e.src = src; if (st) Object.assign(e.style, st); return e; };
const sv = (tag, at, p) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (p) p.appendChild(e); return e; };
const svgIn = (p, w, h) => { const s = sv("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, p); s.style.cssText = "position:absolute;left:0;top:0;overflow:visible"; return s; };
const pre = (src) => { const i = document.createElement("img"); i.src = src; i.style.display = "none"; document.body.appendChild(i); return src; };   // render.py waits for document.images
const header = (p) => { el("a mast", p); el("a h hd-t", p, C.kick); el("a hd-d", p, `${D.weekday} ${D.date}`); img(`${A}logo-ink.webp`, "a hd-l", p); };
const paperBg = (e, file, h) => { e.style.background = `url("${pre(A + file)}") 0 0/1080px ${h}px no-repeat`; };

// ---------------------------------------------------------------- the day
const dirOf = (m) => (m.closed || !m.pct ? "cl" : m.pct < 0 ? "dn" : "up");   // closed or unchanged: grey
const fmtPct = (v, neg = v < 0) => (v ? `<b class="sg">${neg ? "−" : "+"}</b>` : "") + Math.abs(v).toFixed(2) + "٪";   // the sign is set heavier than the font draws it
const num = (s) => parseFloat(String(s).replace(/,/g, "")), fmtLvl = (v) => Math.round(v).toLocaleString("en-US");
const STOPS = C.stops, LAND = C.lands;   // LAND = the countries in route order; lead = the index that speaks for the country
STOPS.forEach((s) => { s.m = MK[s.k]; s.dir = dirOf(s.m); });
LAND.forEach((c) => { c.m = MK[c.lead]; c.dir = dirOf(c.m); c.st = STOPS.find((s) => s.k === c.lead); });
const live = STOPS.filter((s) => !s.m.closed), big = live.reduce((a, b) => (Math.abs(b.m.pct) > Math.abs(a.m.pct) ? b : a));
const nUp = live.filter((s) => s.dir === "up").length, nDn = live.filter((s) => s.dir === "dn").length, nFl = live.length - nUp - nDn;

// ---------------------------------------------------------------- everything that depends only on time runs in seek()
const ticks = [];
const every = (f) => ticks.push(f);
const clamp = (x) => Math.max(0, Math.min(1, x));
const P3 = gsap.parseEase("power3.out"), P2IO = gsap.parseEase("power2.inOut"), P3IO = gsap.parseEase("power3.inOut"), DROP = gsap.parseEase("power2.in");
const ramp = (t, a, d, e = (x) => x) => e(clamp((t - a) / d));
const seek0 = K.seek;
K.seek = function (t) { seek0(t); ticks.forEach((f) => f(t)); };
const countTo = (nodes, t0, dur, from, to, fmt) => {
  let last = null;
  every((t) => { const s = fmt(t >= t0 + dur ? to : from + (to - from) * ramp(t, t0, dur, P3), to < 0); if (last !== s) { last = s; nodes.forEach((n) => (n.innerHTML = s)); } });
};
const show = (e, a, b) => every((t) => { e.style.visibility = t >= a && (b == null || t < b) ? "visible" : "hidden"; });

// a number on its sticker. Lands with the beat, counts up, leaves on the cut
function sticker(p, v, o) {
  const m = v.m, e = el("num s-" + dirOf(m), p);
  e.style.setProperty("--fs", o.size + "px"); e.style.fontSize = o.size + "px";
  const u = K.el("span", "u", e), n = K.el("span", "o", e);
  if (m.closed) u.textContent = n.textContent = "مغلق";
  else countTo([u, n], o.at, o.dur || 0.5, o.from || 0, m.pct, fmtPct);
  gsap.set(e, { x: o.x, y: o.y, rotation: o.rot || 0 });
  if (o.at > 0.05) tl.fromTo(e, { scale: 1.16 }, { scale: 1, duration: 0.18, ease: "power3.in", immediateRender: false }, o.at - 0.1);
  else tl.fromTo(e, { scale: 1.07 }, { scale: 1, duration: 0.22, ease: "power3.in" }, 0);
  show(e, o.at > 0.05 ? o.at - 0.1 : 0, o.out);
  return e;
}
// a country as a cut-paper piece: hard shadow, white rim, its own satellite relief. Drawn in map units; scaleNow() = map -> screen px
let uid = 0;
function piece(parent, id, dir, t0, scaleNow, rest = 11, drop = 1) {
  const b = BOX[id], cx = b.x + b.w / 2, cy = b.y + b.h / 2, cid = "k" + uid++;
  const g = sv("g", {}, parent);
  sv("path", { d: CUT[id] }, sv("clipPath", { id: cid }, sv("defs", {}, g)));
  const rim = { "stroke-linejoin": "round" };
  const sh = sv("path", { d: CUT[id], fill: INK, stroke: INK, ...rim }, g), top = sv("g", {}, g), wh = sv("path", { d: CUT[id], fill: "#fff", stroke: "#fff", ...rim }, top);
  sv("image", { href: pre(`assets/photo/${id}-${dir}.webp`), x: b.x, y: b.y, width: b.w, height: b.h, preserveAspectRatio: "none", "clip-path": `url(#${cid})`, decoding: "sync" }, top);
  every((t) => {
    const on = t >= t0; g.setAttribute("visibility", on ? "visible" : "hidden"); if (!on) return;
    const k = drop * (1 - ramp(t, t0, 0.2, DROP)), s = scaleNow(), up = 1 + 0.16 * k, lift = (rest + 70 * k) / s; sh.setAttribute("stroke-width", 10 / s); wh.setAttribute("stroke-width", 10 / s);   // it falls onto the page: the shadow closes in
    top.setAttribute("transform", `translate(${cx - cx * up} ${cy - cy * up - (46 * k) / s}) scale(${up})`);
    sh.setAttribute("transform", `translate(${lift * 0.8} ${lift})`);
  });
  return g;
}

// ---------------------------------------------------------------- map and camera (focus point in map px, screen position, log zoom)
const base = svgIn(world, M.W, M.H);
sv("image", { href: pre("assets/photo/base.webp"), x: 0, y: 0, width: M.W, height: M.H, preserveAspectRatio: "none", decoding: "sync" }, base);
M.countries.forEach((c) => sv("path", { d: c.d, fill: "none", stroke: "#b3a78f", "stroke-width": 1.4, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round" }, base));
let S = 1;
(window.CLOSE || []).forEach((q) => {   // a sharper piece of the base map where the camera comes close
  const im = sv("image", { href: pre(`assets/photo/${q.f}.webp`), x: q.x, y: q.y, width: q.w, height: q.h, preserveAspectRatio: "none", decoding: "sync" });
  if (q.top) base.appendChild(im); else base.insertBefore(im, base.childNodes[1]);
  q.im = im;
});
const cam = { x: 0, y: 0, lz: 0, sx: 540, sy: 620 };
const viewOf = (c) => { const b = BOX[c.id], v = c.view; return { x: b.x + b.w / 2, y: b.y + b.h / 2, lz: Math.log(v.s), sx: v.x, sy: v.y }; };
tl.set(cam, viewOf(LAND[0]), 0);
// a leg between two very different zooms: the focus moves with the scale, so it reads as one straight dive (or climb), not a swoop
const DIVE = LAND.map((c, i) => (i && !c.dip && Math.abs(Math.log(c.view.s / LAND[i - 1].view.s)) > 1.2 ? { a: LAND[i - 1].leave, b: c.at + 0.02, A: viewOf(LAND[i - 1]), B: viewOf(c) } : null)).filter(Boolean);
every((t) => {
  S = Math.exp(cam.lz);
  const q = DIVE.find((d) => t > d.a && t < d.b);
  if (q) {
    const k = P2IO((t - q.a) / (q.b - q.a)), m = (u, v) => u + (v - u) * k, za = Math.exp(q.A.lz + 0.045), zb = Math.exp(q.B.lz);
    S = za * Math.pow(zb / za, k);
    const w = (1 / za - 1 / S) / (1 / za - 1 / zb);
    gsap.set(world, { x: m(q.A.sx, q.B.sx) - (q.A.x + (q.B.x - q.A.x) * w) * S, y: m(q.A.sy, q.B.sy) - (q.A.y + (q.B.y - q.A.y) * w) * S, scale: S, force3D: false });
    return;
  }
  gsap.set(world, { x: cam.sx - cam.x * S, y: cam.sy - cam.y * S, scale: S, force3D: false }); });
(window.CLOSE || []).forEach((q) => every(() => { const o = clamp((S - q.s0) / (q.s1 - q.s0)); q.im.setAttribute("opacity", o); q.im.setAttribute("visibility", o ? "visible" : "hidden"); }));
LAND.forEach((c, i) => {
  const v = viewOf(c);
  if (i) {
    const p = LAND[i - 1], d = c.at - p.leave + 0.02;
    if (c.dip) {   // the Atlantic: rise, cross, come down
      const { lz, ...pos } = v;
      tl.to(cam, { ...pos, duration: d, ease: "power2.inOut" }, p.leave);
      tl.to(cam, { lz: Math.log(c.dip), duration: d * 0.55, ease: "power2.out" }, p.leave);
      tl.to(cam, { lz, duration: d * 0.45, ease: "power2.inOut" }, p.leave + d * 0.55);
    } else tl.to(cam, { ...v, duration: d, ease: "power3.inOut" }, p.leave);
  }
  tl.to(cam, { lz: v.lz + 0.045, duration: c.leave - c.at - 0.04, ease: "sine.inOut" }, c.at + 0.03);
  piece(base, c.id, c.dir, c.at - 0.2, () => S, 12);
});
// the route, drawn city to city while the camera flies
const PT = LAND.map((c) => M.pins[c.pin]);
const rp = sv("path", { fill: "none", stroke: NK, "stroke-linecap": "round" }, base);
const dots = LAND.map((c, i) => { const g = sv("g", {}, base); return [sv("circle", { cx: PT[i][0], cy: PT[i][1], fill: NK }, g), sv("circle", { cx: PT[i][0], cy: PT[i][1], fill: "#fff" }, g)]; });
const leg = (a, b, k) => { const bow = (a[0] - b[0]) * 0.09; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * bow]; };
every((t) => {
  let d = `M${PT[0]}`;
  for (let i = 1; i < LAND.length; i++) {
    const a = LAND[i - 1].leave, k = ramp(t, a, LAND[i].at - a);
    for (let q = 1; q <= 40 && q / 40 <= k + 1e-6; q++) d += "L" + leg(PT[i - 1], PT[i], q / 40).map((v) => v.toFixed(1));
  }
  rp.setAttribute("d", d); rp.setAttribute("stroke-width", 9 / S); rp.setAttribute("stroke-dasharray", `${1 / S} ${20 / S}`);
  dots.forEach(([o, n], i) => { const r = ramp(t, LAND[i].at, 0.15, P3) / S; o.setAttribute("r", 15 * r); n.setAttribute("r", 8 * r); });
});

// ---------------------------------------------------------------- one stop per market
const mid = el("lay", overlay, "", { zIndex: 2 }), sheets = el("lay", overlay, "", { zIndex: 4 });
LAND.forEach((c, i) => {
  // the landmark stands up from behind the sheet and tells you where you are
  const L = c.lm, lm = img(`${A}lm-${c.id}.webp`, "a", mid, { height: L.h + "px", left: L.x + "px", top: 1130 - L.h + (L.sink || 0) + "px", transformOrigin: "50% 100%" });
  tl.fromTo(lm, { y: L.h + 40 }, { y: 0, duration: 0.34, ease: "back.out(1.25)", immediateRender: false }, c.at + 0.02);
  tl.to(lm, { y: L.h + 40, duration: 0.22, ease: "power2.in" }, c.leave - 0.06);
  show(lm, c.at + 0.02, c.leave + 0.2);
  if (c.num) sticker(mid, c.st, { ...c.num, at: c.at + 0.12, out: c.leave - 0.02 });
  if (c.stay) {
    const e = sticker(mid, c.st, { dur: 0.01, ...c.stay, from: c.m.pct });
    const ch = el("chip", mid, c.st.name, { left: c.stay.x + "px", top: c.stay.y + c.stay.size * 0.6 + "px", fontSize: "30px" }); gsap.set(ch, { xPercent: -50, rotation: -2 }); show(ch, c.stay.at - 0.1, c.stay.out);
  }
  // the sheet: name, level, what it is
  const s = el(STOPS.length > 6 ? "a sheet sm" : "a sheet", sheets, "", { zIndex: i });
  s.style.backgroundImage = `url("${pre(`${A}sheet-${i % 4}.webp`)}")`;
  el("a h nm", s, c.title); el("a sub", s, c.sub);
  const lv = el("a h lv", s), cd = el("a cd", s);
  if (c.num) {
    cd.innerHTML = c.st.code;
    if (c.m.closed) lv.textContent = "مغلق";
    else { const to = num(c.m.lvl); countTo([lv], c.at + 0.12, 0.6, to / (1 + c.m.pct / 100), to, fmtLvl); }   // from the previous close to this one
  } else { lv.textContent = c.tag[0]; cd.textContent = c.tag[1]; }
  if (i) { tl.fromTo(s, { y: 900 }, { y: 0, duration: 0.36, ease: "power3.out", immediateRender: false }, c.at - 0.34); show(s, c.at - 0.34); }
});
// route line: runs on while the camera flies
paperBg(el("a", sheets, "", { left: 0, top: 1354 - 56 + "px", width: "1080px", height: "820px", zIndex: 7 }), "foot.webp", 820);
const rt = el(LAND.length > 5 ? "a rt many" : "a rt", sheets, "", { zIndex: 8 });
const RX = LAND.map((_, i) => 940 - i * (800 / (LAND.length - 1))), END = LAND.length - 1;
const r0 = K.el("i", "", rt), r1 = K.el("i", "on", rt);
Object.assign(r0.style, { left: RX[END] + "px", width: RX[0] - RX[END] + "px" });
const nodes = LAND.map((c, i) => el("n", rt, `<b></b>${c.city}`, { left: RX[i] + "px" }));
every((t) => {
  let x = RX[0];
  LAND.forEach((c, i) => { if (i) x -= (RX[i - 1] - RX[i]) * ramp(t, LAND[i - 1].leave, c.at - LAND[i - 1].leave, P2IO); });
  r1.style.left = x + "px"; r1.style.width = RX[0] - x + "px";
  nodes.forEach((n, i) => {
    const c = LAND[i], on = t >= c.at - 0.02, now = on && (i === END || t < LAND[i + 1].at - 0.02), b = n.firstChild;
    b.style.background = on ? HEX[c.dir] : ""; b.style.borderColor = on ? NK : "";
    b.style.transform = `scale(${now ? 1 + 0.42 * ramp(t, c.at - 0.02, 0.18, P3) : 1})`; n.style.color = now ? NK : "";
  });
});
const srcTxt = `إغلاق ${D.date} · المصدر: Kanz Radar`;
el("a src", sheets, srcTxt, { right: "70px", top: "1482px", zIndex: 8 });
// a country with several indices: one slip each, all stay up until the camera leaves
STOPS.filter((s) => s.slip != null).forEach((s, i) => {
  const e = el("a slip", mid, "", { top: s.slip + "px" }), edge = [];
  for (let k = 0; k <= 72; k++) edge.push([99 - 0.6 * Math.sin(k * 0.11 + i * 2) - 0.3 * Math.sin(k * 0.37 + i) - 0.07 * Math.sin(k * 1.9 + i * 3), (k / 72) * 100]);   // the torn end
  el("bg", e).style.clipPath = `polygon(0 0,${edge.map((p) => p.map((v) => v.toFixed(2) + "%").join(" ")).join(",")},0 100%)`;
  el("a h nm", e, s.name); el("a wt", e, s.rank);
  const lv = el("a lv", e), pc = el("a h pc " + s.dir + (Math.abs(s.m.pct) >= 9.995 ? " long" : ""), e);
  if (s.m.closed) pc.textContent = "مغلق";
  else { const to = num(s.m.lvl); countTo([pc], s.at + 0.04, 0.55, 0, s.m.pct, fmtPct); countTo([lv], s.at + 0.04, 0.6, to / (1 + s.m.pct / 100), to, fmtLvl); }
  tl.fromTo(e, { x: -60, y: -40, scale: 1.16, rotation: [-5, 4, -4][i] }, { x: 0, y: 0, scale: 1, rotation: [-1.1, 0.8, -0.7][i], duration: 0.2, ease: "power3.in", immediateRender: false }, s.at - 0.16);
  const home = LAND.find((c) => c.idx.includes(s.k)), out = home === LAND[LAND.length - 1] ? null : home.leave;
  if (out) tl.to(e, { x: -900, duration: 0.2, ease: "power2.in" }, out - 0.16 + 0.04 * i);
  show(e, s.at - 0.16, out && out + 0.1);
  if (big === s && !out) {   // the day's biggest move gets its tag on the next beat
    const tg = el("a tag", e, "أكبر حركة النهارده", s.slip < 400 ? { top: "186px" } : null); if (s.slip < 400) e.style.zIndex = 3;   // on the first slip it hangs below: above is the header
    tl.fromTo(tg, { scale: 1.5, rotation: -8 }, { scale: 1, rotation: -2, duration: 0.18, ease: "power3.in", immediateRender: false }, 11.88);
    show(tg, 11.88);
    tl.to(pc, { scale: 1.07, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out", transformOrigin: "0% 60%" }, 12.04);
  }
});

// ---------------------------------------------------------------- opening: the news, then the page is pulled off the map
const op = el("lay", overlay, "", { zIndex: 10 });
paperBg(el("a", op, "", { left: 0, top: 0, width: "1080px", height: "2000px" }), "page.webp", 2000);
const open = LAND.filter((c) => !c.m.closed).sort((a, b) => Math.abs(b.m.pct) - Math.abs(a.m.pct));
// C.home (the Cairo edition): our own market always opens, then the other side of the day
const one = open.find((c) => c.lead === C.home) || open[0], rest = open.filter((c) => c !== one), flat = C.home && Math.abs(one.m.pct) < 0.1;
const two = flat || !(nUp && nDn) ? rest[0] : rest.find((c) => c.dir !== one.dir) || rest[0];
const verb = { up: "طلعت", dn: "نزلت", cl: "ثابتة" }, w = (t, d) => `<span class="${d}">${t}</span>`;
const all = live.length === STOPS.length && (nUp === live.length || nDn === live.length), sure = all && open[0].idx.includes(big.k);   // "the most" only when that country really has the day's biggest move
const HL = D.headline || (!two ? [one.dir === "cl" ? `${one.name} مكانها…` : `${one.name} ${w(verb[one.dir], one.dir)}…`, "والباقي مغلق"]   // the only country that traded
  : flat ? [`${one.name} مكانها…`, `و${two.name} ${w(verb[two.dir], two.dir)}`] : two.dir !== one.dir ? [`${one.name} ${w(verb[one.dir], one.dir)}…`, `و${two.name} ${w(verb[two.dir], two.dir)}`]
  : !sure ? [`${one.name} ${w(verb[one.dir], one.dir)}…`, `و${two.name} ${w("كمان", two.dir)}`]   // the two agree but not every market does (or one is closed): never say "all"
  : [`كله ${w(one.dir === "up" ? "طلع" : "نزل", one.dir)}…`, `و${open[0].name} ${w("الأكتر", one.dir)}`]);
const hl = el("a h", op, HL.join("<br>"), { right: "70px", top: "286px", fontSize: "146px", lineHeight: "1.18", textAlign: "right" });
document.fonts.ready.then(() => { const k = 940 / hl.offsetWidth; if (k < 1) hl.style.fontSize = Math.floor(146 * k) + "px"; });   // long names
[[one, C.open[0], 0], [two, C.open[1], 1.05]].filter(([c]) => c).forEach(([c, o, at]) => {
  const b = BOX[c.id], k = Math.min(o.w / b.w, o.h / b.h), nx = o.nx == null ? o.x : o.nx;
  const g = sv("g", { transform: `translate(${o.x - (b.x + b.w / 2) * k} ${o.y - (b.y + b.h / 2) * k}) scale(${k})` }, svgIn(op, 1080, 1920));
  piece(g, c.id, c.dir, at ? at - 0.2 : 0, () => k, 13, at ? 1 : 0.3);
  sticker(op, c.st, { size: o.size, x: nx, y: o.ny, at: at + 0.02, dur: 0.6, rot: o.rot, from: at ? 0 : c.m.pct });   // frame 0 is the cover: it already shows the true number
  const ch = el("chip", op, c.st.name, { left: nx + "px", top: o.ny + o.size * 0.56 + "px" });
  gsap.set(ch, { xPercent: -50, rotation: -(o.rot || 0) });
  if (at) show(ch, at + 0.08);
});
el("a src", op, srcTxt, { right: "70px", top: "1472px" });
tl.to(op, { y: -2060, duration: 0.4, ease: "power2.in" }, T.page); show(op, 0, T.page + 0.41);

// ---------------------------------------------------------------- all markets: one ground, one previous close
const fin = el("lay rows", overlay, "", { zIndex: 12 });
const T1 = T.board, MV = T.move, GAP = T.gap, DUR = 0.62, OFF = T.end + 0.4;
paperBg(el("a", fin, "", { left: 0, top: "-70px", width: "1080px", height: "2000px" }), "end.webp", 2000);
tl.fromTo(fin, { y: 2000 }, { y: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, T1 - 0.36);
every((t) => { fin.style.visibility = t >= T1 - 0.36 && t < OFF ? "visible" : "hidden"; });
const mp = Math.max(0, ...live.map((s) => s.m.pct)), mn = Math.max(0, ...live.map((s) => -s.m.pct));
// the ranking, one market under the other, biggest rise first; markets with no session at the end
const ORDER = [...live].sort((a, b) => b.m.pct - a.m.pct).concat(STOPS.filter((s) => s.m.closed));
rowsBoard();
// every market's land starts on the previous-close line, then its edge moves right (rose) or left (fell)
function rowsBoard() {
  const N = ORDER.length, Y0 = N > 6 ? 490 : 500, PITCH = N > 6 ? 106 : 138, SH = N > 6 ? 74 : 96, X0 = 262, X1 = 660, LEN = 760, px = (X1 - X0) / Math.max(1.5, mp + mn);
  const ZERO = X0 + mn * px + ((X1 - X0) - (mp + mn) * px) / 2, yOf = (i) => Y0 + i * PITCH, LY0 = Y0 - 34, LY1 = yOf(N - 1) + SH + 22;
  const fs = svgIn(fin, 1080, 1920), gBack = sv("g", {}, fs), gLine = sv("g", {}, fs), gLand = sv("g", {}, fs), over = sv("g", {}, fs), cid0 = "c" + uid++;
  const line = (p) => [["#fff", 10, "none"], [NK, 5, "16 13"]].forEach(([c, w, d]) => sv("path", { d: `M${ZERO} ${LY0}V${LY1}`, stroke: c, "stroke-width": w, "stroke-dasharray": d, fill: "none" }, p));
  line(gLine); line(over);   // between the strips, and again on the land itself
  const only = sv("clipPath", { id: cid0 }, sv("defs", {}, fs)); over.setAttribute("clip-path", `url(#${cid0})`);
  el("a", fin, "الإغلاق السابق", { left: ZERO - 150 + "px", width: "300px", top: LY1 + 7 + "px", textAlign: "center", fontSize: "29px", fontWeight: 500, color: NK, lineHeight: 1, whiteSpace: "nowrap" });
  const rows = ORDER.map((s, i) => {
    const y = yOf(i), land = LAND.find((c) => c.idx.includes(s.k)), b = BOX[land.id], cid = "c" + uid++, q = land.row, jag = [];
    sv("rect", { x: 0, y: y - 1, width: 1080, height: SH + 2 }, only);
    for (let k = 0; k <= 6; k++) jag.push(`${(k % 6 ? 1.8 * Math.sin(k * 2.7 + i * 1.9) : 0).toFixed(1)} ${(y + (SH * k) / 6).toFixed(1)}`);
    const shape = `M${jag.join("L")}H${-LEN}V${y}Z`, kk = LEN / (q.w * b.w);   // x = 0 is the moving edge
    const gone = sv("rect", { x: 0, y, width: 0, height: SH, fill: HEX.dn, opacity: 0.17 }, gBack), g = sv("g", {}, gLand), src = `assets/photo/${land.id}-${s.dir}.webp`;
    sv("path", { d: shape }, sv("clipPath", { id: cid }, sv("defs", {}, g)));
    sv("path", { d: shape, fill: INK, transform: "translate(8,9)" }, g);
    sv("path", { d: shape, fill: "#fff", stroke: "#fff", "stroke-width": 7, "stroke-linejoin": "round" }, g);
    sv("image", { href: pre(src), x: -LEN - q.x * b.w * kk, y: y + SH / 2 - q.y * b.h * kk, width: b.w * kk, height: b.h * kk, preserveAspectRatio: "none", "clip-path": `url(#${cid})`, decoding: "sync" }, g);
    const v = el("a h colv", fin, "", { top: y + SH / 2 - 28 + "px" }), vt = K.el("span", "", v);
    if (s.m.closed) vt.textContent = "مغلق"; else countTo([vt], MV + i * GAP, DUR, 0, s.m.pct, fmtPct);
    every((t) => { v.style.opacity = t >= MV + i * GAP + 0.06 || s.m.closed ? 1 : 0; });
    el("a h who", fin, `${s.name}<small>${s.colSub || s.rank}</small>`, { right: "70px", top: y + SH / 2 - 50 + "px" });
    return { g, v, gone, end: ZERO + (s.m.closed ? 0 : s.m.pct * px), at: (t) => ZERO + (s.m.closed ? 0 : s.m.pct * px) * ramp(t, MV + i * GAP, DUR, P3IO) };
  });
  every((t) => rows.forEach((r) => {
    const x = r.at(t), w = r.v.offsetWidth, crossed = r.end > ZERO - 4 && r.end - w - 34 < ZERO;   // a small rise: its number stays left of the dashed line, never through it
    r.g.setAttribute("transform", `translate(${x.toFixed(2)} 0)`);
    r.v.style.left = (crossed ? Math.min(x, ZERO) : x) - w - 18 + "px";
    r.gone.setAttribute("x", x); r.gone.setAttribute("width", Math.max(0, ZERO - x));
  }));
}
// how many rose, how many fell: the count moves with the ground
let gx = 70; if (nUp && nDn && nFl) fin.classList.add("three");
[["up", nUp], ["dn", nDn], ["cl", nFl]].filter((g) => g[1]).sort((a, b) => b[1] - a[1]).forEach(([d, n]) => {
  const box = el("a cnt", fin, "", { right: gx + "px", top: "272px" }), a = el("h n " + d, box, "0");
  el("h w", box, n === 1 ? { up: "طلع", dn: "نزل", cl: "ثابت" }[d] : verb[d]);
  const hits = ORDER.map((s, i) => (s.dir === d ? MV + i * GAP + DUR * 0.6 : 0)).filter(Boolean);
  every((t) => { const k = hits.filter((h) => t >= h).length; a.textContent = k; a.style.transform = `translateY(${k ? -14 * (1 - clamp((t - hits[k - 1]) / 0.16)) : 0}px)`; });
  gx += nUp && nDn && nFl ? 330 : 470;
});
// oil and gold
[["برنت", D.brent, `<span class="ltr">$${D.brent.price}</span> `, "brent", T.oil, 70], ["الذهب", D.gold, "", "gold", T.gold, 640]].forEach(([n, m, extra, ic, at, right]) => {
  const e = el("a cm", fin, `${n} ${extra}<span class="ltr ${m.pct < 0 ? "dn" : m.pct ? "up" : "cl"}">${fmtPct(m.pct)}</span>`, { right: right + 84 + "px", top: "1404px" });
  const o = img(`${A}${ic}.webp`, "a", fin, { right: right + "px", top: "1382px", height: "80px", width: "70px", objectFit: "contain" });
  tl.fromTo([e, o], { y: -22, scale: 1.12 }, { y: 0, scale: 1, duration: 0.18, ease: "power3.in", immediateRender: false }, at - 0.12);
  every((t) => { e.style.opacity = o.style.opacity = t >= at - 0.12 ? 1 : 0; });
});
el("a src", fin, srcTxt, { right: "70px", top: "1478px" });

// ---------------------------------------------------------------- end sheet
const ec = el("lay", overlay, "", { zIndex: 20 });
paperBg(el("a", ec, "", { left: 0, top: "-70px", width: "1080px", height: "2000px" }), "end.webp", 2000);
tl.fromTo(ec, { y: 2000 }, { y: 0, duration: 0.36, ease: "power3.out", immediateRender: false }, T.end - 0.3); show(ec, T.end - 0.3);
const lg = img(`${A}logo-ink.webp`, "a", ec, { left: "310px", top: "640px", width: "460px" });
const ct = el("a h", ec, "تابع الأسواق كل يوم<br>مع مجتمع كنز", { left: 0, width: "1080px", textAlign: "center", top: "850px", fontSize: "92px", lineHeight: 1.28 });
const lk = el("a", ec, "kanzms.circle.so", { left: "540px", top: "1140px", background: HEX.up, color: "#fff", fontSize: "44px", fontWeight: 500, lineHeight: 1, padding: "20px 34px 24px", direction: "ltr", whiteSpace: "nowrap", boxShadow: "8px 9px 0 " + INK });
gsap.set(lk, { xPercent: -50 });
[[lg, T.end - 0.1], [ct, T.end], [lk, T.end + 0.4]].forEach(([e, t]) => {
  tl.fromTo(e, { scale: 1.14, y: -16 }, { scale: 1, y: 0, duration: 0.2, ease: "power3.in", immediateRender: false }, t - 0.14);
  every((q) => { e.style.opacity = q >= t - 0.14 ? 1 : 0; });
});

// ---------------------------------------------------------------- header on every page but the end sheet, the test tag on everything
const hd = el("lay", overlay, "", { zIndex: 9 });
paperBg(el("a", hd, "", { left: 0, top: 292 - 1944 + "px", width: "1080px", height: "2000px" }), "page.webp", 2000);
[hd, op, fin].forEach(header);
if (D.test) el("a test", overlay, "بيانات تجريبية", { zIndex: 30 });
