import { startTrip } from "./counter.mjs";
import { cameras, films, settings, sources, trip } from "./catalogue.mjs?v=coast";
import { byId, compare, matches, money, pricing, stateFromHash } from "./model.mjs";

const el = id => document.getElementById(id);
const val = id => el(id).value;
const set = (id, value) => { el(id).textContent = value; };
const fullName = camera => camera.brand + " " + camera.name;
const filmName = key => films[key].name;
const ordered = [...cameras].sort((a, b) => fullName(a).localeCompare(fullName(b), "en", {numeric:true}));
const stock = suffix => films[val("stock" + suffix)];
let refreshTrip;
let [a, b] = stateFromHash(location.hash, cameras, settings);

function populate(id, rows, chosen) {
  const field = el(id);
  field.replaceChildren(...rows.map(camera => new Option(fullName(camera), camera.id)));
  field.disabled = !rows.length;
  if (rows.includes(chosen)) field.value = chosen.id;
}

function referenceLinks(id, camera, film) {
  const field = el(id);
  field.replaceChildren();
  for (const key of new Set([...camera.refs, ...film.refs])) {
    const source = sources[key];
    const link = document.createElement("a");
    link.href = source.url;
    link.textContent = source.label + (/\.pdf|article_attachments/.test(source.url) ? " (PDF)" : "");
    if (field.childElementCount) field.append(" · ");
    field.append(link);
  }
  const note = document.createElement("a");
  note.href = "#notes";
  note.textContent = "Reviewed " + reviewed;
  field.append(" · ", note);
}

function makePhoto(id, film, scale) {
  const [w, h] = film.size;
  el(id).style.setProperty("--w", (w * scale) + "px");
  el(id).style.setProperty("--h", (h * scale) + "px");
}

function resetCosts(suffix) {
  const film = stock(suffix);
  el("price" + suffix).value = film.price;
  el("miss" + suffix).max = film.shots;
  el("miss" + suffix).value = Math.min(settings.missed, film.shots);
}

function chooseStock(camera, suffix, preferred) {
  const select = el("stock" + suffix);
  select.replaceChildren(...camera.compatible.map(key =>
    new Option(filmName(key) + " · " + films[key].shots + " shots", key)));
  if (camera.compatible.includes(preferred)) select.value = preferred;
  select.disabled = camera.compatible.length === 1;
  resetCosts(suffix);
}

function totals(suffix) {
  const { shots } = stock(suffix);
  const cost = pricing(val("price" + suffix), shots, val("miss" + suffix));
  for (const prefix of ["price", "miss"]) {
    const control = el(prefix + suffix);
    control.setAttribute("aria-invalid", String(!control.validity.valid || !control.value));
  }
  const strip = el("prints" + suffix);
  strip.replaceChildren();
  strip.hidden = !cost;
  for (let i = 0; cost && i < shots; i++) {
    const frame = document.createElement("span");
    if (i >= cost.kept) frame.className = "missed";
    strip.append(frame);
  }
  if (!cost) {
    set("math" + suffix, "Enter $0–99,999.99 and 0–" + shots + " whole missed shots.");
    set("keeper" + suffix, "—");
    set("unit" + suffix, "Check entries");
  } else {
    set("math" + suffix, cost.kept + " of " + shots + " kept · " + money(cost.perShot) + " per shot");
    set("keeper" + suffix, cost.kept ? money(cost.perKept) : "—");
    set("unit" + suffix, cost.kept ? "per keeper" : "No prints kept");
  }
  return cost;
}

function calculate() {
  const left = totals("");
  const right = totals("2");
  const comparison = compare(left, right);
  el("keeper-chart").hidden = !comparison;
  if (comparison) {
    const largest = Math.max(left.perKept, right.perKept);
    for (const [id, camera, film, amount] of [
      ["a", a, stock(""), left.perKept],
      ["b", b, stock("2"), right.perKept],
    ]) {
      set("film-" + id, camera.name + " · " + film.name);
      set("amount-" + id, money(amount));
      el("bar-" + id).style.width = (largest ? 100 * amount / largest : 0) + "%";
    }
  }
  let text = "Keep at least one print on each side to compare costs.";
  if (comparison) {
    const model = comparison.cheaper === "a" ? a : b;
    const label = comparison.cheaper === "a" ? "first" : "second";
    text = comparison.cheaper
      ? (a.id === b.id ? "The " + label + " option" : model.name) + " saves " + money(comparison.saving) + " per keeper."
      : "These costs are within half a cent per keeper.";
  }
  set("saving", text);
  refreshTrip?.();
}

function compareCards() {
  if (!a) return;
  for (const [id, film] of [["1", stock("")], ["2", stock("2")]]) {
    makePhoto("picture" + id, film, 1);
    set("caption" + id, film.name + " · " + film.size.join(" × ") + " mm");
  }
  el("pair-link").href = "#" + a.id + "/" + b.id;
  set("compare-power", fullName(b) + " · " + b.power + ". " + b.tip);
  referenceLinks("proof2", b, stock("2"));
  calculate();
}

function showResult() {
  const picker = el("model");
  el("advance").hidden = picker.length < 2;
  set("position", "Camera " + (picker.selectedIndex + 1) + " of " + picker.length);
  el("result").hidden = !a;
  el("empty").hidden = !!a;
  el("cost").hidden = !a;
  el("compare-anchor").hidden = !a;
  if (!a) return refreshTrip?.();
  const primary = stock("");
  const total = matches(ordered, "", val("stock")).length;
  set("compatible", "Browse " + total + (total === 1 ? " camera" : " cameras") + " for " + primary.name);
  el("compatible").hidden = total < 2;
  const alternatives = a.compatible.filter(key => key !== val("stock"));
  set("name", fullName(a));
  set("film", primary.name);
  set("power", a.power);
  el("also").hidden = !alternatives.length;
  set("also", "Also takes " + alternatives.map(filmName).join(" and "));
  set("tip", a.tip);
  set("size", primary.size.join(" × ") + " mm image");
  set("frames", primary.shots + " shots per pack");
  makePhoto("preview", primary, 1.4);
  referenceLinks("proof", a, primary);
  el("model-link").href = "#" + a.id;
  set("first", fullName(a));
  compareCards();
}

function search(force = false, typing = false) {
  const rows = matches(ordered, val("search"), val("format"));
  set("count", rows.length + (rows.length === 1 ? " match" : " matches"));
  populate("model", rows, typing && val("search").trim() ? rows[0] : a);
  const next = byId(rows, val("model"));
  const chosen = next?.compatible.includes(val("format")) ? val("format") : undefined;
  if (next && (force || next !== a || (chosen && val("stock") !== chosen))) {
    chooseStock(next, "", chosen);
  }
  a = next;
  showResult();
}

function pick(camera) {
  a = camera;
  el("format").value = "";
  el("search").value = "";
  search(true);
}

for (const key of Object.keys(films)) el("format").add(new Option(filmName(key), key));
el("search").addEventListener("input", () => search(false, true));
el("format").addEventListener("change", () => search());
// Stay within the current search and film filter. Keep an edited cartridge
// price and missed-shot count while stepping between bodies on the same film.
function move(step) {
  const picker = el("model");
  if (picker.length < 2) return;
  const currentFilm = val("stock");
  const price = val("price");
  const misses = val("miss");
  picker.selectedIndex = (picker.selectedIndex + step + picker.length) % picker.length;
  a = byId(cameras, picker.value);
  chooseStock(a, "", val("format") || currentFilm);
  if (val("stock") === currentFilm) {
    el("price").value = price;
    el("miss").value = misses;
  }
  showResult();
}

el("earlier").addEventListener("click", () => move(-1));
el("later").addEventListener("click", () => move(1));
el("compatible").addEventListener("click", () => {
  el("search").value = "";
  el("format").value = val("stock");
  search();
  el("model").focus();
});

el("model").addEventListener("change", () => {
  a = byId(cameras, val("model"));
  chooseStock(a, "", val("format"));
  showResult();
});
el("second").addEventListener("change", () => {
  b = byId(cameras, val("second"));
  chooseStock(b, "2");
  compareCards();
});
for (const suffix of ["", "2"]) {
  el("stock" + suffix).addEventListener("change", () => {
    resetCosts(suffix);
    showResult();
  });
  for (const id of ["price", "miss"]) el(id + suffix).addEventListener("input", calculate);
}
el("restore").addEventListener("click", () => {
  resetCosts("");
  resetCosts("2");
  calculate();
});
el("reset").addEventListener("click", () => {
  el("format").value = "";
  el("search").value = "";
  search();
  el("search").focus();
});
for (const button of document.querySelectorAll("[data-pick]")) {
  button.addEventListener("click", () => pick(byId(cameras, button.dataset.pick)));
}
el("print").addEventListener("click", () => window.print());

function openLink() {
  const [primary, secondary] = stateFromHash(location.hash, cameras, settings);
  b = secondary;
  populate("second", ordered, b);
  chooseStock(b, "2");
  pick(primary);
}

window.addEventListener("hashchange", () => {
  if (!byId(cameras, location.hash.slice(1).split("/")[0])) return;
  const wanted = "#" + a?.id + (location.hash.includes("/") ? "/" + b.id : "");
  if (wanted !== location.hash) openLink();
  el(location.hash.includes("/") ? "cost" : "lookup").scrollIntoView();
});
const reviewed = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "long", timeZone: "UTC",
}).format(new Date(settings.reviewed));
set("reviewed", cameras.length + " entries · " + Object.keys(films).length + " film formats · Reviewed " + reviewed);
openLink();
el("lookup").hidden = false;
el("boot").hidden = true;
if (location.hash.includes("/") && byId(cameras, location.hash.slice(1).split("/")[0])) {
  el("cost").scrollIntoView();
}

// The game only changes the comparison when the visitor selects Edit costs.
refreshTrip = startTrip({
  price: () => a?.id === trip.camera ? val("price") : String(films[trip.film].price),
  apply(camera, price, misses) {
    pick(camera);
    el("price").value = price;
    el("miss").value = misses;
    calculate();
  }
});
