// The clock on a trip's page: the Now card (proposal §10: what is on now, what is next and the way there, then the rest of
// the day) and the header's primary for the trip's stage. The card holds copies of the plan's own lines (render.step),
// picked by the clock where the trip is: right on every day of the trip however old the page is, and ride by ride in a
// park. A day lasts until its last line ends: past midnight on the way home it is still that day. view.js draws it all
// again every minute and when the phone comes back to the page.
import { $, all, clock, days, go } from "./dom.js";

const card = $("now"), lines = all("section.day .steps>[data-at]"), dayOf = (x) => x?.closest(".day");
const put = (box, xs) => box.replaceChildren(...xs.map((x) => Object.assign(x.cloneNode(true), { id: "" }))); // the plan's line keeps the id: links go there
export function draw() {
  if (!card) return; // a catalog
  const t = clock(), on = lines.filter((x) => x.dataset.at <= t && t < x.dataset.end); // two when they split up
  const date = dayOf(on[0])?.dataset.day || t.slice(0, 10), i = days.findIndex((d) => d.dataset.day >= date), day = days[i];
  const wet = (d) => all(".weather", d).some((x) => x.textContent.match(/(\d+)% rain/)?.[1] >= +card.dataset.wet); // by the forecast on the page now (wx.js), not the build's, there or at a far stop
  const old = $("tasks")?.querySelector(".tg:last-of-type>.dh+.dp"); // the Done fold
  const later = t <= days.at(-1)?.dataset.day + "T24:00" && $("tg-could-still-do-another-day"); // until the trip is over
  for (const x of all("#tasks .bi:not(.over)")) if (x.dataset.end <= t) { // its time is over: one that can move waits there (views.tasks later), the rest is filed with what is done, still there to mark done
    if (!later || !("later" in x.dataset) || x.matches(".done")) x.classList.add("over"), (old || x.parentElement).append(x);
    else if (x.parentElement !== later) later.append(x);
  }
  for (const x of all("#tg-could-still-do-another-day>.bi")) x.hidden = x.dataset.end > t; // a stop that can move (views.moves): from when it is over
  if (old?.querySelector(".over:not(.done)")) old.previousElementSibling.textContent = `Done or past · ${old.children.length}`;
  for (const g of all("#tasks .tg[id]>h3")) {
    const n = all(":scope>.bi:not([hidden])", g.parentElement).length, say = (e) => e && (e.textContent = e.textContent.replace(/\d+$/, n));
    say(g), all(`a[href="#${g.parentElement.id}"]`).forEach((a) => (say(a.querySelector("small, .n")), (a.hidden = !n))), (g.parentElement.hidden = !n);
  }
  for (const x of all(".need, .undo [data-end]")) x.hidden = x.dataset.end <= t || (/^Heads-up: \w+ looks wet/.test(x.textContent) && !wet($("d-" + x.dataset.end.slice(0, 10)))); // a wet day's heads-up (it ends with its day) when that day is dry now; too late to matter (views.over): its stop has begun, its deadline has passed or its day is over
  const asks = all("#needs .need:not([hidden])").length;
  for (const x of all(".nc")) (x.textContent = asks), (x.closest("section, a").hidden = !asks); // its section, its contents entry, the header's
  go.parentElement.dataset.stage = !day ? "after" : date < days[0].dataset.day ? "before" : "during"; // C1 (views.stage) on the day he looks, not the build day; view.css shows its primary
  card.hidden = day?.dataset.day !== date;
  if (!day) return;
  $("today").href = "#" + day.id; // on a day between the plan's: the next one
  $("today").lastChild.textContent = `Day ${i + 1} of ${days.length} · ${day.querySelector(".t").textContent || day.dataset.label}`;
  if (card.hidden) return;
  const [title, badges, , now, then, next, fold, due, whole] = card.children;
  const ahead = lines.filter((x) => x.dataset.at > t), to = dayOf(ahead[0]), rest = ahead.filter((x) => dayOf(x) === to); // of one day: today's, else the next one's
  const shown = on.length || !to ? day : to; // today's stops over: the next day's weather and Plan B
  const ride = rest.splice(0, rest.findIndex((x) => x.matches(".step")) + 1 || rest.length); // the way there and the stop
  title.textContent = `${shown !== day ? "Up next" : t.startsWith(date) ? "Today" : "Tonight"} · ${shown.dataset.label}`;
  const { at, go: own } = ride[0]?.dataset ?? {}, min = (new Date(own ?? at) - new Date(t)) / 6e4, how = own || ride[0]?.matches(".leg") ? "leave" : "starts"; // a countdown for the last hour (before that the line's own clock time says more): to a stop's own Leave by, never to the start of a stop he leaves for earlier
  then.textContent = to !== shown ? `Next · ${to?.dataset.label}` : min > 60 || min <= 0 ? "Next" : `Next · ${how} in ${min} min`;
  put(badges, all(":scope>.badges>:is(.weather,.sun)", shown).concat($("wxf") || [], wet(shown) ? all(".standby.rain", shown).filter((x) => !(x.dataset.end <= t)) : [])), put(now, on), put(next, ride), put(fold.querySelector(".steps"), to === day ? rest : []);
  const [todo, ...more] = all(`#tasks .bi:not(.done, [data-by=""], [data-ref$="/leave"])`).filter((x) => x.dataset.end > t && (x.dataset.by === date || x.dataset.end.startsWith(date))); // its date, or, still undone, the last day it can matter; all of them stay in Tasks
  due.textContent = todo ? `Due today: ${todo.dataset.todo}${more.length ? ` · ${more.length} more` : ""}\u00a0›` : "";
  whole.href = "#" + shown.id;
}
