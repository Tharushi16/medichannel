import { apiFetch } from "./api";

function frame(command, headers = {}, body = "") {
  const headerText = Object.entries(headers).map(([key, value]) => `${key}:${value}`).join("\n");
  return `${command}\n${headerText}\n\n${body}\0`;
}

function parseFrame(raw) {
  const clean = raw.replace(/^\n+/, "");
  const separator = clean.indexOf("\n\n");
  if (separator < 0) return null;
  const headerLines = clean.slice(0, separator).split("\n");
  const headers = Object.fromEntries(headerLines.slice(1).map((line) => {
    const index = line.indexOf(":");
    return index < 0 ? [line, ""] : [line.slice(0, index), line.slice(index + 1)];
  }));
  return { command: headerLines[0], headers, body: clean.slice(separator + 2) };
}

/**
 * Small STOMP client used so the HTTP-only login cookie never needs to be
 * exposed. The Next.js route returns a two-minute WebSocket-only token for
 * the CONNECT frame, and the main login token remains in the HTTP-only cookie.
 */
export async function connectRealtime() {
  const { token } = await apiFetch("/auth/websocket-token");
  const url = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080/ws";
  const socket = new WebSocket(url);
  const subscriptions = new Map();
  let connected = false;
  let resolveConnection;
  let rejectConnection;
  const ready = new Promise((resolve, reject) => { resolveConnection = resolve; rejectConnection = reject; });

  socket.onopen = () => socket.send(frame("CONNECT", { "accept-version": "1.2", Authorization: `Bearer ${token}` }));
  socket.onerror = () => { if (!connected) rejectConnection(new Error("Realtime connection failed.")); };
  socket.onclose = () => { if (!connected) rejectConnection(new Error("Realtime connection closed.")); };
  socket.onmessage = (event) => {
    const parsed = parseFrame(event.data);
    if (!parsed) return;
    if (parsed.command === "CONNECTED") {
      connected = true;
      resolveConnection();
      return;
    }
    if (parsed.command === "MESSAGE") {
      const callback = subscriptions.get(parsed.headers.subscription);
      if (callback) callback(JSON.parse(parsed.body));
    }
  };

  await ready;
  let nextSubscription = 1;
  return {
    subscribe(destination, callback) {
      const id = `sub-${nextSubscription++}`;
      subscriptions.set(id, callback);
      socket.send(frame("SUBSCRIBE", { id, destination, ack: "auto" }));
      return () => { subscriptions.delete(id); socket.send(frame("UNSUBSCRIBE", { id })); };
    },
    send(destination, body) {
      socket.send(frame("SEND", { destination, "content-type": "application/json" }, JSON.stringify(body)));
    },
    close() {
      if (socket.readyState === WebSocket.OPEN) socket.send(frame("DISCONNECT"));
      socket.close();
    }
  };
}
