import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {cameras, films, sources, trip} from "../web/catalogue.mjs";
import {gameSettings, reading, showCounter, keeperCost} from "../web/counter-model.mjs";
import {money} from "../web/model.mjs";

test("the Sun 660 dial counts down to two while a fresh 600 cartridge counts down to zero", () => {
  const {camera, film, stops} = gameSettings(cameras, films, trip);
  assert.equal(camera.id, "sun-660");
  assert.equal(film.shots, 8);
  const labels = new Set(stops.map(s => s[0]));
  assert.equal(labels.size, film.shots);
  const art = readFileSync(new URL("../web/road-trip.svg", import.meta.url),"utf8");
  for (const id of labels) assert.ok(art.includes('id="' + id + '"'));
  for (let i = 0; i <= film.shots; i++) {
    assert.deepEqual(reading(i, film.shots, trip.dial), {mark: 10 - i, actual: 8 - i, taken: i});
  }
  assert.deepEqual(trip.options.filter(key => camera.compatible.includes(key)), ["p600"]);
  assert.match(sources.pack.url, /115012554988/);
  assert.match(sources.film.url, /115012394347/);
});

test("invalid exposures and incomplete trips are rejected, surplus scenes respect capacity", () => {
  for (const count of [-1, 2.2, 9, NaN, "1"]) assert.equal(reading(count, 8, 10),null);
  for (const change of [{camera: "mini-12"}, {dial: 5}, {stops: []}, {film: "missing"},
                        {options: ["itype"]}, {options: ["p600", "missing"]}]) {
    assert.equal(gameSettings(cameras,films,{...trip,...change}), null);
  }
  const extra = {...trip, stops: [...trip.stops, ["extra","Extra stop"]]};
  assert.deepEqual(gameSettings(cameras, films, extra).stops, trip.stops);
  const bigger = {...films, p600: {...films.p600, shots: 9}};
  assert.equal(gameSettings(cameras, bigger, extra).stops.length, 9);
  assert.equal(reading(9, 9, trip.dial).mark, 1);
});

test("print choices reuse the calculator, including zero keepers and invalid prices", () => {
  const missed = new Set([5,5]);
  assert.equal(money(keeperCost("24",8,missed).perKept), "$3.43");
  assert.equal(keeperCost("0",8,missed).perKept,0);
  assert.equal(keeperCost("0.123",8,missed), null);
  assert.equal(keeperCost("24",8,new Set([8])), null);
  assert.equal(keeperCost("24",8,new Set([0,1,2,3,4,5,6,7])).perKept, null);
});

test("only a fresh visit and the two game links surface the game at load", () => {
  for (const route of ["", "#counter=play", "#counter=answer"]) assert.equal(showCounter(route),true);
  for (const route of ["#counter=unknown","#mini-99/sq-6","#i-2","#notes"]) assert.equal(showCounter(route),false);
});
