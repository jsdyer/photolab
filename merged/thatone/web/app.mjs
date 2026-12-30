import { config } from "./config.mjs";
import {
  fresh,
  readChoice,
  choose,
  clamp,
  position,
  invite,
  pickStatus,
} from "./model.mjs";
import { connect, invitation } from "./live.mjs";
const $ = (id) => document.getElementById(id),
  shelf = $("shelf"),
  ctx = shelf.getContext("2d");
const make = () => document.createElement("canvas");
let image = make(),
  slot = "primary",
  d = fresh(),
  focus = null,
  session = null,
  epoch = 0,
  paired = false,
  role = null,
  busy = false,
  typing;
const hint = (s) => ($("net").textContent = s);
const token = invite(location.hash);
if (token) {
  history.replaceState(null, "", location.pathname);
  $("invitation").hidden = false;
}
$("cancel").onclick = () => {
  $("invitation").hidden = true;
};
const ink = "#281654",
  cream = "#fff4cd";
function rect(c, x, y, w, h, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function text(c, s, x, y, sz, color = ink) {
  c.fillStyle = color;
  c.font = "bold " + sz + "px Arial";
  c.textAlign = "center";
  c.fillText(s, x, y);
}
function sample() {
  const src = make();
  src.width = 1152;
  src.height = 824;
  const c = src.getContext("2d");
  rect(c, 0, 0, 1152, 824, 0, "#ffb878");
  for (let row = 0; row < 2; row++) {
    const y = 412 * row;
    rect(c, 0, y, 1152, 60, 0, "#ed8e60");
    for (let j = 0; j < 12; j++) rect(c, j * 103, y, 6, 350, 3, "#f1a568");
    rect(c, 0, y + 340, 1152, 72, 0, "#8b4839");
    rect(c, 0, y + 340, 1152, 50, 0, "#d5764d");
  }
  config.jars.slice(0, 6).forEach(([name, fill, accent], i) => {
    const x = 205 + (i % 3) * 371,
      y = 412 * Math.floor(i / 3);
    c.save();
    c.translate(x, y);
    rect(c, -95, 294, 255, 47, 24, "#d6844d");
    rect(c, -103, 86, 206, 249, 42, ink);
    rect(c, -98, 90, 196, 239, 36, cream);
    rect(c, -94, 111, 188, 214, 33, fill);
    rect(c, -81, 122, 14, 172, 7, "#ffffff74");
    rect(c, 76, 128, 10, 164, 5, "#00000021");
    rect(c, -97, 58, 194, 46, 14, ink);
    rect(c, -92, 63, 184, 36, 10, accent);
    for (let j = -78; j < 90; j += 15) rect(c, j, 67, 5, 28, 2, "#ffffff47");
    rect(c, -97, 166, 194, 115, 8, cream);
    c.fillStyle = accent;
    c.beginPath();
    c.arc(0, 170, 27, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = fill;
    c.beginPath();
    c.arc(0, 173, 15, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#4b8054";
    c.beginPath();
    c.ellipse(5, 152, 14, 6, -0.43, 0, Math.PI * 2);
    c.fill();
    text(c, name, 0, 236, 42, accent);
    text(c, "GARDEN  •  250 g", 0, 261, 14, accent);
    rect(c, -51, 347, 102, 35, 4, "#ffefd9");
    text(c, "$" + (3 + (i % 3)) + ".49", 0, 373, 23);
    c.restore();
  });
  setPhoto(src, true);
  d = {
    ...fresh(),
    primary: { x: 0.5, y: 0.28 },
    backup: { x: 0.824, y: 0.74 },
    qty: 2,
  };
  render();
}
function setPhoto(src, isSample) {
  image = src;
  shelf.width = src.width;
  shelf.height = src.height;
  shelf.style.width = "min(100%, " + (72 * src.width) / src.height + "vh)";
  d = fresh();
  slot = "primary";
  focus = null;
  $("caption").textContent = isSample
    ? "Practice shelf"
    : role === "guest"
      ? "Shared photo"
      : "Your photo";
  render();
}
function draw(c, keyboard = false) {
  const w = image.width,
    h = image.height,
    unit = Math.min(w, h) / 750;
  c.drawImage(image, 0, 0);
  for (const key of ["backup", "primary"]) {
    const p = d[key];
    if (!p) continue;
    const a = key === "primary",
      color = a ? "#c82c13" : "#3425a6";
    const x = p.x * w,
      y = p.y * h;
    const active = d.state === "sold" ? !a : a;
    const r = (active ? 60 : 44) * unit;
    for (const [sw, stroke] of [
      [15, "white"],
      [8, color],
    ]) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.strokeStyle = stroke;
      c.lineWidth = sw * unit;
      c.stroke();
    }
    const label = a ? "A ×" + d.qty : "B";
    const width = (a ? 132 : 68) * unit,
      tx = clamp(x + r * 0.8, width / 2 + 4, w - width / 2 - 4),
      ty = clamp(y > r + 33 * unit ? y - r : y + r, 33 * unit, h - 33 * unit);
    rect(c, tx - width / 2, ty - 30 * unit, width, 60 * unit, 18 * unit, color);
    text(c, label, tx, ty + 12 * unit, 35 * unit, "white");
    if (a && d.state === "sold") {
      c.beginPath();
      c.moveTo(x - r, y - r);
      c.lineTo(x + r, y + r);
      c.strokeStyle = color;
      c.lineWidth = 12 * unit;
      c.stroke();
    }
  }
  if (keyboard && focus) {
    const x = focus.x * w,
      y = focus.y * h;
    c.strokeStyle = "#fff";
    c.lineWidth = 5 * unit;
    c.strokeRect(x - 20 * unit, y - 20 * unit, 40 * unit, 40 * unit);
    c.strokeStyle = ink;
    c.lineWidth = 2 * unit;
    c.strokeRect(x - 20 * unit, y - 20 * unit, 40 * unit, 40 * unit);
  }
}
function render() {
  draw(ctx, true);
  for (const k of ["primary", "backup"])
    $(k).setAttribute("aria-pressed", String(k === slot));
  $("qty").value = d.qty;
  $("note").value = d.note;
  $("status").textContent = pickStatus(d);
  $("got").disabled = $("save").disabled = $("sold").disabled = !d.primary;
  $("minus").disabled = d.qty <= 1;
  $("plus").disabled = d.qty >= 99;
  $("backup").disabled = !d.primary;
}
function publish() {
  if (paired) session.send({ type: "choice", value: d });
}
function update(next) {
  clearTimeout(typing);
  d = readChoice(next);
  render();
  publish();
}
function place(p) {
  focus = null;
  update(choose(d, slot, p));
}
for (const k of ["primary", "backup"])
  $(k).onclick = () => {
    slot = k;
    render();
  };
shelf.onclick = (e) =>
  place(position(e.clientX, e.clientY, shelf.getBoundingClientRect()));
shelf.onkeydown = (e) => {
  const step = e.shiftKey ? 0.1 : 0.01;
  if (e.key === "Enter") {
    e.preventDefault();
    place(focus || d[slot] || { x: 0.5, y: 0.5 });
    return;
  }
  if (!e.key.startsWith("Arrow")) return;
  e.preventDefault();
  focus = { ...(focus || d[slot] || { x: 0.5, y: 0.5 }) };
  focus.x = clamp(
    focus.x + step * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
  );
  focus.y = clamp(
    focus.y + step * ((e.key === "ArrowDown") - (e.key === "ArrowUp")),
  );
  render();
};
shelf.onblur = () => {
  focus = null;
  render();
};
$("clear").onclick = () => {
  slot = "primary";
  update({ ...d, primary: null, backup: null, state: "picking" });
};
$("got").onclick = () => update({ ...d, state: "got" });
$("sold").onclick = () => update({ ...d, state: "sold" });
$("plus").onclick = () => update({ ...d, qty: Math.min(99, d.qty + 1) });
$("minus").onclick = () => update({ ...d, qty: Math.max(1, d.qty - 1) });
$("qty").onchange = (e) =>
  update({ ...d, qty: clamp(Math.trunc(Number(e.target.value) || 1), 1, 99) });
$("note").oninput = (e) => {
  d.note = e.target.value;
  clearTimeout(typing);
  typing = setTimeout(publish, 380);
};
$("example").onclick = sample;
$("choose").onclick = () => {
  $("file").value = "";
  $("file").click();
};
function lock(v) {
  $("choose").disabled =
    $("example").disabled =
    $("create").disabled =
    $("join").disabled =
      v;
}
async function decode(blob) {
  if (
    blob.size > 32 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(blob.type)
  )
    throw Error("Use a JPEG, PNG or WebP under 32 MB.");
  const bitmap = await createImageBitmap(blob);
  const width = bitmap.width,
    height = bitmap.height;
  if (
    Math.min(width, height) < 50 ||
    Math.max(width, height) > 8 * Math.min(width, height)
  ) {
    bitmap.close();
    throw Error(
      "Choose a picture at least 50 pixels wide and tall with a less extreme aspect ratio.",
    );
  }
  const dest = make(),
    scale = Math.min(
      config.maxEdge / Math.max(width, height),
      Math.max(1, 800 / Math.max(width, height)),
    );
  dest.width = Math.round(width * scale);
  dest.height = Math.round(height * scale);
  const c = dest.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, dest.width, dest.height);
  c.drawImage(bitmap, 0, 0, dest.width, dest.height);
  bitmap.close();
  return dest;
}
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f || session || busy) return;
  lock(true);
  busy = true;
  try {
    setPhoto(await decode(f), false);
  } catch (err) {
    $("status").textContent = err.message;
  } finally {
    busy = false;
    lock(false);
  }
};
$("save").onclick = () => {
  const out = make(),
    w = image.width,
    h = image.height;
  out.width = w;
  const lines = [pickStatus(d), d.note].filter(Boolean);
  const size = Math.max(10, Math.floor(w / 32));
  out.height = h + size * (lines.length * 1.5 + 1);
  const c = out.getContext("2d");
  draw(c);
  rect(c, 0, h, w, out.height - h, 0, ink);
  c.fillStyle = "white";
  c.font = "bold " + size + "px Arial";
  c.textAlign = "center";
  lines.forEach((s, j) =>
    c.fillText(s, w / 2, h + size * (1.35 + j * 1.5), w * 0.94),
  );
  out.toBlob(
    (blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.download = "that-one.jpg";
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    },
    "image/jpeg",
    0.94,
  );
};
function picture() {
  for (const quality of [0.86, 0.7, 0.55, 0.36, 0.2]) {
    const jpeg = image.toDataURL("image/jpeg", quality);
    if (jpeg.length <= (config.maxJpeg * 4) / 3) return jpeg;
  }
  throw Error("Photo too large");
}
function end(message) {
  epoch++;
  clearTimeout(typing);
  session?.close();
  session = null;
  role = null;
  paired = false;
  lock(false);
  $("linkbox").hidden = $("end").hidden = true;
  $("link").value = "";
  $("create").hidden = false;
  hint(message);
}
async function begin(kind, id) {
  if (session || busy || !id) return;
  const now = ++epoch;
  role = kind;
  lock(true);
  $("invitation").hidden = true;
  $("create").hidden = true;
  $("end").hidden = false;
  hint("Connecting…");
  try {
    const connection = await connect(kind, id, {
      open() {
        if (now !== epoch) return;
        if (kind === "host") {
          $("link").value =
            location.origin +
            location.pathname +
            "#pick=" +
            id.room +
            "." +
            id.secret;
          $("linkbox").hidden = false;
          hint(
            "Share the private link with one person. Keep this tab open. The link expires in 15 minutes.",
          );
        } else hint("Waiting for the picture…");
      },
      paired() {
        if (now !== epoch) return;
        $("linkbox").hidden = true;
        if (kind === "host") {
          session.send({ type: "photo", jpeg: picture(), value: d });
          paired = true;
          hint("Connected. Sending the picture…");
        }
      },
      async message(m) {
        if (now !== epoch) return;
        if (m.type === "photo" && kind === "guest" && !paired) {
          if (
            typeof m.jpeg !== "string" ||
            m.jpeg.length > 680000 ||
            !m.jpeg.startsWith("data:image/jpeg;base64,")
          )
            throw Error();
          const decoded = await decode(
            new Blob(
              [Uint8Array.from(atob(m.jpeg.slice(23)), (c) => c.charCodeAt(0))],
              { type: "image/jpeg" },
            ),
          );
          if (now !== epoch) return;
          setPhoto(decoded, false);
          d = readChoice(m.value);
          render();
          paired = true;
          session.send({ type: "received" });
        } else if (m.type === "choice" && paired) {
          d = readChoice(m.value);
          if (!d.primary) slot = "primary";
          render();
        } else if (m.type !== "received" || kind !== "host") throw Error();
        hint(
          "Live · Both of you can change this picture. The latest selection replaces the last.",
        );
      },
      close() {
        if (now === epoch)
          end(
            paired
              ? "Session ended. You still have the picture here."
              : "No connection. The invite may be closed, full or expired. You can still send a saved picture.",
          );
      },
    });
    if (now !== epoch) connection.close();
    else session = connection;
  } catch {
    end("Live sharing unavailable. You can still save a marked picture.");
  }
}
$("create").onclick = () => begin("host", invitation());
$("join").onclick = () => begin("guest", token);
$("end").onclick = () => end("Session closed. Live updates have stopped.");
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("link").value);
    hint("Link copied. Send it privately.");
  } catch {
    $("link").select();
    hint("Copy the selected link to send it privately.");
  }
};
$("share").hidden = !navigator.share;
$("share").onclick = () =>
  navigator.share({ title: "That One", url: $("link").value }).catch(() => {});
window.addEventListener("pagehide", () => {
  if (session) end("Session closed.");
});
$("live").hidden = !config.relay || !crypto.subtle;
sample();
