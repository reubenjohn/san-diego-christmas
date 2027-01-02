// The component kit's behaviour: 1 the disclosure, 2 the photo grid, 3 the lightbox; and a photo that fails shows its poster.
import { $, all, chrome, el } from "./dom.js";

// Kit 1, the disclosure: the button says whether its panel is open; the panel sits inside the same container; in an
// accordion (.acc) the other answer closes
export function disclose(box, open) {
  const h = box.querySelector(":scope>.dh"), list = box.parentElement;
  open && list.matches(".acc") && all(":scope>.open", list).forEach((b) => b !== box && disclose(b, false));
  h.ariaExpanded = String(open), ($(h.getAttribute("aria-controls")).hidden = !open), box.classList.toggle("open", open);
  open && all("img", box).forEach(snug);
}
// A tapped disclosure stays under the finger; what opens scrolls into the reading area, above the phone's action bar and below the chrome
export function toggle(box, open) {
  const y = box.getBoundingClientRect().top;
  disclose(box, open), scrollBy(0, box.getBoundingClientRect().top - y);
  if (!open) return;
  const r = box.getBoundingClientRect(), act = document.querySelector(".act"), bot = getComputedStyle(act).position === "fixed" ? act.getBoundingClientRect().top : innerHeight;
  r.bottom > bot - 8 && scrollBy(0, Math.max(0, Math.min(r.bottom - bot + 8, r.top - chrome() - 8)));
}
for (const [k, f] of [["error", "add"], ["load", "remove"]]) addEventListener(k, (e) => e.target.localName === "img" && e.target.classList[f]("gone"), true); // no photo: the poster from facts shows (an item page's cloned hero too)
for (const i of all("img")) i.complete && !i.naturalWidth && i.src && i.classList.add("gone"); // failed before this script ran
// Kit 2, the photo grid: a photo smaller than its cell is letterboxed, never stretched past its own pixels
export const snug = (i) => i.naturalWidth && i.clientWidth && i.classList.toggle("sm", i.naturalWidth < i.clientWidth || i.naturalHeight < i.clientHeight);
for (const i of all(".pg img")) i.addEventListener("load", () => snug(i)), snug(i);
addEventListener("resize", () => all(".pg img").forEach(snug));
// Kit 3, the lightbox: every photo of a grid, at native size, n/N, caption + credit, arrows and keys, Esc closes (dialog)
const lb = $("lb");
$("lbi").after(el("a", "", "▶ Play", { id: "lbv", target: "_blank", rel: "noopener", hidden: true })); // a video's slide: opens it
let set = [], at = 0;
function view(k) {
  at = (k + set.length) % set.length;
  $("lbi").src = set[at].src, ($("lbn").textContent = `${at + 1} / ${set.length}`), ($("lbc").textContent = set[at].dataset.cap || "");
  Object.assign($("lbv"), { hidden: !set[at].dataset.v, href: set[at].dataset.v || "" }); // a video's slide: ▶ opens it (YouTube, a new tab)
  [...$("lbr").children].forEach((t, i) => t.classList.toggle("on", i === at));
}
export function lightbox(grid, k = 0) {
  set = [...new Map(all("img", grid).map((i) => [i.src, i])).values()], ($("lbt").textContent = grid.dataset.t || "");
  $("lbr").replaceChildren(...set.map((i, n) => el("img", "", "", { src: i.src, alt: "", onclick: () => view(n) })));
  view(k), lb.showModal();
}
export const step = (d) => view(at + d); // the viewer's previous (-1) or next (1)
lb.addEventListener("keydown", (e) => /Arrow(Left|Right)/.test(e.key) && step(e.key === "ArrowLeft" ? -1 : 1));
