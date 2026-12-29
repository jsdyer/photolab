import {films, cameras, sources, trip} from "./catalogue.mjs?v=coast";
import {money} from "./model.mjs";
import {reading, showCounter, keeperCost, gameSettings} from "./counter-model.mjs";

const el = id => document.getElementById(id);
const svgNS = "http://www.w3.org/2000/svg";
const heading = el("trip-title");
const copyField = el("copy-field");
const mark = el("wheel");
function redraw(node, name) {
  node.classList.remove(name);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  node.getBoundingClientRect();
  node.classList.add(name);
}

export function startTrip({price, apply}) {
  const config = gameSettings(cameras, films, trip);
  if (!config) return;
  const {camera, film, stops} = config;
  const photos = [];
  const missed = new Set();
  let state, stage;

  function pickStage(name, move = true) {
    stage = name;
    const guess = name === "guess";
    const shoot = name === "shoot";
    const result = name === "result";
    const refill = name === "pack";
    const done = name === "done";
    el("shoot").hidden = !shoot;
    el("guess").hidden = !guess;
    el("answer-details").hidden = !(result || done);
    el("after").hidden = !(result || done);
    el("packs").hidden = !refill;
    el("replay").hidden = shoot && !state.taken;
    el("trip-prompt").hidden = result || done;
    el("trip-prompt").textContent = "";
    el("load-pack").textContent = done ? "Play again" : "Pick a new pack";
    el("copied").textContent = "";
    copyField.hidden = true;
    el("evidence").href = done ? sources.film.url : sources.pack.url;
    el("evidence").textContent = done ? "Check film compatibility" : "Why the counter reads 2";
    el("counter-copy").textContent = result ? "Copy answer" : "Copy game";
    if (shoot) {
      heading.textContent = "Can you trust the dial?";
      el("trip-prompt").textContent = "Take " + film.shots + " shots across Canada on a fresh pack of modern 600 film.";
    } else if (guess) {
      heading.textContent = "How many shots are left?";
      el("trip-prompt").textContent = "You took " + state.taken + " photos. The counter started at " + trip.dial + " and now reads " + state.mark + ".";
    } else if (refill) {
      heading.textContent = "Which pack powers the camera?";
      el("trip-prompt").textContent = "The original Sun 660 needs a battery in its cartridge and the right film speed. Pick a direct fit.";
    }
    for (const [i,button] of photos.entries()) {
      button.disabled = !(result || done);
      if (button.disabled) {
        button.removeAttribute("aria-pressed");
        button.setAttribute("aria-label", "Photo " + (i + 1));
      } else {
        button.setAttribute("aria-pressed", String(!missed.has(i)));
        button.setAttribute("aria-label", "Keep " + stops[i][1]);
      }
    }
    if (result || done) {
      el("film-state").textContent = "Tap a print to drop it or keep it again.";
      cost();
    } else if (refill) {
      el("film-state").textContent = "Pack empty · Counter " + state.mark;
    } else if (shoot && !state.taken) {
      el("film-state").textContent = "Fresh pack · Counter " + state.mark;
    }
    if (move) {
      history.replaceState(null, "", result ? "#counter=answer" : "#counter=play");
      heading.focus({preventScroll: true});
      el("trip").scrollIntoView({block: "nearest"});
    }
  }

  function cost() {
    const totals = keeperCost(price(), film.shots, missed);
    el("trip-price").textContent = !totals ? "Check your pack price in the calculator." :
      money(totals.cents) + " CAD pack · " + totals.kept + " kept · " +
      (totals.kept ? money(totals.perKept) + " each" : "No keepers");
  }

  function preview(i, animate) {
    const [id, name] = stops[i];
    el("large-print").setAttribute("href", "./road-trip.svg#" + id);
    el("stop").textContent = name;
    if (animate) redraw(el("souvenir"), "fresh");
  }
  function expose(taken, animate = true) {
    state = reading(taken, film.shots, trip.dial);
    mark.textContent = state.mark;
    el("shot-label").textContent = taken + " printed";
    el("replay").hidden = !taken;
    el("fast").textContent = "Jump to " + film.shots;
    for (const [i,btn] of photos.entries()) {
      btn.classList.toggle("exposed", i < taken);
    }
    preview(taken ? taken - 1 : 0, animate);
    if (!taken) {
      el("stop").textContent = "First stop";
      return;
    }
    if (animate) redraw(mark, "turn");
    el("film-state").textContent = "Photo " + taken + " · " + stops[taken - 1][1] + " · Counter " + state.mark;
  }

  function answer(choice, move = true) {
    const match = choice === state.actual;
    heading.textContent = (match ? "Correct! " : "") + state.actual + " shots left";
    el("remaining").textContent = choice !== null && !match ? "You picked " + choice + "." : "";
    el("reason").textContent = "This dial counts from " + trip.dial + ". Today’s thicker sheets fit " + film.shots +
      " to a pack. When this counter reads " + state.mark + ", the pack is empty.";
    pickStage("result", move);
  }
  function snap(toEnd) {
    if (stage !== "shoot") return;
    expose(toEnd ? film.shots : state.taken + 1);
    if (!state.actual) pickStage("guess");
  }
  function reset(move = true, solved = false) {
    missed.clear();
    expose(solved ? film.shots : 0, false);
    if (solved) answer(null, move);
    else pickStage("shoot", move);
  }

  for (const [i,[id,name]] of stops.entries()) {
    const button = document.createElement("button");
    const picture = document.createElementNS(svgNS, "svg");
    const use = document.createElementNS(svgNS, "use");
    use.setAttribute("href", "./road-trip.svg#" + id);
    picture.setAttribute("viewBox", "0 0 100 100");
    picture.setAttribute("aria-hidden", "true");
    picture.append(use);
    button.append(picture);
    button.title = name;
    button.onclick = () => {
      if (missed.has(i)) missed.delete(i);
      else missed.add(i);
      button.setAttribute("aria-pressed", String(!missed.has(i)));
      preview(i, false);
      cost();
    };
    photos.push(button);
    el("snap-row").append(button);
  }
  for (const key of trip.options) {
    const button = document.createElement("button");
    button.textContent = films[key].name.replace("Polaroid ", "");
    button.onclick = () => {
      const match = camera.compatible.includes(key);
      heading.textContent = match ? "600 film powers the Sun 660" : "The Sun 660 takes 600 film";
      el("remaining").textContent = match ? "Correct!" : "You picked " + films[key].name + ".";
      el("reason").textContent = trip.notes[key];
      pickStage("done");
    };
    el("packs").append(button);
  }

  el("shutter").onclick = () => snap(false);
  el("fast").onclick = () => snap(true);
  ["zero", "one", "two"].forEach((id, i) => {el(id).onclick = () => answer(i);});
  el("load-pack").onclick = () => stage === "done" ? reset() : pickStage("pack");
  el("replay").onclick = () => reset();
  el("to-price").onclick = () => {
    apply(camera, price(), missed.size);
    el("price").focus({preventScroll:true});
    el("cost").scrollIntoView({block:"start"});
  };
  el("counter-copy").onclick = async () => {
    const url = new URL(stage === "result" ? "#counter=answer" : "#counter=play", location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      el("copied").textContent = "Link copied without your print choices or prices.";
    } catch {
      copyField.value = url;
      copyField.hidden = false;
      copyField.select();
    }
  };

  el("counter-anchor").hidden = false;
  function display() {
    const hash = location.hash;
    if (showCounter(hash)) {
      el("trip").hidden = false;
      reset(false,hash === "#counter=answer");
    } else if (byCamera(hash)) {
      el("trip").hidden = true;
    }
  }
  function byCamera(hash) {
    return cameras.some(c => c.id === hash.slice(1).split("/")[0]);
  }
  el("counter-anchor").onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!stage || el("trip").hidden) reset(false);
    el("trip").hidden = false;
    if (!showCounter(location.hash)) history.pushState(null, "", stage === "result" ? "#counter=answer" : "#counter=play");
    heading.focus({preventScroll:true});
    el("trip").scrollIntoView({block:"start"});
  };
  window.addEventListener("hashchange", display);
  display();
  return cost;
}
