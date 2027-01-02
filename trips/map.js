// The map (D20, D22; no tile fade: half-faded tiles read as a stray rectangle): pins = the day's located steps, numbered as their cards, + 🏠 (the home area, not the address); a day's
// route starts where the day before ended (or home), so the whole trip is one continuous line; OSM tiles, keyless, credited.
// It draws the day in view or the whole trip (show), a catalog's section (spots) or an item (focus); L is ../vendor/leaflet.
import { $, all, body, css, days, el, pages, plural, secs } from "./dom.js";
import { head, sift } from "./catalog.js";
import { openItem } from "./item.js";
import { spy } from "./scroll.js";

const [box, label, segDay, segAll] = ["map", "maplabel", "segday", "segall"].map($); // segDay, segAll: the trip view only
const map = L.map(box, { zoomSnap: 0.25, fadeAnimation: false }).setView([0, 0], 2), layer = L.layerGroup().addTo(map);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, referrerPolicy: "origin", attribution: "© OpenStreetMap" }).addTo(map);
const ll = (e) => JSON.parse(e.dataset.ll), pts = (sec) => all("[data-ll^='[']:not(.standby)", sec).map(ll),
  home = body.home ? [JSON.parse(body.home)] : [], leg = (c) => [...(c ? leg(c - 1).slice(-1) : home), ...pts(days[c])], colour = (s) => css.getPropertyValue("--" + (s.dataset.band || "home")).trim(), dayName = (s) => `${s.dataset.e} ${s.dataset.label}`;
const pin = (q, text, cls, bg, [dx, dy] = [0, 0]) => L.marker(q, { icon: L.divIcon({ className: "", html: el("div", "pin " + cls, text, { style: bg ? "background:" + bg : "" }), iconSize: null, iconAnchor: [11 - dx, 11 - dy] }) }).addTo(layer);
const ASIDE = Array.from({ length: 81 }, (_, i) => [((i % 9) - 4) * 24, (((i / 9) | 0) - 4) * 24]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); // where a pin may step to, nearest first
const stops = (sec) => all(".step[data-ll^='[']:not([data-n='🏠'])", sec); // a day's own located stops, home left out
const DOTS = { dashArray: "1 11", lineCap: "round" }; // dotted: a drive between stops, not its road (no route geometry offline; a straight solid line read as a road over the sea)
function drive(q, color, weight = 5) { // a white ring under the dots: each day's colour reads on any tile; returns the coloured line
  L.polyline(q, { color: "#fff", weight: weight + 4, opacity: 0.85, ...DOTS }).addTo(layer);
  return L.polyline(q, { color, weight, ...DOTS }).addTo(layer);
}
const frame = (q, pad, maxZoom, below = 0) => map.fitBounds(L.latLngBounds(q).pad(pad), { maxZoom, animate: false, paddingTopLeft: [16, 56], paddingBottomRight: [16, 16 + below] });
const wipe = () => (layer.clearLayers(), pinOf.clear()), TIP = { direction: "top", className: "lt" };
let cur = null, mode = "day", held = 0; // cur: what is drawn; held: a pin was just tapped; its own scroll does not redraw the map under it
export let inView = -1, lit = null; // the day in view (its index, -1 none); the highlighted card or day
export const redraw = (size) => ((cur = null), size && map.invalidateSize()); // draw again on the next show; size: the map's box changed
const pinOf = new Map();
const tip = (head, line) => { const d = el("div", "tip"); d.append(el("b", "", head)), line && d.append(el("span", "", line)); return d; };
export function light(x) { // one highlight, shared by a card (or a day) and its pin: a pin tapped or hovered, a card hovered or focused
  lit && (lit.classList.remove("lit"), pinOf.get(lit)?.classList.remove("lit"));
  (lit = x) && (x.classList.add("lit"), pinOf.get(x)?.classList.add("lit"));
  spy.sec?.matches(".area") && spots(spy.sec); // a food row: the card's meal narrows its context (D61)
}
const near0 = (e) => { const s = e.target.closest?.(".step, section.day, .area .card"), t = s && (pinOf.has(s) ? s : s.closest("section.day")); t && t !== lit && pinOf.has(t) && light(t); }; // whole trip: a step lights its day's pin
document.addEventListener("mouseover", near0), document.addEventListener("focusin", near0);
export function follow(sec) { // the map on the section in view (spy): its day, or the whole trip when he switched to it; a food row, its places
  if (sec.matches(".area")) return spots(sec);
  inView = days.indexOf(sec), segDay && (segDay.disabled = inView < 0); // no day in view: nothing to follow
  Date.now() - held > 500 && show(mode === "day" ? inView : -1);
}
function show(c) { // c: a day's index, or -1 for the whole trip; the label and the pressed button say what is drawn
  if (!days.length) return spots(spy.sec || secs[0]);
  const sec = days[c];
  segDay.ariaPressed = String(!!sec), (segAll.ariaPressed = String(!sec));
  const own = sec ? stops(sec) : [];
  label.textContent = sec ? `${sec.dataset.label} · ${plural(own.length, "stop")}` : `Whole trip · ${days.length} days`;
  const r = box.getBoundingClientRect(), below = r.top < innerHeight ? Math.min(Math.max(0, r.bottom - innerHeight), r.height * 0.6) : 0; // desktop, under the cover: frame the trip in the part on screen
  if (c === cur && Math.abs(below - show.below) < 120) return;
  cur = c, (show.below = below), wipe();
  const p = sec ? (own.length ? own.map(ll) : leg(c)) : [...home, ...days.flatMap(pts)]; // a day: framed on its own stops (home may sit off the edge), so places 100 m apart stay apart
  for (const k of sec ? [c] : days.keys()) { // whole trip: each line is a day in its band colour; tap a line (or its pin) for that day
    const q = leg(k);
    if (q.length < 2) continue;
    drive(q, colour(days[k])).on("click", () => days[k].scrollIntoView()).bindTooltip(tip(dayName(days[k]), "🚗 dotted: the drive, not its road"), TIP);
  }
  sec && home.forEach((q) => pin(q, "🏠", "home")); // the whole trip's chip says it
  p.length && frame(p, sec ? 0.2 : 0.06, sec ? 17 : 14, below); // only the trip's own pins: never half a continent
  const on = []; // whole trip: pins that would overlap share one ("2·3"); a day (owner Dec 17): one pin only for the very same spot
  const put = (q, text, cls, bg, to, head, line) => { const x = map.latLngToContainerPoint(q), o = sec ? on.find((a) => `${a.q}` === `${q}`) : on.find((a) => a.x.distanceTo(x) < 20); // to: the card (or day) the pin stands for
    if (o) return (o.el.textContent += "·" + text), (o.el.style.cssText += ";width:max-content;padding:0 4px"), o.tip.append(...tip(head, line).childNodes), pinOf.set(to, o.el);
    const by = (sec && ASIDE.find((d) => on.every((a) => a.x.distanceTo(x.add(d)) >= 22))) || [0, 0]; // a day: a near pin steps aside to the nearest clear spot, so each stays its own
    const m = pin(q, text, cls, bg, by), d = m.getElement().firstChild, t = tip(head, line);
    on.push({ x: x.add(by), q, el: d, tip: t }), pinOf.set(to, d), to === lit && d.classList.add("lit");
    m.bindTooltip(t, TIP).on("mouseover", () => (light(to), layer.eachLayer((x) => x === m || x.closeTooltip()))).on("mouseout", () => Date.now() - held < 500 && m.openTooltip()) // just tapped: the page or the pan moved the pin away, not the reader
      .on("click", () => ((held = Date.now()), (spy.to = to), light(to), to.scrollIntoView({ block: to.matches(".step") ? "center" : "start" }), m.openTooltip(), clear(m))); };
  const one = (s) => ($("item-" + s.dataset.item)?.querySelector(".why, .det>p") || s.querySelector(".badges") || s).textContent.trim().replace(/(.{90}).+/, "$1…"); // the step's why, in a line
  if (sec) own.forEach((s) => put(ll(s), s.dataset.n, "", colour(sec), s, `${s.dataset.n} · ${s.querySelector(".ti b").textContent.trim()}`, one(s)));
  else if (home.length) { // whole trip: a date pin per day away, at its farthest stop; days that never leave the home area share one 🏠 chip ("22–25, 27")
    const h = map.latLngToContainerPoint(home[0]), dn = (k) => days[k].dataset.n, far = (r) => L.latLng(r).distanceTo(home[0]);
    const atHome = days.map((s, k) => [k, pts(s)]).filter(([, q]) => q.length && q.every((r) => map.latLngToContainerPoint(r).distanceTo(h) < 18)).map(([k]) => k);
    days.forEach((s, k) => { const q = pts(s).sort((a, b) => far(b) - far(a))[0]; q && !atHome.includes(k) && put(q, dn(k), "dk", colour(s), s, dayName(s), s.querySelector(".dayhead .t").textContent); });
    const runs = atHome.reduce((a, k) => (a.at(-1)?.at(-1) === k - 1 ? a.at(-1).push(k) : a.push([k]), a), []);
    if (!atHome.length) return pin(home[0], "🏠", "home");
    const e = pin(home[0], "🏠 " + runs.map((g) => (g.length > 2 ? `${dn(g[0])}–${dn(g.at(-1))}` : g.map(dn).join(", "))).join(", "), "home hd").bindTooltip("At home these days", TIP).setZIndexOffset(-1000).getElement(), w = e.offsetWidth;
    e.firstChild.ariaLabel = "At home: " + atHome.map(dn).join(" ");
    on.some(({ x }) => Math.abs(x.y - h.y) < 24 && x.x > h.x && x.x < h.x + w) && (e.style.marginLeft = Math.max(11 - w, 4 - h.x) + "px"); // a date pin where it would lie: left of home instead; pins on both sides: under them
  }
}
function spots(sec) { // a catalog (D38): the places of the section in view (under a filter or a search, every place it shows), numbered as they come; a pin opens its item page
  const box = sift.on ? sec.parentElement : sec, meal = lit?.closest(".area") === sec && (lit.querySelector("a.ref")?.hash.slice(3) || lit.dataset.item); // a food row's card in focus: its meal
  if (box === cur && meal === spots.meal) return;
  spots.meal = meal;
  const at = (c) => pages.get(c.dataset.item) || (c.dataset.ll && c); // its item page's pin, or a planned place's own (D42: its page is the trip view's)
  const cs = all(".card.door:not([hidden])", (cur = box)).filter((c) => at(c)?.dataset.ll), q = cs.map((c) => ll(at(c)));
  wipe(), (label.textContent = `${sift.on || head(sec)[0].split(" · ")[0]} · ${cs.length} on the map`);
  cs.forEach((c, k) => { const m = pin(q[k], String(k + 1), "", "var(--acc)"); pinOf.set(c, m.getElement().firstChild), c === lit && m.getElement().firstChild.classList.add("lit"), m.bindTooltip(tip(c.querySelector("h3").textContent), TIP).on("click", () => (c.dataset.item ? openItem("#item/" + c.dataset.item) : c.querySelector("a.go").click())); });
  const cx = JSON.parse(sec.dataset.ctx || "[]").filter((m) => !meal || m[0] === meal), on = {}; // a food row (D61): the plan's stops before and after its meals, one chip a stop
  for (const [, when, ...ends] of cx) ends.forEach((e, k) => e && (on[e[1]] ||= { name: e[0].replace(/(.{26}).+/, "$1…"), p: e[1], w: new Set() }).w.add(meal ? ["before", "after"][k] : when));
  const far = (p) => q.length && map.getBoundsZoom(L.latLngBounds([...q, p]).pad(0.1)) < 10, near = [...q, ...Object.values(on).filter((o) => !far(o.p)).map((o) => o.p)]; // far: framed with it, the places would crowd
  near.length && !(meal && near.every((p) => map.getBounds().contains(p))) && frame(near, 0.1, 13); // a card in focus reframes only for what is off the map
  const me = meal && at(lit)?.dataset.ll && ll(at(lit)), [, , a, z] = (meal && cx[0]) || []; // the card in focus: the way through it, stop before to stop after
  me && drive([a?.[1], me, z?.[1]].filter(Boolean), css.getPropertyValue("--mute").trim(), 3);
  const s = map.getSize(), rs = me ? [pinOf.get(lit).getBoundingClientRect()] : [], top = map.getContainer().getBoundingClientRect().top; // rs: the chips placed (a card in focus: its pin too), so a chip on another (or off the map) steps below or above it
  for (const o of meal || s.y > 300 ? Object.values(on) : []) { // at rest on a phone's small map: none, they would cover each other. A stop off the map (a far one is not framed): its chip at the edge, pointing to it
    const w = !meal && o.w.size > 2 ? `${o.w.size} meals` : [...o.w].join(meal ? " and " : " · "), t = map.latLngToContainerPoint(o.p), x = Math.min(Math.max(t.x, 12), s.x - 12), y = Math.min(Math.max(t.y, 88), s.y - 24);
    const m = pin(map.containerPointToLatLng([x, y]), (t.x === x && t.y === y ? "" : "↖↑↗←·→↙↓↘"[3 * Math.sign(t.y - y) + Math.sign(t.x - x) + 4] + " ") + (meal ? `${w}: ${o.name}` : `${o.name} · ${w}`), "home hd").setZIndexOffset(meal ? 1000 : -1000), e = m.getElement();
    e.style.marginLeft = -11 - Math.max(0, Math.min(x + e.offsetWidth - s.x + 12, x - 12)) + "px"; // a chip that would run off the right edge moves left, as far as the left edge
    const r = e.getBoundingClientRect();
    let dy = 0;
    for (let k = 1; k < 9 && (r.top + dy < top + 40 || r.bottom + dy > top + s.y - 8 || rs.some((o) => o.left < r.right && r.left < o.right && Math.abs(o.top - r.top - dy) < 22)); k++) dy = k > 7 ? 0 : (k % 2 ? 24 : -24) * Math.ceil(k / 2); // below, above, further; no room: where it is
    (e.style.marginTop = dy - 11 + "px"), rs.push(e.getBoundingClientRect());
  }
}
const clear = (m) => { // a pin's label in full view: pan the map, not the page, until it clears the map's edges and its label row
  const t = m.getTooltip()?.getElement(), r = box.getBoundingClientRect(), b = t?.getBoundingClientRect(), hi = Math.max(r.top, document.querySelector(".mhead").getBoundingClientRect().bottom) + 6;
  if (!b) return;
  const dx = b.left < r.left + 8 ? b.left - r.left - 8 : Math.max(0, b.right - r.right + 8), dy = b.top < hi ? b.top - hi : Math.max(0, b.bottom - r.bottom + 8);
  (dx || dy) && map.panBy([dx, dy], { animate: false });
};
for (const b of [segDay, segAll].filter(Boolean)) b.onclick = () => ((mode = b.id === "segday" ? "day" : "all"), (cur = null), (held = 0), spy()); // his switch beats a pin's hold; show() presses it
export function focus(a) { // the map on an item: its pin and the drive to it from the stop before (dotted), framed; the label names it
  const q = a.dataset.ll && ll(a), f = a.dataset.from && JSON.parse(a.dataset.from), c = colour(a);
  (cur = null), show(-1);
  const lb = a.dataset.label || a.ariaLabel; // a catalog place: its name
  if (!q) return (label.textContent = `${lb} · not on the map`);
  (cur = "item"), wipe(), (label.textContent = lb);
  f && (pin(f, `${f}` === `${home[0]}` ? "🏠" : "•", "home"), drive([f, q], c)); // where the drive starts
  pin(q, a.dataset.pin || "★", "lit", c);
  frame(f ? [f, q] : [q], 0.3, 15);
}
