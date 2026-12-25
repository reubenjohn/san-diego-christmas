// Google Maps hand-off (D34 action bar; no API key): Directions + Open in Maps on each item page, ↗ on each drive or walk
// line, each day's route; built here from the page's data: an item's name (its place, or an idea's name), data-a its street, data-ll.
// Home (H2) is never in the page: a leg from home leaves origin out (Maps starts where the phone is); a leg to home goes
// to the address set on this device (localStorage "trip-home", built at tap time, never in the outbox), else "Home".
import { $, all, body, days, el, pages } from "./dom.js";

const HOME = body.home, G = "https://www.google.com/maps/", enc = encodeURIComponent, myHome = () => localStorage["trip-home"] || "Home";
const nm = (i) => (i.dataset.g !== "plan" ? i.ariaLabel : i.dataset.p) || "";
const q = (i) => (i.dataset.a ? [nm(i).replace(/ \(.*?\)/g, ""), i.dataset.a].filter(Boolean).join(", ") : nm(i)); // "name, street", the name's notes in brackets dropped
const spot = (e) => { const i = $("item-" + e.dataset.item) || e, l = e.dataset.ll || i.dataset.ll; // how Maps finds it: "" = home, undefined = nowhere
  return l && l === HOME ? "" : i.dataset.a ? q(i) : l ? JSON.parse(l).join(",") : i.matches(".item") && q(i) || undefined; };
const dir = (o, d, mode, w = []) => `${G}dir/?api=1${o ? "&origin=" + enc(o) : ""}&destination=${enc(d || myHome())}${w.length ? "&waypoints=" + enc(w.map((x) => x || myHome()).join("|")) : ""}&travelmode=${mode}`;
const gmap = (text, mk, home) => { const a = el("a", "gmap", text, { target: "_blank", rel: "noopener" }); (a.mk = mk), (a.href = mk());
  home && (a.title = "Home: " + (localStorage["trip-home"] || "your saved Home in Google Maps")); return a; }; // said once, by Set home, not on every line
export function maps() { // (again after Set home: the links name the new home)
  all(".gmap, .droute").forEach((x) => x.remove());
  all(".sethome").forEach((b) => (b.textContent = localStorage["trip-home"] ? "🏠 Home for directions: set on this device · change" : "🏠 Home for directions: your Google Maps Home · change"));
  const seq = all("section.day .steps>*"), from = (x) => { const p = seq.slice(0, seq.indexOf(x)).reverse().find((s) => spot(s) !== undefined); return p ? spot(p) : ""; };
  for (const g of all("section.day .leg")) { // ↗ on the line: from the stop before to the stop it leads to
    const to = [g.nextElementSibling, g].find((s) => s?.matches(".step, .leg") && spot(s) !== undefined), d = to && spot(to), o = from(g);
    if (d === undefined) continue; // nowhere on the map to go (test: none on the trip)
    g.append(gmap("↗ Directions", () => dir(o, d, g.matches(".walk") ? "walking" : "driving"), d === ""));
  }
  for (const s of days) { // the day's route: its stops (a drive only when it ends the day or goes home) in order, from where the day before ended; home as above
    const parts = all(".steps>*", s), o = from(parts[0]), st = parts.map((x) => (x.matches(".leg") && x.nextElementSibling && spot(x) !== "" ? undefined : spot(x))).filter((x) => x !== undefined).filter((x, k, a) => x !== (k ? a[k - 1] : o));
    const end = st.pop(), mid = st.filter((x) => x || localStorage["trip-home"]).slice(0, 9); // Maps takes 9 stops between; home in between only once set here
    if (end === undefined || (end === "" && !mid.some(Boolean))) continue; // a day at home: no route
    const c = all(":scope>.badges>.b", s).find((x) => x.textContent.startsWith("🚗")), p = c || el("p", "droute"), r = gmap(c ? "" : "↗ Open the day's route in Google Maps", () => dir(o, end, all(".leg", s).every((g) => g.matches(".walk")) && s.querySelector(".leg") ? "walking" : "driving", mid), end === "");
    p.append(r), c ? (c.classList.add("rte"), (r.ariaLabel = "Open the day's route in Google Maps")) : s.querySelector(":scope>.badges").after(p); // the day's 🚗 chip is the link
  }
  for (const a of pages.values()) { // the item's action bar: the drive there (from the stop before, unless home) and the place in Maps
    const d = spot(a), f = a.dataset.from, o = f && f !== HOME ? spot(all(".step").find((s) => s.dataset.ll === f) || { dataset: { ll: f } }) : "";
    if (d === undefined) continue;
    const pv = $("s-" + a.dataset.item)?.previousElementSibling, park = pv?.previousElementSibling?.matches(".leg:not(.walk)") && pv.matches(".leg.walk") && spot(pv), walk = !park && pv?.matches(".leg.walk"), box = a.querySelector(".acts") || a.querySelector(":scope>.badges").insertAdjacentElement("afterend", el("div", "acts")); // the action bar: its own place (render.sheet), else after its badges
    for (const x of [box, a.querySelector(".leg")]) x?.append(gmap(d ? "↗ Directions" : "↗ Directions home", () => dir(o, park || d, walk ? "walking" : "driving"), d === "")); // and on its drive line
    d && box.append(gmap("Open in Maps", () => `${G}search/?api=1&query=${enc(q(a) || d)}`));
  }
}
