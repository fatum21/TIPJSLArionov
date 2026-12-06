// Минимальный клиент Chrome DevTools Protocol без внешних зависимостей.
// Node.js 24 содержит глобальный WebSocket, поэтому Playwright не нужен.
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

async function waitForEndpoint(port, timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return (await response.json()).webSocketDebuggerUrl;
    } catch {
      // Chrome ещё не поднялся.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Chrome не открыл порт отладки");
}

export async function launchChrome({ port = 9333, profile } = {}) {
  const userDataDir = profile ?? mkdtempSync(path.join(tmpdir(), "kr2-chrome-"));
  const child = spawn(CHROME, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--hide-scrollbars",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    "about:blank",
  ], { stdio: "ignore" });

  const wsUrl = await waitForEndpoint(port);
  const socket = new WebSocket(wsUrl);
  const pending = new Map();
  const listeners = new Map();
  let nextId = 0;

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id !== undefined) {
      const entry = pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);
      if (message.error) entry.reject(new Error(`${message.error.message} (${message.error.code})`));
      else entry.resolve(message.result);
      return;
    }
    const handlers = listeners.get(message.method);
    if (handlers) for (const handler of handlers) handler(message.params, message.sessionId);
  });

  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  function send(method, params = {}, sessionId) {
    const id = ++nextId;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    socket.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  }

  function on(method, handler) {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(handler);
    return () => {
      const list = listeners.get(method) ?? [];
      const index = list.indexOf(handler);
      if (index >= 0) list.splice(index, 1);
    };
  }

  async function newPage({ width = 1200, height = 800, scale = 2 } = {}) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Page.enable", {}, sessionId);
    await send("Runtime.enable", {}, sessionId);
    await send("Emulation.setDeviceMetricsOverride", {
      width, height, deviceScaleFactor: scale, mobile: false,
    }, sessionId);

    function once(method, timeoutMs = 15000) {
      return new Promise((resolve, reject) => {
        const off = on(method, (params, sid) => {
          if (sid !== sessionId) return;
          clearTimeout(timer);
          off();
          resolve(params);
        });
        const timer = setTimeout(() => { off(); reject(new Error(`Нет события ${method}`)); }, timeoutMs);
      });
    }

    async function goto(url) {
      const loaded = once("Page.loadEventFired");
      await send("Page.navigate", { url }, sessionId);
      await loaded;
    }

    async function evaluate(expression) {
      const result = await send("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      }, sessionId);
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      }
      return result.result.value;
    }

    async function screenshot(file, { clipWidth = width, clipHeight = height } = {}) {
      const { data } = await send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: clipWidth, height: clipHeight, scale: 1 },
      }, sessionId);
      const { writeFileSync } = await import("node:fs");
      writeFileSync(file, Buffer.from(data, "base64"));
    }

    return { sessionId, goto, evaluate, screenshot, once, send };
  }

  async function close() {
    try { await send("Browser.close"); } catch { /* уже закрыт */ }
    socket.close();
    child.kill();
  }

  return { newPage, close, on, send };
}
