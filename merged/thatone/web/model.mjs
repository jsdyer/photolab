export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const position = (x, y, r) => ({
  x: clamp((x - r.left) / r.width),
  y: clamp((y - r.top) / r.height),
});
export function properPoint(p) {
  return (
    p === null ||
    (p && [p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1))
  );
}
export function readChoice(d) {
  if (
    !d ||
    !properPoint(d.primary) ||
    !properPoint(d.backup) ||
    !Number.isInteger(d.qty) ||
    d.qty < 1 ||
    d.qty > 99 ||
    typeof d.note !== "string" ||
    d.note.length > 90 ||
    !["picking", "sold", "got"].includes(d.state)
  )
    throw Error("Invalid selection");
  const pair = (p) => (p ? { x: p.x, y: p.y } : null);
  return {
    primary: pair(d.primary),
    backup: pair(d.backup),
    qty: d.qty,
    note: d.note,
    state: d.state,
  };
}
export const fresh = () => ({
  primary: null,
  backup: null,
  qty: 1,
  note: "",
  state: "picking",
});
export function choose(d, slot, point) {
  return readChoice({ ...d, [slot]: point, state: "picking" });
}
export function invite(hash) {
  const m = /^#pick=(\d{13}-[a-f0-9]{32})\.([a-f0-9]{64})$/.exec(hash);
  return m ? { room: m[1], secret: m[2] } : null;
}
export function pickStatus(d) {
  if (d.state === "sold")
    return d.backup
      ? "First choice sold out. Look for B."
      : "First choice sold out. Tap a new choice.";
  if (d.state === "got") return "Got it. Your choice is confirmed.";
  if (!d.primary) return "Tap the item you want.";
  return (
    "Pick A × " +
    d.qty +
    (d.backup ? " · B is the backup." : " · Add a backup if you like.")
  );
}
