// The page as built (../../render.py plan() or catalog()) and the small tools every module uses. Safety: no HTML strings.
export const $ = (id) => document.getElementById(id), all = (s, el = document) => [...el.querySelectorAll(s)], body = document.body.dataset, trip = body.trip;
export const H = document.documentElement.classList; // the page's state: hid (header tucked), onitem (an item page shown)
export const css = getComputedStyle(document.documentElement);
export const el = (tag, cls = "", text = "", props) => Object.assign(document.createElement(tag), { className: cls, textContent: text }, props); // props: any other properties (href, src…)
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`, setHash = (hash) => history.replaceState(history.state, "", hash);
export const clock = () => new URLSearchParams(location.search).get("now") || new Date().toLocaleString("sv-SE", { timeZone: $("now")?.dataset.tz }).replace(" ", "T").slice(0, 16); // "YYYY-MM-DDTHH:MM" where the trip is, whatever zone the phone is in
export const today = clock().slice(0, 10); // ?now=2026-12-23T08:00 pretends another moment (build.py: TRIP_NOW)
export const days = all("section.day"), secs = all(".bro>.sec, .content>.sec, section.day, .tg[id], .area"), links = all(".toc a"), go = $("go"); // go: the primary button
export const pages = new Map(all("article.item").map((a) => [a.dataset.item, a])); // the item pages, by key (render.item)
// Each item page's rest (render.sheets: past its Summary; a catalog's: past its why) is in <page>.items.json, the page's
// one preload: fetched before any module runs, so every one sees the pages whole (owner Dec 21: 400 KB page, nothing cut).
// The build's own markup, parsed inert (DOMParser runs no script); offline, sw.js's copy. Never fetched: a line says so on
// the page. whole(d): the same for another page of this folder (item.js: the catalog's item pages, in place).
export const whole = async (d = document) => {
  const rest = d.querySelector("link[rel=preload][as=fetch]"), parts = rest ? await fetch(rest.href).then((r) => r.json()).catch(() => ({})) : {};
  rest && all("article.item", d).forEach((a) => a.append(...(a.dataset.item in parts ? new DOMParser().parseFromString(parts[a.dataset.item], "text/html").body.childNodes : [el("p", "src", "The rest of this page needs a connection once.")])));
  return d;
};
await whole();
export const chrome = () => parseFloat(css.scrollPaddingTop) - 6 + (parseFloat(getComputedStyle(document.body).getPropertyValue("--mv")) || 0); // where reading starts: under the header, contents row and map strip
export const toast = (t) => (($("toast").textContent = t), ($("toast").hidden = false), clearTimeout(toast.t), (toast.t = setTimeout(() => ($("toast").hidden = true), 5e3)));
export const stamp = (root = document) => { // the shared parts a page carries once: D24 reactions (render.REACTS) and reason chips, copied into each card
  for (const r of all("[data-rx]", root)) r.replaceWith($("rx-" + r.dataset.rx).content.cloneNode(true));
  for (const c of all(".chips:empty", root)) c.append($("chips").content.cloneNode(true));
};
