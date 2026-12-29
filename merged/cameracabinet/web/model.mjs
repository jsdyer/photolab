export function normalize(input) {
  return input.toLowerCase().normalize("NFKD").replaceAll("+", "plus").replace(/[^a-z0-9]/g, "");
}

// Require matches within a model name or alias. Avoid inferring film compatibility
// from a number in the battery specification or the film family.
export function matches(records, query, format = "") {
  const term = normalize(query);
  if (!term && query.trim()) return [];
  const choices = [];
  for (const camera of records) {
    if (format && !camera.compatible.includes(format)) continue;
    const names = [camera.name, ...(camera.aliases || [])].flatMap(name =>
      [camera.brand + name, camera.brand + name.replace(/^instax /, ""), name].map(normalize));
    const rank = names.includes(term) ? 0 : names.some(name => name.startsWith(term)) ? 1 : 2;
    if (rank < 2 || names.some(name => name.includes(term))) choices.push({camera, rank});
  }
  return choices.sort((a, b) => a.rank - b.rank).map(x => x.camera);
}

export function pricing(price, shots, missed) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(price) || !/^\d+$/.test(missed)) return null;
  const cents = Math.round(Number(price) * 100);
  const lost = Number(missed);
  if (!Number.isSafeInteger(cents) || cents > 9999999 || !Number.isSafeInteger(shots)
      || shots < 1 || lost > shots) return null;
  const kept = shots - lost;
  return { cents, kept, perShot: cents / shots, perKept: kept ? cents / kept : null };
}

const cad = new Intl.NumberFormat("en-CA", {style: "currency", currency: "CAD"});
export function money(cents) {
  return cad.format(cents / 100);
}

export function compare(a, b) {
  if (a?.perKept == null || b?.perKept == null) return null;
  const delta = a.perKept - b.perKept;
  return {saving: Math.abs(delta), cheaper: Math.abs(delta) < .5 ? null : delta < 0 ? "a" : "b"};
}

export function byId(records, id) {
  return records.find(record => record.id === id);
}

export function stateFromHash(hash, records, settings) {
  const [a, b] = hash.replace(/^#/, "").split("/");
  return [byId(records, a) || byId(records, settings.first),
          byId(records, b) || byId(records, settings.second)];
}
