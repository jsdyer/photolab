import { config } from "./config.mjs";
const hex = (n) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
export const invitation = () => ({
  room: Date.now() + 900000 + "-" + hex(16),
  secret: hex(32),
});
export async function connect(role, id, events) {
  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(id.secret.match(/../g), (n) => parseInt(n, 16)),
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
  const ws = new WebSocket(config.relay + "/v1/" + id.room + "/" + role);
  ws.binaryType = "arraybuffer";
  let input = Promise.resolve(),
    output = Promise.resolve(),
    ready = false;
  const alg = (iv) => ({
    name: "AES-GCM",
    iv,
    additionalData: new TextEncoder().encode(id.room),
  });
  const close = () => {
    if (ws.readyState < 2) ws.close();
  };
  const expiry = setTimeout(
    close,
    Math.min(900000, Math.max(0, Number(id.room.split("-")[0]) - Date.now())),
  );
  ws.onopen = events.open;
  ws.onclose = () => {
    clearTimeout(expiry);
    events.close();
  };
  ws.onmessage = (e) => {
    input = input
      .then(async () => {
        if (e.data === "paired" && !ready) {
          ready = true;
          return events.paired();
        }
        if (!(e.data instanceof ArrayBuffer) || e.data.byteLength > 740000)
          throw Error();
        const bytes = new Uint8Array(e.data);
        const plain = await crypto.subtle.decrypt(
          alg(bytes.slice(0, 12)),
          key,
          bytes.slice(12),
        );
        await events.message(JSON.parse(new TextDecoder().decode(plain)));
      })
      .catch(close);
  };
  return {
    close,
    send: (data) => {
      if (!ready || ws.readyState !== 1) return;
      const bytes = new TextEncoder().encode(JSON.stringify(data));
      output = output
        .then(async () => {
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const body = await crypto.subtle.encrypt(alg(iv), key, bytes);
          const packet = new Uint8Array(12 + body.byteLength);
          packet.set(iv);
          packet.set(new Uint8Array(body), 12);
          if (ws.readyState === 1) ws.send(packet);
        })
        .catch(close);
    },
  };
}
