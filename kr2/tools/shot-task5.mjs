// КР2, задание 5. Реальный прогон приложения ПР6: сброс данных,
// фильтр completed=false, отметка задачи 4 выполненной, захват Network.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { launchChrome } from "./cdp.mjs";

const ROOT = "C:\\Users\\ROMA\\Desktop\\TIPJSLArionov";
const OUT = path.join(ROOT, "kr2", "screenshots");
const APP = "http://127.0.0.1:5506/";

function esc(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const chrome = await launchChrome({ port: 9363 });
try {
  const page = await chrome.newPage({ width: 1120, height: 1000, scale: 2 });
  await page.send("Network.enable", {}, page.sessionId);

  let captured = [];
  const requests = new Map();

  chrome.on("Network.requestWillBeSent", (params, sessionId) => {
    if (sessionId !== page.sessionId) return;
    if (!params.request.url.includes("/api/")) return;
    const entry = {
      requestId: params.requestId,
      method: params.request.method,
      url: params.request.url,
      type: params.type,
      status: null,
      mimeType: null,
    };
    requests.set(params.requestId, entry);
    captured.push(entry);
  });

  chrome.on("Network.responseReceived", (params, sessionId) => {
    if (sessionId !== page.sessionId) return;
    const entry = requests.get(params.requestId);
    if (!entry) return;
    entry.status = params.response.status;
    entry.mimeType = params.response.mimeType;
  });

  console.log("Открываю приложение…");
  await page.goto(APP);
  const initial = await page.evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    for (let i = 0; i < 100; i += 1) {
      if (document.querySelectorAll("#task-list > [data-task-id]").length > 0) break;
      await wait(50);
    }
    document.querySelector("#reset-data").click();
    await wait(800);
    const select = document.querySelector("#filter-completed");
    select.value = "false";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    document.querySelector("#filters-form").requestSubmit();
    for (let i = 0; i < 100; i += 1) {
      const cards = [...document.querySelectorAll("#task-list > [data-task-id]")];
      if (cards.length > 0 && cards.length < 12) break;
      await wait(50);
    }
    return {
      ids: [...document.querySelectorAll("#task-list > [data-task-id]")].map((el) => Number(el.dataset.taskId)),
      total: document.querySelector("#task-total")?.textContent ?? null,
      hasTask4: Boolean(document.querySelector('[data-task-id="4"]')),
    };
  })()`);
  if (!initial.hasTask4) throw new Error("После фильтра completed=false нет задачи 4");
  console.log("До отметки:", JSON.stringify(initial));

  // Дальше интересуют только запросы самой смены статуса.
  captured = [];

  const toggled = await page.evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    document.querySelector('[data-task-id="4"] [data-action="toggle"]').click();
    for (let i = 0; i < 100; i += 1) {
      if (!document.querySelector('[data-task-id="4"]')) break;
      await wait(50);
    }
    return {
      hasTask4: Boolean(document.querySelector('[data-task-id="4"]')),
      ids: [...document.querySelectorAll("#task-list > [data-task-id]")].map((el) => Number(el.dataset.taskId)),
      total: document.querySelector("#task-total")?.textContent ?? null,
      message: document.querySelector("#operation-message")?.textContent ?? null,
    };
  })()`);
  if (toggled.hasTask4) throw new Error("Задача 4 осталась в выборке completed=false");

  const patch = captured.find((item) => item.method === "PATCH" && /\/api\/tasks\/4$/.test(item.url));
  const get = captured.find((item) => item.method === "GET" && item.url.includes("/api/tasks?") && item.url.includes("completed=false"));
  if (!patch || patch.status !== 200) throw new Error("Не зафиксирован PATCH /api/tasks/4 200");
  if (!get || get.status !== 200) throw new Error("Не зафиксирован GET с completed=false 200");
  console.log("После отметки:", JSON.stringify(toggled));
  console.log("Network:", JSON.stringify(captured.map((item) => ({ method: item.method, url: item.url, status: item.status }))));

  const appHeight = await page.evaluate("document.documentElement.scrollHeight");
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: 1120, height: appHeight, deviceScaleFactor: 2, mobile: false,
  }, page.sessionId);
  const dir = mkdtempSync(path.join(tmpdir(), "kr2-task5-"));
  const appShot = path.join(dir, "app.png");
  await page.screenshot(appShot, { clipWidth: 1120, clipHeight: appHeight });
  const appBase64 = readFileSync(appShot).toString("base64");

  const rows = captured.map((item) => {
    const url = new URL(item.url);
    return `<tr><td class="name">${esc(url.pathname + url.search)}</td>` +
      `<td class="method ${esc(item.method)}">${esc(item.method)}</td>` +
      `<td class="status ${item.status === 200 ? "ok" : ""}">${esc(item.status ?? "—")}</td>` +
      `<td>${esc(item.type)}</td></tr>`;
  }).join("");

  const html = `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>
    html,body { margin:0; background:#ffffff; font-family:"Segoe UI",Arial,sans-serif; }
    .frame { width:1120px; }
    .tabs { background:#dee1e6; padding:8px 10px 0; display:flex; gap:6px; }
    .tab { background:#ffffff; border-radius:8px 8px 0 0; padding:8px 16px; font-size:13px; color:#202124; }
    .tab .dot { color:#1a73e8; }
    .bar { background:#ffffff; border-bottom:1px solid #dadce0; padding:8px 12px; display:flex; gap:10px; align-items:center; }
    .nav { color:#5f6368; font-size:16px; letter-spacing:2px; }
    .url { flex:1; background:#f1f3f4; border-radius:14px; padding:7px 14px; font:13px Consolas,monospace; color:#202124; }
    .body { border:1px solid #dadce0; border-top:0; }
    img { display:block; width:1120px; }
    .devtools { border-top:6px solid #35363a; background:#202124; color:#e8eaed; font:12px "Segoe UI",Arial,sans-serif; }
    .dt-head { display:flex; align-items:center; gap:18px; background:#292a2d; padding:9px 14px; font-size:12px; }
    .dt-head .on { color:#8ab4f8; border-bottom:2px solid #8ab4f8; padding-bottom:6px; }
    .panel { padding:10px 14px 14px; }
    .panel h3 { margin:0 0 4px; font-size:12px; font-weight:600; color:#e8eaed; }
    .panel .sub { color:#9aa0a6; margin-bottom:8px; }
    table { border-collapse:collapse; width:100%; font-size:12px; }
    th { text-align:left; color:#9aa0a6; font-weight:600; border-bottom:1px solid #5f6368; padding:5px 8px; }
    td { border-bottom:1px solid #3c4043; padding:5px 8px; vertical-align:top; }
    td.name { font-family:Consolas,monospace; font-size:11px; color:#e8eaed; word-break:break-all; }
    td.method { font-weight:600; }
    td.method.PATCH { color:#fdd663; }
    td.method.GET { color:#81c995; }
    td.status.ok { color:#81c995; }
    .summary { margin-top:10px; border-top:1px solid #3c4043; padding-top:8px; color:#bdc1c6; }
    .summary b { color:#e8eaed; }
    code { color:#8ab4f8; }
  </style></head><body><div class="frame">
    <div class="tabs"><div class="tab"><span class="dot">●</span> ПР6 — Задачи из учебного API</div></div>
    <div class="bar"><span class="nav">← → ⟳</span><span class="url">${esc(APP)}</span></div>
    <div class="body"><img src="data:image/png;base64,${appBase64}" alt="Приложение ПР6 после отметки задачи 4"></div>
    <div class="devtools">
      <div class="dt-head"><span>Elements</span><span>Console</span><span>Sources</span><span class="on">Network</span><span>Application</span></div>
      <div class="panel">
        <h3>Network</h3>
        <div class="sub">Фильтр: <code>api</code>. Запросы, выполненные после нажатия «Выполнить» у задачи 4.</div>
        <table>
          <tr><th>Name</th><th>Method</th><th>Status</th><th>Type</th></tr>
          ${rows}
        </table>
        <div class="summary">
          PATCH <code>/api/tasks/4</code> → <b>${esc(patch.status)}</b>;
          следующий GET <code>/api/tasks?completed=false</code> → <b>${esc(get.status)}</b>.
          Задача 4 исчезла из выборки, найдено задач: <b>${esc(toggled.total)}</b>.
          Сообщение: «${esc(toggled.message)}».
        </div>
      </div>
    </div>
  </div></body></html>`;

  const composite = path.join(dir, "composite.html");
  writeFileSync(composite, html, "utf8");
  const shot = await chrome.newPage({ width: 1120, height: 1200, scale: 2 });
  await shot.goto(pathToFileURL(composite).href);
  const total = await shot.evaluate("document.querySelector('.frame').getBoundingClientRect().height");
  await shot.screenshot(path.join(OUT, "kr2-5.png"), { clipWidth: 1120, clipHeight: Math.ceil(total) });
  console.log(`Сохранено: kr2\\screenshots\\kr2-5.png (${Math.ceil(total)}px)`);
} finally {
  await chrome.close();
}
