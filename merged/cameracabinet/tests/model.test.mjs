import test from "node:test";
import assert from "node:assert/strict";
import { cameras, films, settings, sources } from "../web/catalogue.mjs";
import { matches, compare, pricing, money, byId, stateFromHash } from "../web/model.mjs";

test("every entry has usable metadata, sources, unique ID and known cartridge", () => {
  assert.equal(new Set(cameras.map(c => c.id)).size, cameras.length);
  assert.ok(byId(cameras, settings.first));
  assert.ok(byId(cameras, settings.second));
  assert.match(settings.reviewed, /^\d{4}-\d{2}-\d{2}$/);
  for (const camera of cameras) {
    assert.match(camera.id, /^[a-z][a-z0-9-]*$/);
    assert.ok(camera.name && camera.brand && camera.tip && camera.power);
    assert.ok(camera.compatible.length && camera.refs.length);
    for (const key of camera.compatible) {
      const film = films[key];
      assert.ok(film?.name && film.refs.length);
      assert.ok(pricing(String(film.price), film.shots, String(settings.missed)));
      assert.equal(film.size.length, 2);
      assert.ok(film.size.every(mm => Number.isFinite(mm) && mm > 0));
      for (const k of [...camera.refs, ...film.refs]) {
        assert.ok(sources[k].label);
        const link = new URL(sources[k].url);
        assert.equal(link.protocol, "https:");
        assert.match(link.hostname, /(^|\.)(instax|polaroid|fujifilm)\.com$/);
      }
    }
  }
});

test("prioritize exact model numbers even when another camera mentions this format", () => {
  const sorted = [...cameras].sort((a,b) => a.name.localeCompare(b.name));
  for (const [query, id] of [["Sun660", "sun-660"], ["sX70","sx-70"], ["Fujifilm Mini12","mini-12"],
    ["Now Plus Gen 3","now-plus-3"], ["lm 630","lightmixer-630"], ["SQ 40","sq-40"]]) {
    assert.equal(matches(sorted, query)[0].id, id);
  }
  assert.deepEqual(matches(cameras, "Spectra"), []);
  assert.deepEqual(matches(cameras, "%%"), []);
  assert.equal(matches(cameras, "").length, cameras.length);
});

test("film search includes secondary direct fits but excludes adapted cameras", () => {
  assert.equal(matches(cameras, "Sun 660", "itype").length, 0);
  assert.equal(matches(cameras, "SX-70", "p600").length, 0);
  assert.equal(matches(cameras, "SLR 680", "p600").length, 1);
  assert.equal(matches(cameras, "I-2", "sx70")[0].id, "i-2");
  assert.equal(matches(cameras, "mini 12", "wide").length, 0);
  assert.equal(matches(cameras, "Go 2", "go")[0].id, "go-2");
});

test("power and capacity depend on specific models and formats", () => {
  for (const [id, spec] of [["mini-70", "CR2"], ["mini-12","LR6"], ["mini-90","NP-45A"],
    ["mini-99","NP-70S"], ["wide-400","4 × AA"], ["sun-660","film pack"]]) {
    assert.ok(byId(cameras,id).power.includes(spec));
  }
  assert.equal(films.mini.shots,10);
  assert.equal(films.p600.shots,8);
});

test("use unrounded product cost, round at display and handle no keepers", () => {
  const first = pricing("24", 8, "1");
  const second = pricing("12", 10, "1");
  assert.equal(money(first.perKept), "$3.43");
  assert.equal(money(compare(first,second).saving), "$2.10");
  assert.equal(compare(first,second).cheaper,"b");
  assert.equal(compare(first,first).cheaper,null);
  assert.equal(money(pricing("25",10,"2").perKept), "$3.13");
  assert.equal(pricing("0.00",10,"0").perKept,0);
  assert.equal(pricing("30",10,"10").perKept,null);
  assert.equal(compare(first,pricing("30",10,"10")),null);
  assert.equal(compare(undefined,null),null);
});

test("reject malformed prices, negative and impossible frame counts", () => {
  for (const value of ["", "5.001", "-1", "1e6", "Infinity", "100000.00"]) {
    assert.equal(pricing(value, 8, "0"),null);
  }
  for (const missed of ["", "-2", "1.2", "9"]) assert.equal(pricing("2",8,missed),null);
  assert.equal(pricing("2",0,"0"),null);
});

test("new entries are found automatically and safe links recover from missing IDs", () => {
  const extra = {...cameras[0], id:"new-model",name:"Test Device 1234", aliases:["Sample / demo"]};
  const db = [...cameras,extra];
  assert.deepEqual(matches(db, "sample demo"), [extra]);
  const [primary,secondary] = stateFromHash("#new-model/mini-12",db,settings);
  assert.equal(primary,extra);
  assert.equal(secondary.id,"mini-12");
  assert.equal(stateFromHash("#evil/sun-660",db,settings)[0].id,settings.first);
});
