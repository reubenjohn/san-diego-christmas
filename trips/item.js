// Item pages (owner Dec 17; render.item): every card is a door to its item page at #item/<key>, shown in place of the
// centre pane, the map on its pin. Back (browser, ← Whole trip, Esc) returns to the very scroll position he left; prev/next
// and the rail replace the entry, so back always means the whole trip. A link or refresh on #item/<key> opens it.
import { $, H, all, el, itemsAt, pages, setHash, stamp, toast } from "./dom.js";
import { snug } from "./kit.js";
import { focus, redraw } from "./map.js";
import { draw } from "./now.js";
import { jump, spy } from "./scroll.js";

const TITLE = document.title;
export let opened = null; // the item page shown, or null: the whole trip
let after = null, bookFor = null;
export const toPack = () => (opened ? ((bookFor = opened.dataset.item), leave("#tasks")) : $("tasks").scrollIntoView()); // the primary from any view: the pack, at this item's entry when it has one
history.scrollRestoration = "manual";
export function route() {
  /^#book(ings)?$/.test(location.hash) && setHash("#tasks"); // Book became Tasks (owner Dec 18): old links still land
  location.hash.startsWith("#day/") && setHash("#d-" + location.hash.slice(5)); // the PDF's short day link
  const k = decodeURIComponent(location.hash).match(/^#item\/(.+)/)?.[1], a = pages.get(k);
  opened && (opened.hidden = true), H.toggle("onitem", !!a), (opened = a || null);
  if (!a) {
    k && !pages.size && ((after = "#s-" + k), toast("Its page needs a connection once: reload when you are online")); // never fetched: its line in the plan instead
    document.title = TITLE, redraw(true);
    const x = after && $(after.slice(1));
    x ? jump(x, after) : scrollTo(0, history.state?.y || 0), (after = null);
    const bi = bookFor && document.querySelector(`.bi[data-ref="${CSS.escape(bookFor)}"]`);
    bi && jump(bi.querySelector(":scope>.dp") || bi), (bookFor = null); // booked: its row, nothing to open
    if (!x && location.hash.length > 1 && !history.state?.y) jump($(location.hash.slice(1))); // an old #section link lands on its section
    return spy();
  }
  const h = !a.querySelector(":scope>.thumb") && document.querySelector(`.door[data-item="${CSS.escape(k)}"]>.thumb`); // its card's hero (kit 8), the one copy in the page
  h && (a.prepend(h.cloneNode(true)), a.querySelector(":scope>.badges").after(...all(":scope>.cb>.why", h.parentElement).filter((w) => !a.textContent.includes(w.textContent)).map((w) => w.cloneNode(true)))); // and its why, once: an idea's page has its own
  a.querySelector(".pg, a.ref[href*='_all.html']") || a.querySelector(".thumb .cnt")?.remove(); // no grid to open: no count
  a.hidden = false, (document.title = `${a.ariaLabel} · ${TITLE}`), document.body.classList.remove("mapmin");
  const ks = a.dataset.n ? all("article.item").filter((x) => x.dataset.g === a.dataset.g && x.dataset.n) : [], i = ks.indexOf(a), pn = a.querySelector(".pn") || a.appendChild(el("nav", "pn", "", { ariaLabel: "Previous and next" })); // previous and next in its list, named as in the rail (not in the HTML: one place per name)
  pn.replaceChildren(...[[ks[i - 1], "p", "‹ ", ""], [ks[i + 1], "n", "", " ›"]].filter(([x]) => x).map(([x, c, b, f]) => el("a", c, b + document.querySelector(`.irail a[href="#item/${x.dataset.item}"]`).lastChild.textContent + f, { href: "#item/" + x.dataset.item })));
  all(".ipos").forEach((p) => (p.textContent = a.dataset.n)); // the back bar: "11 of 39" // a step at home or a Plan B: not in the count
  for (const [c, s] of [["ip", ".p"], ["in", ".n"]]) { const l = a.querySelector(`.pn ${s}`), b = document.querySelector(`.ibar .${c}`); b.hidden = !l, l && (b.href = l.getAttribute("href")); }
  const rail = document.querySelector(".irail"), on = all("a[href^='#item/']", rail).find((l) => decodeURIComponent(l.hash) === "#item/" + k);
  all("a", rail).forEach((l) => (l.ariaCurrent = l === on ? "page" : null)), on && (rail.scrollTop = on.offsetTop - rail.clientHeight / 3);
  scrollTo(0, 0), all("img", a).forEach(snug), redraw(true), focus(a), fetched(a);
}
export function openItem(href) { // from the whole trip: remember where he was, then a new entry; from an item: replace it
  if (!opened) history.replaceState({ y: scrollY }, "", location.hash.startsWith("#item/") ? location.pathname : location.href), history.pushState({ up: 1 }, "", href);
  else setHash(href);
  route();
}
export function leave(to) { // back to the whole trip: the browser's own back when he came from it (his scroll position), else a fresh entry
  after = to || null;
  if (history.state?.up) return history.back();
  history.replaceState(null, "", to || location.pathname), route();
}
const others = {}; // another page's item pages (the trip's catalog's), fetched once when an item needs one
const other = async (href, [file, k] = href.split(".html#item/")) => (await (others[file] ||= itemsAt(file + ".items.json"))).get(k);
export async function bring(href) { // a door to the catalog's item page (D42: a place's page lives there once): shown here, in place
  const k = href.split("#item/")[1], a = pages.get(k) || (await other(href));
  if (!a) return void (location.href = href);
  pages.has(k) || (document.querySelector(".items").append(a), stamp(a), pages.set(k, a));
  openItem("#item/" + k);
}
async function fetched(a) { // N7: a meal's photos and reviews, from its place's catalog page, in place; "Instead of this": each its card from the food rows
  const m = a.querySelector("p>a.ref[href*='#item/']:not([href^='#'])"), c = m && (await other(m.href));
  c && m.parentElement.replaceWith(...all(":scope>:is(.pg, h5, .rv)", c).map((x) => x.cloneNode(true)));
  for (const i of all("i.alt", a)) { const x = document.querySelector(`.area .card[data-slug="${i.dataset.card}"]`).cloneNode(true); x.querySelector(".b.inp").textContent = i.textContent, x.querySelector(".way")?.remove(), i.replaceWith(x); }
}
// An item page's Sources line (N6): each site its ✓/⚠ rows name, once, with how many; the booking email first
for (const a of pages.values()) {
  const n = new Map(), f = a.querySelector(".fold>.dp");
  for (const i of a.querySelectorAll(".ib[data-s^='From the booking email'], .ci[data-s]")) {
    const h = i.dataset.s.startsWith("From the booking email") ? "booking email" : i.dataset.s.split(" · ").pop();
    n.set(h, h === "booking email" ? 1 : (n.get(h) || 0) + 1);
  }
  n.size && f?.prepend(el("p", "src", [...n].map(([h, c]) => (c > 1 ? `${h} ×${c}` : h)).join(" · ")));
}
// On paper (R6 P4, tools/pdf.sh; N6): each stop's Summary rows under its plan line, so a day reads whole on its own; each
// day its short link; after the at-a-glance days, a table of the bookings. Built here so the page carries no copy of it.
const cell = (a, ...ls) => all(".sum li", a).find((li) => ls.includes(li.querySelector(".lb")?.textContent))?.querySelector("b")?.textContent || "—";
const kept = []; // the private action links (owner Dec 21: a booking's token, never on paper): out of the page while it prints
// The PDF's contents, on the day list: what else is printed, from the sections themselves; each link with its page (?p=)
const contents = () => {
  draw(); // the clock files the tasks first: it can fill or empty a group
  const at = Object.fromEntries((new URLSearchParams(location.search).get("p") || "").split(",").map((x) => x.split(":")));
  const nav = el("nav", "pc prt");
  [$("bookings"), $("tasks"), ...all("#tasks .tg:not([hidden])")].filter(Boolean).forEach((s) => {
    s.id ||= "tg-done"; // Done is a fold: the one group without an id
    nav.append(el("a", "", (s.querySelector("h2, h3, .dh") || s).textContent, { href: "#" + s.id }));
  });
  $("glance")?.prepend(nav);
  all(".pc a, #glance a.gd").forEach((a) => a.append(el("small", "pno prt", at[a.hash.slice(1)] ? "p. " + at[a.hash.slice(1)] : "")));
  all("section.day>.dayhead, #tasks h2").forEach((h) => h.append(el("a", "up prt", "↑ Contents", { href: "#glance" })));
};
const CAUTION = /\b(warnings?|advisory|caution|danger(ous)?|hazard|unsafe|rip current|slippery|slick|flood)\b/i;
const place = () => {
  if (document.querySelector(".prt")) return; // ?print, then its beforeprint
  all("[data-private]").forEach((a) => { const c = new Comment(); kept.push([c, a]), a.replaceWith(c); });
  pages.forEach((a, k) => {
    const r = a.querySelector(".sum .rows"), s = $("s-" + k);
    if (!r || !s) return;
    const c = Object.assign(r.cloneNode(true), { className: "rows prt" });
    s.previousElementSibling?.matches(".leg") && all(".lb", c).forEach((l) => l.textContent.startsWith("Leave") && l.parentElement.remove()); // the drive row above says it, with the parking and the walk
    s.append(c);
    all("dl.gk>dd", a).forEach((d) => { // a safety fact is printed with its step (the rest of Good to know stays on the site): the data marks none, so by its words; a part of a bigger stop (part-of::, a park's ride block) prints them all: its order, waits and what to do instead, for a dead phone
      const t = d.cloneNode(true), label = d.previousElementSibling.textContent;
      all(".ci", t).forEach((i) => i.remove());
      const said = `${label}: ${t.textContent.trim()}`;
      if (CAUTION.test(said)) s.append(el("p", "warn prt", "⚠ " + said));
      else if ("part" in s.dataset) s.append(el("p", "part prt", said));
    });
  });
  const bk = [...pages.values()].filter((a) => a.querySelector(".badges .bk")?.textContent.startsWith("✓")); // booked, not a to-do
  const t = el("table", "bkt prt"), row = (xs, tag) => t.appendChild(el("tr")).append(...xs.map((x) => el(tag, "", x)));
  row(["When", "What", "Paid", "Free cancel until"], "th");
  bk.forEach((a) => row([a.dataset.label.split(" · ").slice(0, 2).join(", "), a.querySelector("h2").textContent, cell(a, "Paid", "Cost"), cell(a, "Free cancel until")], "td"));
  bk.length && $("plan")?.append(el("h3", "prt", "Bookings", { id: "bookings" }), t);
  contents();
};
addEventListener("beforeprint", place), addEventListener("afterprint", () => (all(".prt").forEach((r) => r.remove()), kept.splice(0).forEach(([c, a]) => c.replaceWith(a))));
location.search.startsWith("?print") && place(); // tools/pdf.sh: headless --print-to-pdf fires no beforeprint
