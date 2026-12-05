import { apiFetch } from "./api";

const NUL = "\0";

function frame(command, headers = {}, body = "") {
  const headerText = Object.entries(headers)
    .map(([key, value]) => `${key}:${value}`)
    .join("\n");
  return `${command}\n${headerText}\n\n${body}${NUL}`;
}

function parseFrame(chunk) {
  const separator = chunk.indexOf("\n\n");
  if (separator < 0) return null;

  const headerLines = chunk.slice(0, separator).split("\n");
  const headers = Object.fromEntries(
    headerLines.slice(1).map((line) => {
      const index = line.indexOf(":");
      return index < 0 ? [line, ""] : [line.slice(0, index), line.slice(index + 1)];
    })
  );

  return { command: headerLines[0], headers, body: chunk.slice(separator + 2) };
}

/**
 * Splits socket data into complete STOMP frames. Each frame ends with a NUL byte,
 * and the server may send several frames in one message. Bare newlines are heartbeats.
 */
function parseFrames(raw) {
  return raw
    .split(NUL)
    .map((chunk) => chunk.replace(/^\n+/, ""))
    .filter((chunk) => chunk.length > 0)
    .map(parseFrame)
    .filter(Boolean);
}

/** Opens an authenticated STOMP connection and resubscribes after a network drop. */
export async function connectRealtime({ onStatus = () => {} } = {}) {
  let url = process.env.NEXT_PUBLIC_WS_URL || "";
  if (!url && typeof window !== "undefined") {
    try {
      const response = await fetch("/api/config", { cache: "no-store" });
      if (response.ok) url = (await response.json()).websocketUrl || "";
    } catch {
      // The REST polling fallback remains available when runtime config is unavailable.
    }
  }
  if (!url && typeof window !== "undefined") {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    url = `${protocol}//${window.location.hostname}:8080/ws`;
  }
  const subscriptions = new Map();
  let socket = null;
  let connected = false;
  let manuallyClosed = false;
  let reconnectTimer;
  let attempts = 0;
  let firstConnection = true;
  let nextSubscriptionId = 0;
  let resolveConnection;
  let rejectConnection;

  const ready = new Promise((resolve, reject) => {
    resolveConnection = resolve;
    rejectConnection = reject;
  });

  const isOpen = () => socket?.readyState === WebSocket.OPEN;

  const api = {
    subscribe(destination, callback) {
      const id = `sub-${++nextSubscriptionId}`;
      subscriptions.set(id, { destination, callback });
      if (connected && isOpen()) {
        socket.send(frame("SUBSCRIBE", { id, destination, ack: "auto" }));
      }
      return () => {
        subscriptions.delete(id);
        if (connected && isOpen()) {
          socket.send(frame("UNSUBSCRIBE", { id }));
        }
      };
    },

    send(destination, body) {
      if (!connected || !isOpen()) {
        throw new Error("Realtime connection is not available.");
      }
      socket.send(
        frame("SEND", { destination, "content-type": "application/json" }, JSON.stringify(body))
      );
    },

    close() {
      if (manuallyClosed) return;
      manuallyClosed = true;
      window.clearTimeout(reconnectTimer);
      if (isOpen()) socket.send(frame("DISCONNECT"));
      socket?.close();
      connected = false;
      onStatus("closed");
    },
  };

  // A first-time failure is final. Stop retrying so the caller's rejected promise
  // doesn't leave a reconnect loop running in the background.
  function abortFirstConnection(error) {
    manuallyClosed = true;
    window.clearTimeout(reconnectTimer);
    onStatus("failed");
    rejectConnection(error);
  }

  function scheduleReconnect() {
    if (manuallyClosed || reconnectTimer) return;
    attempts += 1;
    const delay = Math.min(1000 * 2 ** Math.min(attempts - 1, 5), 15000);
    onStatus("reconnecting");
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = undefined;
      open();
    }, delay);
  }

  function handleData(ws, data) {
    for (const parsed of parseFrames(String(data))) {
      if (parsed.command === "CONNECTED") {
        connected = true;
        attempts = 0;
        firstConnection = false;
        onStatus("connected");
        resolveConnection(api);
        subscriptions.forEach(({ destination }, id) => {
          ws.send(frame("SUBSCRIBE", { id, destination, ack: "auto" }));
        });
      } else if (parsed.command === "MESSAGE") {
        const subscription = subscriptions.get(parsed.headers.subscription);
        if (!subscription) continue;
        try {
          subscription.callback(JSON.parse(parsed.body));
        } catch (error) {
          // A bad payload or a failing handler must not drop the connection.
          console.error("Ignored realtime message:", error);
        }
      } else if (parsed.command === "ERROR") {
        onStatus("error");
        ws.close();
      }
    }
  }

  async function open() {
    if (manuallyClosed) return;
    onStatus(firstConnection ? "connecting" : "reconnecting");

    try {
      const { token } = await apiFetch("/auth/websocket-token");
      if (manuallyClosed) return;

      const ws = new WebSocket(url);
      socket = ws;

      ws.onopen = () => {
        ws.send(frame("CONNECT", { "accept-version": "1.2", Authorization: `Bearer ${token}` }));
      };

      ws.onmessage = (event) => handleData(ws, event.data);

      // Browsers always fire onclose after a failed socket, so errors are handled here.
      ws.onclose = () => {
        connected = false;
        if (manuallyClosed) return;
        if (firstConnection) {
          abortFirstConnection(new Error("Realtime connection closed."));
          return;
        }
        onStatus("disconnected");
        scheduleReconnect();
      };
    } catch (error) {
      if (manuallyClosed) return;
      if (firstConnection) {
        abortFirstConnection(error);
        return;
      }
      scheduleReconnect();
    }
  }

  open();
  return ready;
}