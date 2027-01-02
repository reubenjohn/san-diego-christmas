// Where am I: the contents (rail or pill row), the map's day and the pinned day title follow the reading (spy); a link
// lands under the chrome (jump); on a phone the header and the map strip tuck away while he reads down.
import { $, H, chrome, days, links, secs, setHash } from "./dom.js";
import { opened } from "./item.js";
import { disclose } from "./kit.js";
import { follow, light, lit, redraw } from "./map.js";
import { place } from "./popover.js";

const quiet = { passive: true }, top = (x) => x.getBoundingClientRect().top, bodyCls = document.body.classList;
let touchedRow = 0; // his finger on the pill row: it is not recentred under it
for (const k of ["touchstart", "wheel", "pointerdown"]) links[0]?.parentElement.addEventListener(k, () => (touchedRow = Date.now()), quiet);
export function spy() { // THE "where am I" (one source of truth): the contents (rail or pill row), the map's day and the pinned day title all follow it.
  // Current: the step a pin or link just brought up, while it is on screen, else the one under the reading line, just below
  // the chrome (≤ 80 px in): the section whose title is pinned there (a 40 % line named the next short day while the last filled the top)
  if (opened) return;
  const y0 = chrome();
  spy.to && (spy.to.getBoundingClientRect().bottom < y0 || top(spy.to) > innerHeight) && (spy.to = null); // a jump or pin names its section only while it is in view (cold read: the rail kept a pin's Dec 28 over Bookings)
  const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4, line = end ? innerHeight - 1 : y0 + Math.min(80, (innerHeight - y0) * 0.15); // at the very end, the last one on screen
  const on = secs.filter((s) => !s.hidden), sec = (spy.to && (spy.to.closest("section.day") || spy.to)) || on.reduce((a, s) => (top(s) <= line ? s : a), on[0]), a = sec && (links.find((l) => l.hash === "#" + sec.id) || links.find((l) => l.hash === "#" + sec.closest(".sec")?.id)); // a food row: its section's
  if (!a) return; // a catalog filtered to nothing
  lit && (lit.closest("section.day, .area") || lit) !== sec && light(null); // a pin's highlight goes when its day leaves the screen
  for (const l of links) l.classList.toggle("on", l === a), (l.ariaCurrent = l === a ? "location" : null);
  for (const d of days) d.classList.toggle("past", d !== sec && top(d) < y0); // only the current day's title stays pinned: never the last day's over the next one
  const row = a.parentElement, out = a.offsetLeft < row.scrollLeft || a.offsetLeft + a.offsetWidth > row.scrollLeft + row.clientWidth;
  (a !== spy.a || out) && innerWidth < 1600 && Date.now() - touchedRow > 1500 && (row.scrollLeft = a.offsetLeft - row.clientWidth / 2 + a.offsetWidth / 2), (spy.a = a); // the current pill always in sight, except under his finger
  location.hash && location.hash !== a.hash && setHash(a.hash); // a link he copies names what he reads
  fit((spy.sec = sec)), follow(sec);
}
export function jump(x, hash) { // a section or a step of the whole trip, under the chrome; a step flashes with its pin
  if (!x) return;
  if (x.matches(".dp")) disclose((x = x.parentElement), true); // a link to a disclosure's panel (a task row, a question) opens it
  const done = x.parentElement.closest(".dp"); // in a closed fold (all booked, so their rows are folded away): that opens too
  done && disclose(done.parentElement, true);
  const at = x.matches(".step, .standby"); // a step or Plan B: the map and contents name its own day
  fit(x.closest(".sec, section.day") || x), scrollBy(0, top(x) - chrome() - (at ? x.closest("section.day").querySelector(".dayhead").offsetHeight + 8 : 8)); // its top in full view, under the chrome (and a day's pinned title)
  spy.to = at ? x : secs.filter((s) => s.contains(x)).pop() || null; // and current while on screen: a short section ends above the reading line, where the next one starts
  x.matches(".step") && (light(x), x.animate([{ boxShadow: "0 0 0 6px #f2b705" }, { boxShadow: "0 0 0 0 #f2b70500" }], 1800));
  hash && setHash(hash);
}
// Phone: the map strip pinned over the plan folds to a bar outside the plan and its days (questions, More ideas, Book) and, like the header, while he
// reads down; the reader's own fold or unfold holds until the reading crosses into or out of those chapters or he turns back
const phone = matchMedia("(max-width:1099px)"), follows = (s) => days.includes(s) || s.matches(".area"); // the map follows a day or a food row as it is read
export const fold = $("mapfold");
let own = null, zone = null;
function fit(sec) {
  const z = sec.id !== "plan" && !follows(sec), was = bodyCls.contains("mapmin");
  if (z !== zone) (zone = z), (own = null);
  const pane = fold.closest(".mappane"), stuck = pane.getBoundingClientRect().top <= parseFloat(getComputedStyle(pane).top) + 1; // still in the flow: folded, its room would show blank
  const min = phone.matches && (own ?? (stuck && (z || (H.contains("hid") && follows(sec))))); // reading the days only
  bodyCls.toggle("mapmin", min), (fold.textContent = min ? "Show map ▾" : "▴"), (fold.ariaLabel = min ? "Show the map" : "Hide the map");
  if (was && !min) redraw(true);
}
export const foldMap = () => ((own = !bodyCls.contains("mapmin")), fit(spy.sec), spy()); // his tap on the fold
// Phone: the header and contents row tuck away while he reads down (a finger, wheel or key moved the page, not a jump) and come back on the way up
let lastY = scrollY, moved = 0, tick = 0;
for (const k of ["wheel", "touchmove", "keydown"]) addEventListener(k, () => (moved = Date.now()), quiet);
function tuck() { // the map strip tucks with it (fit)
  const y = scrollY, d = y - lastY;
  if (Math.abs(d) < 8) return;
  lastY = y;
  (Date.now() - moved < 300 || y < 100) && H.contains("hid") !== (phone.matches && d > 0 && y > 100) && (H.toggle("hid"), (own = null));
}
addEventListener("scroll", () => tick || (tick = requestAnimationFrame(() => ((tick = 0), tuck(), spy(), place()))), quiet);
addEventListener("resize", spy);
for (const k of ["wheel", "touchstart", "keydown"]) addEventListener(k, () => (spy.to = null), quiet); // a pin tap names its card's day until the reader moves on
