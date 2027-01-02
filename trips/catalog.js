// A catalog (D38): the chips filter the cards in place (the header's search is search.js); ?axis= / ?area= (old facet links, keep.py) and
// ?from=trip (the trip view's link: what is not in the plan yet) press one; a chip pressed again lets go, one per kind
import { $, all, el, links, secs, setHash } from "./dom.js";
import { redraw } from "./map.js";
import { spy } from "./scroll.js";

export const head = (x) => ((h) => [h.slice(0, h.lastIndexOf(" · ")), h.slice(h.lastIndexOf(" · ") + 3)])((x.querySelector("h2, h3").dataset.t ??= x.querySelector("h2, h3").textContent)); // a section's [name, count] as built
export function sift(c) {
  if (c) { const k = c.dataset.f.split("=")[0], on = c.ariaPressed !== "true"; all(".fc").forEach((x) => x.dataset.f.split("=")[0] === k && (x.ariaPressed = "false")), (c.ariaPressed = String(on)); }
  const on = all(".fc[aria-pressed=true]"), fx = on.map((x) => x.dataset.f.split("=")), bar = document.querySelector(".fl");
  for (const d of all(".content .card[data-slug]")) d.hidden = fx.some(([k, v]) => (k === "new" ? !!d.dataset.plan : d.dataset[k] !== v));
  sift.on = on.map((x) => x.textContent.split(" · ")[0]).join(" · "); // what the page is narrowed to, or ""
  for (const x of secs) { // counts follow the filter ("1 of 11"); a section with nothing left goes, with its contents entry
    const n = all(".card.door:not([hidden])", x).length, [name, N] = head(x), l = links.find((a) => a.hash === "#" + x.id);
    (x.hidden = !n), (x.querySelector("h2").textContent = `${name} · ${sift.on ? `${n} of ${N}` : N}`), l && ((l.hidden = !n), (l.lastChild.textContent = sift.on ? n : N));
  }
  bar.querySelectorAll(".fx").forEach((x) => x.remove()); // an area picked inside the folded Area list shows as its own chip, ✕ clears it
  for (const x of on.filter((x) => x.closest(".fa"))) bar.prepend(((b) => ((b.dataset.x = x.dataset.f), (b.ariaLabel = `Clear the filter: ${b.textContent.slice(0, -2)}`), b))(el("button", "rc fx", `${x.textContent.split(" · ")[0]} ✕`)));
  c && setHash((fx.length ? "?" + fx.map((f) => f.join("=")).join("&") : location.pathname) + location.hash), redraw(), spy();
}
export function filters() { // the page's own filter, from its URL; after route(): an #item/ link opens before the filter reads the page
  if (!document.querySelector(".fl")) return;
  const fs = new URLSearchParams(location.search);
  for (const x of all(".fc")) { const [k, v = ""] = x.dataset.f.split("="); x.ariaPressed = String((fs.has(k) && fs.get(k) === v) || (k === "new" && fs.get("from") === "trip")); }
  sift();
}
