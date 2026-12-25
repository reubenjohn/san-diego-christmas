// Tasks (render.tasks): done or booked = his latest tap not yet in a rebuilt page, else the page's; the bookings count, the next to book, what is due today.
import { $, all, go, links, today } from "./dom.js";
import { disclose } from "./kit.js";

const base = go.lastChild.textContent; // the primary's subtitle as built
export let due = ""; // what is due today, said by the concern sheet
const usd = (a, b) => "$" + [...new Set([a, b])].map((x) => x.toLocaleString("en-US")).join("–$");
export const spend = (rows) => usd(...["lo", "hi"].map((k) => rows.reduce((s, i) => s + +i.dataset[k], 0))); // the price range of some pack rows
export function pack(tap) { // tap: his booked/unbook taps not yet in a rebuilt page; returns the primary's subtitle (render: the trip's health line)
  const its = all(".bi");
  for (const i of its) {
    const e = tap.filter((x) => x.arg === i.dataset.ref).pop(), on = e ? e.verb === "booked" : i.dataset.booked === "1", rb = i.querySelector(".rb");
    all(`.tk[data-ref="${CSS.escape(i.dataset.ref)}"]`).forEach((b) => b.classList.toggle("done", on)); // its item page's task says the same
    i.matches(".task") || all(`[data-item="${CSS.escape(i.dataset.ref)}"]`).forEach((x) => x.classList.toggle("bkd", on)); // booked: its passed book-by is no alarm
    i.classList.toggle("done", on), rb && (rb.textContent = i.matches(".task") ? (on ? "✓ Done · undo" : "Mark done") : on ? "✓ Booked · undo" : "Mark booked"); // a plan check has no button
  }
  const bk = its.filter((i) => !i.matches(".task")), done = bk.filter((i) => i.classList.contains("done")), left = bk.filter((i) => !i.classList.contains("done"));
  if (!all(".bi.open").length && left[0]?.querySelector(".dh")) disclose(left[0], true); // the next one to book opens
  due = left.filter((i) => i.dataset.by && i.dataset.by <= today).map((i) => i.dataset.todo).join(", "); // what is due today (book now), said by the concern sheet
  $("bl").textContent = `${go.dataset.do === "book" ? "✓ Approved · " : ""}${done.length} of ${bk.length} booked`, (links.find((l) => l.hash === "#tasks").lastChild.textContent = `${done.length}/${bk.length}`);
  return base;
}
