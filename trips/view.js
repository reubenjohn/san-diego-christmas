// Every page but the index (D38): ../../render.py plan() (the trip view) or catalog() writes one scrolling document; its
// modules keep the contents on the section in view (scroll.js), the map on that day or the whole trip (map.js), the item
// pages (item.js), the badges' popover (popover.js), the photo viewer and disclosures (kit.js), and the outbox (outbox.js:
// reactions wait on this device until the primary action sends them to keep.py, which runs apply.py). This entry runs the
// start-up in order and routes every tap. Safety: no HTML strings; the only write is outbox.js send()'s POST (search.js
// reads the trip's own search index).
import { filters, sift } from "./catalog.js";
import { $, all, days, el, go, pages, plural, stamp, today, toast, trip } from "./dom.js";
import { freshen } from "./fresh.js";
import { maps } from "./gmaps.js";
import { bring, leave, openItem, opened, route, toPack } from "./item.js";
import { disclose, lightbox, step, toggle } from "./kit.js";
import { inView } from "./map.js";
import { DO, answer, approve, mine, paint, queue, send } from "./outbox.js";
import { draw } from "./now.js";
import { badges, pop, say, shut } from "./popover.js";
import { foldMap, jump } from "./scroll.js";
import "./search.js";
import "./wx.js";
import { ask, named, okSheet } from "./sheets.js";

for (const b of all(".b[class*=' by-']")) { // book-by relative to the day he looks (P4, D27): today, or passed: still to book (build.PASSED), never an alarm
  const by = b.className.match(/by-(\S+)/)[1];
  if (by <= today) b.textContent = by === today ? "Not booked yet · book today" : "Not booked yet";
}
navigator.serviceWorker?.register("sw.js"); // offline (catalog #10, sw.js): the page and its files as last opened, and the search index
const built = () => fetch(location.pathname, { method: "HEAD", cache: "no-store" }).then((r) => r.headers.get("last-modified")).catch(() => ""), own = built();
document.addEventListener("visibilitychange", async () => { // back at a page left open: a newer build is loaded, unless they are typing
  const free = () => !document.hidden && !document.activeElement.matches("input, textarea"), now = free() && await built();
  now && await own && now !== await own && free() && location.reload(); // asked again: they may have begun to type while a slow answer came
});
globalThis.caches?.open("trip").then((c) => c.match(`${trip}.search.json`).then((m) => m || c.add(`${trip}.search.json`))).catch(() => {});
const stale = freshen(document, Date.now()); // D35, fresh.js: ⏱ on facts past their kind's limit, one line in the version popover
stale && $("chip") && Object.assign(document.querySelector(".fzn"), { hidden: false, textContent: `⏱ ${plural(stale, "fact")} may be outdated` });
stamp();
innerWidth < 1100 && all(".area .row").forEach((r) => { const c = all(".card[data-day]", r).find((c) => c.dataset.day >= today); c && (r.scrollLeft = c.offsetLeft - r.firstElementChild.offsetLeft); }); // a food row on a phone opens on its next meal (owner Dec 21)
for (const a of all("a.gd[data-tn]:not([data-tn=''])")) { const i = $("s-" + a.dataset.tn)?.querySelector("img.tn"); i && a.lastChild.append(el("img", "", "", { src: i.src, alt: "", onerror() { this.remove(); } })); } // a photo that fails leaves the emoji // the glance thumb: its plan line's photo, the URL once in the HTML
const TAPS = [ // buttons with one job each, tested in this order
  [".copy", ({ previousElementSibling: { textContent: text } }) => navigator.share ? navigator.share({ text }).catch(() => {}) : navigator.clipboard.writeText(text).then(() => toast("Copied: send it to them yourself"), () => toast("Not copied: select the message instead"))], // an invite's draft (catalog #12, A2): his own share sheet, else Copy
  [".said button", (t) => (all("button", t.parentElement).forEach((b) => (b.ariaPressed = String(b === t))), queue("booked", trip, `${t.closest(".bi").dataset.ref}/${t.dataset.said}`), send())], // who said yes (A2): a mark like Mark booked's
  [".tobook", toPack], // an item page's "How to book it": its entry in Tasks, where the how-to is said once (D42)
  [".fc", sift],
  [".wf button", (t) => ((document.body.dataset.who = t.dataset.w), all(".wf button").forEach((b) => (b.ariaPressed = String(b.dataset.w === t.dataset.w))))], // the person filter (render.crew: CSS does the rest)
  [".fx", (t) => sift(document.querySelector(`.fc[data-f="${CSS.escape(t.dataset.x)}"]`))], // the active filter's ✕
  ["#mapfold", foldMap],
  [".dh", (t) => toggle(t.parentElement, t.ariaExpanded !== "true")],
  [".pg .all", (t) => lightbox(t.parentElement)],
  ["#lbx", () => $("lb").close()],
  [".ar", (t) => step(t.id === "lbp" ? -1 : 1)],
];
document.addEventListener("click", (e) => {
  const x = e.target, at = (sel) => x.closest(sel);
  if (pop.contains(x) && !at("a, [data-verb]")) return; // reading the popover
  const tb = at("button.tap"), was = pop.by; // kit 9: a badge opens the popover, again closes it; any other tap closes it
  if ((shut(), tb)) return void (tb === was || say(tb));
  if (was && !pop.contains(x)) return void e.preventDefault(); // the tap that closes a popover does only that
  for (const p of all(".ver.open")) p.contains(x) || disclose(p, false); // a popover closes on a tap elsewhere
  const fz = at(".fz"); // ⏱ (D35): tapped, it says when that fact was checked
  if (fz) return void toast(fz.title);
  const gm = at("a.gmap"); // a Maps link is built as it is tapped: the home set on this device a moment ago counts
  if (gm) return void (gm.mk && (gm.href = gm.mk())); // the Now card's is a copy
  if (at(".sethome")) { // asked once, kept on this device only (never sent, never in the page or the outbox)
    const v = prompt("Your home address, for directions home. It stays on this device: never sent or saved in the trip.", localStorage["trip-home"] || "")?.trim();
    return v === undefined || ((v ? (localStorage["trip-home"] = v) : delete localStorage["trip-home"]), maps(), draw(), toast(v ? "🏠 Home set on this device: directions home use it" : "🏠 Home cleared: directions use your saved Home in Google Maps"));
  }
  const cnt = at(".thumb .cnt"); // a hero's ▦ count: its photo grid here, else the page that has it (a meal's catalog page, an idea's)
  if (cnt) { const it = cnt.closest(".item") || pages.get(cnt.closest("[data-item]")?.dataset.item), g = it?.querySelector(".pg"), to = it?.querySelector("a.ref[href*='_all.html']") || cnt.closest(".door")?.querySelector("a.go");
    return e.preventDefault(), g ? lightbox(g) : to && to.click(); }
  const door = at("a[href^='#item/']"); // a door: the item page, in place of the centre pane
  if (door) return e.preventDefault(), openItem(door.getAttribute("href"));
  const far = at("a.go[href*='#item/']"); // a door to the catalog's item page (D42: a place's page lives there once): fetched and shown here
  if (far) return e.preventDefault(), bring(far.href);
  if (at("a.wt")) return e.preventDefault(), leave();
  const to = at(".toc a, a.ref, a.np, a.gd, a.to, a.hit, #today"); // a contents entry (or "See it in the plan ›") always goes there, also when it is already the URL's #section
  if (to && to.pathname === location.pathname) {
    e.preventDefault();
    if (opened) return leave(to.hash);
    const back = to.matches(".to"); // a badge's jump: Back returns to where he tapped
    back && (history.replaceState({ y: scrollY }, ""), history.pushState(null, "", to.hash));
    return jump($(to.hash.slice(1)), !back && to.hash);
  }
  if (at("a[download]")) return toast("📅 Calendar file downloaded: open it to add every timed step");
  const im = at(".pg img, .cover, .item .thumb"); // any photo opens the viewer on its whole grid; the cover and an item's photo, its item's photos
  const grid = im && (im.closest(".pg") || (im.closest(".item") || $("item-" + im.dataset.item))?.querySelector(".pg"));
  if (grid) return lightbox(grid, Math.max(0, all("img", grid).findIndex((i) => (im.matches(".pg img") ? i === im : i.hidden)))); // the hero: its copy, hidden in the grid
  const t = at("button"), oq = t?.closest("#okq .ach button");
  if (oq) return answer($("okq").dataset.key, oq.dataset.q), oq.parentElement.replaceWith(el("p", "src", "✓ Answer sent. Approve the plan now, or later."));
  if (!t || t.closest("#sheet,#okq")) return;
  const own = TAPS.find(([s]) => t.matches(s)); // a button with its own job
  if (own) return own[1](t);
  const q = t.closest(".ask"); // Quick question: a chip answers at once, "Other" opens the sheet; both go as a trip comment anchored @ask-<key>
  if (q) return t.dataset.q ? answer(q.dataset.key, t.dataset.q) : ask(trip, q.querySelector(".aq").firstChild.textContent, `@ask-${q.dataset.key} `);
  const bi = t.closest(".bi");
  if (bi && t.matches(".rb")) return queue(bi.classList.contains("done") ? "unbook" : "booked", trip, bi.dataset.ref), send();
  const what = t.closest("[data-slug]")?.dataset.slug;
  if (t.dataset.verb === "comment") return ask(what, "Say more about " + named(t.closest("[data-slug]")));
  if (t.dataset.verb) return queue(t.dataset.verb, what, t.dataset.arg);
  if (t.dataset.anchor) { const c = t.closest("[data-item], [data-slug]"), k = c.dataset.item; // Note for planners: on a plan step (its item page or card) to the trip, anchored; on a place, to its page
    return pages.get(k)?.dataset.g === "plan" ? ask(trip, "Note for planners: " + named(t.closest(".item,.card")), `@step-${k} `) : ask(c.dataset.slug, "Note for planners: " + named(c)); }
  if (t === $("after")) return ask(trip, "How was it? What to repeat or skip next time"); // C1, after the trip: it teaches the next one (O3)
  if (t === $("unok")) return queue("unapprove", trip), mine().length && send(); // D9: an accidental OK is correctable (an unsent one is just dropped)
  const d = days[inView]; // the anchor tells agents where (DECISIONS D14)
  if (t === $("concern")) return opened ? ask(trip, `Note for planners: ${named(opened)}`, `@${opened.dataset.g === "plan" ? "step" : "idea"}-${opened.dataset.item} `) : ask(trip, d ? `Note for planners: ${d.dataset.label}` : "Note for planners", d ? `@day-${d.dataset.day} ` : "");
  if (t === go && DO === "send") return send();
  if (t === go) { // the OK sends at once and opens the booking pack in place; later taps open the pack (or send waiting reactions)
    if (mine().some((e) => e.verb !== "approve")) return send();
    const q = all(".ask:not(.done)")[0]; // an open question: the OK says so and can answer it in place, one more tap (D28)
    if (go.dataset.do !== "book" && q && !mine().length) return okSheet(q);
    toPack();
    return go.dataset.do === "book" ? mine().length && send() : approve(); // an OK not saved yet: retried
  }
});
maps();
badges();
addEventListener("popstate", route);
addEventListener("keydown", (e) => e.key === "Escape" && (pop.hidden ? opened && !document.querySelector("dialog[open]") && leave() : shut(1)));
paint();
draw(), setInterval(draw, 6e4), document.addEventListener("visibilitychange", draw);
route();
for (const c of all("#you-went .card.door")) for (const b of all("[data-verb=maybe], [data-verb=done]", c).concat(all("[data-verb=maybe], [data-verb=done]", pages.get(c.dataset.item) || c))) b.remove(); // they went: no Maybe, no second We went
filters();
