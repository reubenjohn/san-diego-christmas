// Freshness (owner Dec 18, DECISIONS D35): every checked fact is aged here, at view time, so a page built days ago still
// tells the truth. A fact carries data-f="<its check, epoch minutes><kind letter>" (build.fresh); the body carries the
// limits, hours by kind (data-fresh="a24 p72 h168 r720 s4320", build.FRESH, the one table). Adds "checked Dec 15" where
// the build left the date out; past its limit, a quiet ⏱ that says when (D27, P4: never red, never an alarm).
// Returns how many facts may be outdated (an item page's copy of a booking's status is not counted twice).
export function freshen(doc, now) {
  const lim = Object.fromEntries((doc.body.dataset.fresh || "").split(" ").filter(Boolean).map((x) => [x[0], +x.slice(1)]));
  let n = 0;
  for (const e of doc.querySelectorAll("[data-f]")) {
    const [, m, k] = /^(\d+)([a-z])$/.exec(e.dataset.f) || [];
    if (!m) continue;
    const at = new Date(m * 6e4), h = (now - at) / 36e5, d = at.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });
    if (e.dataset.s) e.dataset.s += " · checked " + d; // a ✓ with a tip says it on tap
    else if (!e.textContent.includes("checked")) e.append(" · checked " + d);
    if (!(h > lim[k])) continue;
    n += !e.closest(".bst");
    if (e.querySelector(".fz")) continue;
    const tip = `checked ${d} · ${h < 48 ? Math.floor(h) + " h" : Math.floor(h / 24) + " days"} ago · may have changed`;
    e.append(Object.assign(doc.createElement("i"), { className: "fz", title: tip, ariaLabel: tip, textContent: "⏱" }));
  }
  return n;
}
