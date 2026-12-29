import {byId, pricing} from "./model.mjs";

export function showCounter(hash) {
  return !hash || hash === "#counter=play" || hash === "#counter=answer";
}

// The dial is part of the camera body. Pack capacity comes from the selected stock.
export function reading(taken, shots, dial) {
  if (![taken, shots, dial].every(Number.isSafeInteger) ||
      shots < 1 || taken < 0 || taken > shots || dial < shots) return null;
  return {mark: dial - taken, actual: shots - taken, taken};
}
export function gameSettings(cameras, films, trip) {
  const camera = byId(cameras, trip.camera);
  const film = films[trip.film];
  if (!camera || !film || !camera.compatible.includes(trip.film) ||
      !reading(0, film.shots, trip.dial) || trip.stops.length < film.shots ||
      !trip.options.every(k => films[k] && trip.notes[k]) ||
      !trip.options.includes(trip.film)) return null;
  return {camera, film, stops: trip.stops.slice(0,film.shots)};
}
export function keeperCost(price, shots, discards) {
  if (![...discards].every(i => Number.isInteger(i) && i >= 0 && i < shots)) return null;
  return pricing(price, shots, String(discards.size));
}
