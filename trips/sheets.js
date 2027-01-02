// The two sheets: say more (Note for planners…, "say more…", an answer in his own words: in place, not a prompt) and approve
// (the OK with a question still open: answer it here or approve).
import { $, trip } from "./dom.js";
import { toPack } from "./item.js";
import { approve, queue, send } from "./outbox.js";
import { due } from "./pack.js";

const sheet = $("sheet"), src = sheet.querySelector(".src"), note = src.textContent, field = $("say"); // field: his words
sheet.onclose = () => {
  const what = sheet.dataset.what, say = field.value.trim().replace(/"/g, "'");
  if (sheet.returnValue !== "send" || !say) return;
  queue("comment", what, `"${sheet.dataset.anchor || ""}${say}"`), (field.value = "");
  what === trip && send();
};
export const named = (x) => { const t = x.querySelector(":scope>h2, .ti b, h3, .oc b").textContent.trim().split(/ · |, |; /)[0].replace(/^if [^:]+: /, "Plan B: "); return t.length > 60 ? t.split(": ")[0] : t; }; // a card's own name, never its whole face (time, number, badges)
export const ask = (what, title, anchor = "") => (Object.assign(sheet.dataset, { what, anchor }), (sheet.querySelector("h4").textContent = title), (sheet.returnValue = ""), (src.textContent = note + (due ? ` ${due} are still due today: book them from the pack, they won't wait for the revision.` : "")), (field.placeholder = anchor.startsWith("@ask-") ? "Your answer, in your own words" : "e.g. too much driving on one day"), sheet.showModal(), field.focus());
export function okSheet(q) { // the approve sheet: the open question with its own answers; Not yet just closes
  const d = $("okq"), ach = q.querySelector(".ach").cloneNode(true), old = d.querySelector(".ach");
  ach.querySelectorAll("a, [data-q='']").forEach((x) => x.remove()), ach.querySelectorAll("button").forEach((b) => (b.type = "button"));
  d.querySelector(".src").textContent = `"${q.querySelector(".aq").firstChild.textContent.trim()}" is still open: ${q.dataset.why || "agents plan around it until you answer."} Answer it here, or approve and agents go with the ✓ one.`;
  old ? old.replaceWith(ach) : d.querySelector(".src").after(ach);
  (d.dataset.key = q.dataset.key), (d.returnValue = ""), d.showModal();
}
$("okq") && ($("okq").onclose = () => $("okq").returnValue === "yes" && (toPack(), approve()));
