// Kit 9, the popover (owner Dec 17, "everything clickable": archive/clickable-2026-12-17): a badge with more to say becomes
// a button that opens the one popover under it, built from what the page already holds (a breakdown, the source and when
// it was checked) with a link onward; a badge that only points somewhere (a day, Plan B) becomes that link. Esc or a tap
// elsewhere closes it, focus back on the badge. A badge with nothing to add stays plain (no dead clicks); none in a button.
import { $, all, days, el, pages } from "./dom.js";
import { spend } from "./pack.js";

export const pop = el("div", "pop", "", { hidden: true, role: "dialog" });
const P = (t) => el("p", "", t), to = (t, href) => el("a", "to", t, { href });
const pid = (x) => x && "#" + (x.querySelector(".dp") || x).id;
let qs, its, sum, cost; // the questions, the bookings, their total and the trip's cost: read by badges(), once the page is filled in
const booking = (k) => its.find((i) => i.dataset.ref === k);
function tell(b) {
  let h; // a badge's tap: "#where" (a link), [nodes] (the popover), or nothing (it stays plain)
  const is = (sel) => b.matches(sel);
  if (b.dataset.to) return b.dataset.to; // a catalog's "In the plan ›": its step on the trip view
  if (is(".sc")) return [P(b.dataset.s), P("How well it fits this trip, from your votes and the trip's weights: the sections list the best first.")];
  if (is(".st")) return [P("You starred it before ♥ existed; it stays in Your picks."), ((x) => ((x.dataset.verb = "unshort"), x))(el("button", "rb", "Take it off your picks"))];
  const t = b.textContent, usd = t[0] === "$", k = b.closest("[data-item]")?.dataset.item, p = pages.get(k), bi = booking(k), d = b.closest("section.day") || $("d-" + p?.dataset.day), price = () => to("Is this price normal? ›", pid(qs[3])), row = () => to("Its row in Tasks ›", pid(bi));
  const copy = (sel) => p?.querySelector(sel)?.cloneNode(true);
  if (is(".dd")) return "#" + days.find((x) => t === `${x.dataset.label.slice(0, 2)} ${x.dataset.n}`)?.id; // "Tu 22"
  if (is(".inp")) return $("s-" + k) && "#s-" + k;
  if (b.closest(".cover") && !usd) return /things/.test(t) && "#brochure";
  if (is(".ov>.badges>.b")) return /^🚗/.test(t) && pid(qs[2]);
  if (is("section.day>.badges>.b") && usd) { // the day's cost: each priced step and parking, its bookings
    const bk = all(".step", d).map((s) => booking(s.dataset.item)).find(Boolean);
    return [...all(".step, .steps>.leg", d).map((s) => [s, s.matches(".leg") ? s.firstChild.textContent.match(/🅿️ ([^·]*\$[^·]*)/)?.[1].trim() : all(".b", s).find((x) => x.textContent[0] === "$")?.textContent]).filter((x) => x[1])
      .map(([s, c]) => P(s.matches(".leg") ? `🅿️ parking · ${c}` : `${s.querySelector(".tm").textContent} ${s.querySelector(".ti b").textContent} · ${c}`)), P(`The trip: ${cost}.`), bk && to("Its bookings ›", pid(bk))];
  }
  if (usd) return b.closest(".cover") ? [P(`Booked ahead: ${sum}, ${its.length} bookings. The rest is meals, gas and walk-ins, paid on the day.`), price(), to("Tasks ›", "#tasks")]
    : bi ? [P(`Paid ahead: one of ${its.length} bookings (${sum} together) in the trip's ${cost}.`), b.dataset.s && P(b.dataset.s), row()] : [P(`Paid on the day: part of the trip's ${cost}, with meals and gas.`), b.dataset.s && P(b.dataset.s), price()];
  if (is(".bk, .yes")) return bi && [row()];
  if (is(".ev")) return [copy(".fold .src")]; // what was checked: its item page's Sources line
  if (is(".rt")) return (h = b.dataset.s || p?.querySelector(".rt")?.dataset.s) ? [P(`${t}: ${h}`)] : [P(`Rated ${t}.`)]; // a meal's reviews: on its page (N7)
  if (b.dataset.s) return [P(b.dataset.s)]; // a schema badge (views.badges): its value, or a connector's source and when
  const nm = (p?.ariaLabel || "").split(",")[0].match(/\b[A-Z][\w'-]{4,}/g) || []; // an item's "new": only the change line that names it (the day head: all the day's)
  if (is(".new")) return d && all(".chg1 .cw").filter((x) => x.textContent.startsWith("✓ " + d.dataset.label.replace(",", "")) && (b.closest(".dayhead") || nm.some((w) => x.textContent.split(/ after | before |; /)[0].includes(w)))).flatMap((x) => [P((x.querySelector(".dh") || x).firstChild.textContent), el("small", "", x.querySelector(".dp")?.textContent)]);
}
export const place = () => { if (pop.hidden) return; const r = pop.by.getBoundingClientRect(), h = pop.offsetHeight; // under the badge, above it when there is no room below
  (pop.style.left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - pop.offsetWidth - 8)) + "px"), (pop.style.top = (r.bottom + h + 8 > innerHeight && r.top > h + 8 ? r.top - h - 6 : r.bottom + 6) + "px"); };
export const say = (b, n = tell(b).filter(Boolean)) => { // after the badge row, never in it (its order rules would move the chips); titled by the badge unless it opens with it
  n[0]?.textContent.startsWith(b.textContent.slice(0, 5)) || n.unshift(el("b", "", b.ariaLabel || b.textContent)); // an icon button: its name
  pop.replaceChildren(...n), (b.closest(".cin, .badges") || b).after(pop), (pop.hidden = false), (pop.by = b), (pop.ariaLabel = b.textContent), place(), pop.querySelector("a")?.focus({ preventScroll: true });
};
export const shut = (back) => pop.hidden || ((pop.hidden = true), back && pop.by.focus(), (pop.by = null));
export function badges() { // the tap each badge gets, decided once: its own element, its look kept
  qs = all("#faq .acc>.q"), (its = all(".bi:not(.task)")), (sum = spend(its)), (cost = qs[3]?.querySelector(".hint").textContent);
  for (const b of all(".b:not(button .b), #faq .dd, i[data-s]")) {
    const x = tell(b), n = x?.filter?.(Boolean).length && el("button", "tap") || (typeof x === "string" && !/^#(undefined)?$/.test(x) && to("", x));
    if (!n) continue;
    for (const a of b.attributes) a.name === "class" ? n.classList.add(...b.classList) : n.setAttribute(a.name, a.value);
    n.append(...b.childNodes), b.replaceWith(n), n.matches("button") && (n.ariaHasPopup = "dialog"), n.matches(".ib") && (n.ariaLabel = n.nextElementSibling.textContent); // an icon: its row's name
  }
}
