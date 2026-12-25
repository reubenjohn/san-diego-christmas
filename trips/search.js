// The one search (proposal §9): the header's box looks through the trip's index, <trip>.search.json (build.py: the
// engine's views.search_rows, each row with its day and the page it opens), fetched on the first focus. Every word
// must match; results group as Plan · Details · From email · Ideas (your own stops before places you may never go), the words marked. A result is a link (view.js opens
// it: an item page, a day, the catalog); then the row that matched flashes. Arrows move, Enter opens, Esc clears.
// Safety: no HTML strings; a GET of the page's own file.
import { $, all, el, plural, trip } from "./dom.js";

const q = $("find"), box = $("found"), here = location.pathname.split("/").pop();
let rows, words = [], k = -1;
const marked = (text) => text.split(new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "i")).map((p, i) => (i % 2 ? el("mark", "", p) : p));
function show() {
  (words = q.value.toLowerCase().split(/\s+/).filter(Boolean)), (k = -1);
  if ((box.hidden = !words.length) || !rows) return;
  const found = rows.filter((r) => words.every((w) => (r.k ??= `${r.t} ${r.d} ${r.x}`.toLowerCase()).includes(w)));
  $("foundn").textContent = found.length ? plural(found.length, "result") : `No match for “${q.value.trim()}”`;
  box.lastChild.replaceChildren(...["Plan", "Details", "From email", "Ideas"].flatMap((g) => ((rs) => (rs.length ? [el("li", "fg", g), ...rs.map(hit)] : []))(found.filter((r) => r.g === g).slice(0, 30))));
}
function hit(r) { // a result: its day, its title, the words in their context; on this page a hash link, which view.js opens
  const i = Math.max(0, r.x.toLowerCase().indexOf(words.find((w) => r.x.toLowerCase().includes(w))) - 40), li = el("li"), a = el("a", "hit", "", { href: r.h.startsWith(here + "#") ? r.h.slice(here.length) : r.h });
  a.append(el("small", "", r.d), el("b"), el("span")), a.children[1].append(...marked(r.t)), a.children[2].append(...marked((i ? "…" : "") + r.x.slice(i, i + 120) + (r.x.length > i + 120 ? "…" : "")));
  return li.append(a), li;
}
function flash() { // after view.js opened it: the first line there with the word, on screen and marked a moment
  const w = words[0], x = all(".item:not([hidden]) :is(dd, li, p), html:not(.onitem) :is(.step, .leg)").find((e) => e.textContent.toLowerCase().includes(w));
  x?.closest(".dp[hidden]")?.previousSibling.click(); // in a closed fold (Sources & Planning notes): opened
  (q.value = ""), show(), q.blur(), x?.scrollIntoView({ block: "center" }), x?.animate([{ background: "#fff3b0" }, { background: "transparent" }], 2400);
}
q?.addEventListener("focus", () => (rows || fetch(`${trip}.search.json`).then((r) => r.json()).then((x) => ((rows = x), show())), show()));
q?.addEventListener("input", show);
q?.addEventListener("keydown", (e) => {
  const as = all("a", box), d = { ArrowDown: 1, ArrowUp: as.length - 1 }[e.key];
  if (e.key === "Escape") e.stopPropagation(), (q.value = ""), show(), q.blur(); // the box only, not the item page under it
  if (e.key === "Enter") as[Math.max(k, 0)]?.click();
  if (d && as.length) e.preventDefault(), as[k]?.classList.remove("on"), as[(k = (k + d) % as.length)].classList.add("on"), as[k].scrollIntoView({ block: "nearest" });
});
box?.addEventListener("click", () => setTimeout(flash, 50));
document.addEventListener("pointerdown", (e) => e.target.closest(".find") || (box.hidden = true));
