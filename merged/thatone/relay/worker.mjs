// Two clients, no stored messages. Enforce limits on the server even for non-browser clients.
import { DurableObject } from "cloudflare:workers";
const lifetime = 15 * 60_000;
const reject = (message, status = 400) =>
  new Response(message, { status, headers: { "cache-control": "no-store" } });
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/health")
      return Response.json({ service: "thatone", minutes: 15, protocol: 1 });
    if (
      request.headers.get("Origin") !==
      (env.APP_ORIGIN || "https://coolcode.ca")
    )
      return reject("Origin required", 403);
    const m = /^\/v1\/(\d{13})-([a-f0-9]{32})\/(host|guest)$/.exec(path);
    if (!m || request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return reject("Use a current invitation", 404);
    const now = Date.now(),
      expires = Number(m[1]);
    if (expires <= now || expires > now + lifetime + 60000)
      return reject("Check the invitation time", 410);
    return env.ROOMS.getByName(m[1] + "-" + m[2]).fetch(request);
  },
};
export class ChoiceRoom extends DurableObject {
  async fetch(request) {
    const [, , room, role] = new URL(request.url).pathname.split("/");
    const peers = this.ctx.getWebSockets();
    if (
      (role === "host" && peers.length) ||
      (role === "guest" &&
        (peers.length !== 1 || this.ctx.getWebSockets("host").length !== 1))
    )
      return reject("This invitation is not available", 409);
    const expires = Math.min(Number(room.split("-")[0]), Date.now() + lifetime);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment({ expires, bytes: 0, messages: 0 });
    if (role === "host") await this.ctx.storage.setAlarm(expires);
    if (role === "guest") for (const p of [...peers, server]) p.send("paired");
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(socket, chunk) {
    const a = socket.deserializeAttachment();
    const limit = this.ctx.getTags(socket).includes("host") ? 740000 : 2048;
    const peer = this.ctx.getWebSockets().find((s) => s !== socket);
    if (
      !peer ||
      !(chunk instanceof ArrayBuffer) ||
      chunk.byteLength < 28 ||
      chunk.byteLength > limit ||
      Date.now() >= a.expires ||
      ++a.messages > 240 ||
      (a.bytes += chunk.byteLength) > 1600000
    ) {
      this.end();
      return;
    }
    socket.serializeAttachment(a);
    peer.send(chunk);
  }
  end() {
    for (const p of this.ctx.getWebSockets())
      try {
        p.close(1000, "Room ended");
      } catch {}
  }
  alarm() {
    this.end();
  }
  webSocketClose() {
    this.end();
  }
  webSocketError() {
    this.end();
  }
}
