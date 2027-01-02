// The page as built (../../render.py plan() or catalog()) and the small tools every module uses. Safety: no HTML strings.
export const $ = (id) => document.getElementById(id), all = (s, el = document) => [...el.querySelectorAll(s)], body = document.body.dataset, trip = body.trip;
export const H = document.documentElement.classList; // the page's state: hid (header tucked), onitem (an item page shown)
export const css = getComputedStyle(document.documentElement);
export const el = (tag, cls = "", text = "", props) => Object.assign(document.createElement(tag), { className: cls, textContent: text }, props); // props: any other properties (href, src…)
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`, setHash = (hash) => history.replaceState(history.state, "", hash);
export const clock = () => new URLSearchParams(location.search).get("now") || new Date().toLocaleString("sv-SE", { timeZone: $("now")?.dataset.tz }).replace(" ", "T").slice(0, 16); // "YYYY-MM-DDTHH:MM" where the trip is, whatever zone the phone is in
export const today = clock().slice(0, 10); // ?now=2026-12-23T08:00 pretends another moment (build.py: TRIP_NOW)
export const days = all("section.day"), secs = all(".bro>.sec, .content>.sec, section.day, .tg[id], .area"), links = all(".toc a"), go = $("go"); // go: the primary button
// The item pages, by key (render.item): in <page>.items.json, the page's one preload, not in the page (owner Dec 21: nothing cut
// to fit its budget), and put in it before any module runs, so every one sees them. The build's own markup, parsed inert
// (DOMParser runs no script); offline, sw.js's copy; never fetched: none (item.js route() says so). Another page's: item.js.
export const itemsAt = (url) => fetch(url).then((r) => r.json()).catch(() => ({})).then((x) => new Map(all("article.item", new DOMParser().parseFromString(Object.values(x).join(""), "text/html")).map((a) => [a.dataset.item, a])));
export const pages = await itemsAt(document.querySelector("link[rel=preload][as=fetch]").href);
document.querySelector(".items").append(...pages.values());
export const chrome = () => parseFloat(css.scrollPaddingTop) - 6 + (parseFloat(getComputedStyle(document.body).getPropertyValue("--mv")) || 0); // where reading starts: under the header, contents row and map strip
export const toast = (t) => (($("toast").textContent = t), ($("toast").hidden = false), clearTimeout(toast.t), (toast.t = setTimeout(() => ($("toast").hidden = true), 5e3)));
export const stamp = (root = document) => { // the shared parts a page carries once: D24 reactions (render.REACTS) and reason chips, copied into each card
  for (const r of all("[data-rx]", root)) r.replaceWith($("rx-" + r.dataset.rx).content.cloneNode(true));
  for (const c of all(".chips:empty", root)) c.append($("chips").content.cloneNode(true));
};
