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

/** Opens an authenticated STOMP connection and resubscribes after a network drop. */
export async function connectRealtime({ onStatus = () => {} } = {}) {
  const url = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080/ws";
  const subscriptions = new Map();
  let socket;
  let connected = false;
  let manuallyClosed = false;
  let reconnectTimer;
  let attempts = 0;
  let firstConnection = true;
  let resolveConnection;
  let rejectConnection;
  const ready = new Promise((resolve, reject) => { resolveConnection = resolve; rejectConnection = reject; });

  const api = {
    subscribe(destination, callback) {
      const id = `sub-${subscriptions.size + 1}-${Date.now()}`;
      subscriptions.set(id, { destination, callback });
      if (connected) socket.send(frame("SUBSCRIBE", { id, destination, ack: "auto" }));
      return () => {
        subscriptions.delete(id);
        if (connected && socket?.readyState === WebSocket.OPEN) socket.send(frame("UNSUBSCRIBE", { id }));
      };
    },
    send(destination, body) {
      if (!connected || !socket || socket.readyState !== WebSocket.OPEN) throw new Error("Realtime connection is not available.");
      socket.send(frame("SEND", { destination, "content-type": "application/json" }, JSON.stringify(body)));
    },
    close() {
      manuallyClosed = true;
      window.clearTimeout(reconnectTimer);
      if (socket?.readyState === WebSocket.OPEN) socket.send(frame("DISCONNECT"));
      socket?.close();
      onStatus("closed");
    }
  };

  function scheduleReconnect() {
    if (manuallyClosed || reconnectTimer) return;
    attempts += 1;
    const delay = Math.min(1000 * (2 ** Math.min(attempts - 1, 5)), 15000);
    reconnectTimer = window.setTimeout(() => { reconnectTimer = undefined; open(); }, delay);
    onStatus("reconnecting");
  }

  async function open() {
    if (manuallyClosed) return;
    onStatus(firstConnection ? "connecting" : "reconnecting");
    try {
      const { token } = await apiFetch("/auth/websocket-token");
      socket = new WebSocket(url);
      socket.onopen = () => socket.send(frame("CONNECT", { "accept-version": "1.2", Authorization: `Bearer ${token}` }));
      socket.onerror = () => { if (firstConnection) rejectConnection(new Error("Realtime connection failed.")); socket.close(); };
      socket.onclose = () => {
        const wasFirst = firstConnection;
        connected = false;
        onStatus("disconnected");
        if (wasFirst) rejectConnection(new Error("Realtime connection closed."));
        if (!manuallyClosed) scheduleReconnect();
      };
      socket.onmessage = (event) => {
        const parsed = parseFrame(event.data);
        if (!parsed) return;
        if (parsed.command === "CONNECTED") {
          connected = true;
          attempts = 0;
          firstConnection = false;
          onStatus("connected");
          resolveConnection(api);
          subscriptions.forEach(({ destination }, id) => socket.send(frame("SUBSCRIBE", { id, destination, ack: "auto" })));
          return;
        }
        if (parsed.command === "MESSAGE") {
          const subscription = subscriptions.get(parsed.headers.subscription);
          if (subscription) {
            try { subscription.callback(JSON.parse(parsed.body)); } catch { /* Ignore malformed broker payloads. */ }
          }
        }
      };
    } catch (error) {
      if (firstConnection) rejectConnection(error);
      scheduleReconnect();
    }
  }

  open();
  return ready;
}
