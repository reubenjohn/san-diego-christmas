// The forecast on the phone: a page opened days after its build shows today's weather. One request to Open-Meteo, for the
// area of each day the forecast covers and of an outdoor stop far from it (data-wx on the FAQ's list: 2 decimals, a day at home the city's; sorted, so not even
// the order of the days) and nothing else about the trip. Offline, refused or slower than 4 s: the built forecast stays, with its date. What the
// rules made of the weather (the FAQ's Plan B, a day that turns wet) changes only when the site is built again; the Now card's Plan B and a heads-up for a day now dry follow this one. Never while printing (tools/pdf.sh).
import { $, all, clock } from "./dom.js";
import { draw } from "./now.js";

const box = document.querySelector(".wx");
async function forecast([icons, spots]) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${spots.map(([lat]) => lat)}&longitude=${spots.map(([, lon]) => lon)}&timezone=auto&forecast_days=16&temperature_unit=fahrenheit&hourly=weather_code,temperature_2m,precipitation_probability`, { referrerPolicy: "no-referrer", signal: AbortSignal.timeout(4e3) });
  [await r.json()].flat().forEach(({ hourly: h }, k) => spots[k][2].forEach((whose) => { // one place: an object, more: a list in the order asked
    const [from, to = from, key] = whose.split("/"), on = h.time.flatMap((x, i) => (from <= x.slice(0, from.length) && x.slice(0, from.length) <= to ? i : [])); // weather.points: a day, or an outdoor stop's hours
    const of = (name, f = Math.max) => Math.round(f(...on.map((i) => h[name][i] ?? NaN))), hi = of("temperature_2m"), lo = of("temperature_2m", Math.min), wet = of("precipitation_probability"), row = box.querySelector(`[href="#d-${from}"]`);
    if (!(hi + wet >= -99) || !(key || row)) return; // none of its hours (-Infinity) or only some (NaN: the forecast's last day may stop at 1 AM): the built one stays
    const sky = `${icons.find(([top]) => of("weather_code") <= top)[1]} ${hi}°${lo < hi ? `/${lo}°` : ""} `, rain = wet + "%";
    for (const x of all(key ? `[data-item="${key}"] .weather` : `[id="d-${from}"]>.badges>.weather`)) x.textContent = `${sky}· ${rain} rain`; // the stop's in the day and on its own page
    if (row) row.lastChild.textContent = ` ${sky}${rain} 💧`;
    $("wxf").textContent = "Forecast from " + new Date(clock()).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }));
  draw();
}
box && !location.search.startsWith("?print") && forecast(JSON.parse(box.dataset.wx)).catch(() => {});
