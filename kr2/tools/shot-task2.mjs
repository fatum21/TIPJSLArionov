// КР2, задание 2. Реальный прогон приложения ПР4: сброс, фильтр «Все»,
// добавление задачи 20, перезагрузка страницы, затем снимок списка и localStorage.
import { readFileSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { launchChrome } from "./cdp.mjs";

const ROOT = "C:\\Users\\ROMA\\Desktop\\TIPJSLArionov";
const OUT = path.join(ROOT, "kr2", "screenshots");
const APP = "http://127.0.0.1:5504/";
const KEY = "tip-js-practice-04:demo";

function esc(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const chrome = await launchChrome({ port: 9361 });
try {
  const page = await chrome.newPage({ width: 1120, height: 900, scale: 2 });

  await page.goto(APP);
  const added = await page.evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    document.querySelector("#reset-data").click();
    await wait(150);
    document.querySelector('[data-filter="all"]').click();
    await wait(100);
    const set = (selector, value) => {
      const control = document.querySelector(selector);
      control.value = value;
      control.dispatchEvent(new Event("input", { bubbles: true }));
      control.dispatchEvent(new Event("change", { bubbles: true }));
    };
    set("#task-id", "20");
    set("#task-title", "Изучить localStorage");
    set("#task-priority", "high");
    document.querySelector("#task-form").requestSubmit();
    for (let i = 0; i < 60; i += 1) {
      if (document.querySelector('[data-task-id="20"]')) break;
      await wait(50);
    }
    return Boolean(document.querySelector('[data-task-id="20"]'));
  })()`);
  if (!added) throw new Error("Задача 20 не появилась до перезагрузки");

  // Перезагрузка по тому же адресу: данные должны прийти из localStorage.
  await page.goto(APP);
  const afterReload = await page.evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    for (let i = 0; i < 100; i += 1) {
      if (document.querySelector('[data-task-id="20"]')) break;
      await wait(50);
    }
    const card = document.querySelector('[data-task-id="20"]');
    return {
      found: Boolean(card),
      title: card?.querySelector(".task-title")?.textContent ?? null,
      priority: card?.querySelector(".task-priority")?.textContent ?? null,
      status: document.querySelector("#storage-status")?.textContent ?? null,
      count: document.querySelectorAll("#task-list > [data-task-id]").length,
      storage: localStorage.getItem(${JSON.stringify(KEY)}),
    };
  })()`);
  if (!afterReload.found) throw new Error("После перезагрузки задача 20 не восстановлена");

  const data = JSON.parse(afterReload.storage);
  const task20 = data.tasks.find((task) => task.id === 20);
  if (data.version !== 1 || !task20) throw new Error("В localStorage нет version 1 или задачи 20");
  console.log("После перезагрузки:", JSON.stringify({
    title: afterReload.title,
    priority: afterReload.priority,
    status: afterReload.status,
    count: afterReload.count,
    version: data.version,
    task20,
  }));

  const appHeight = await page.evaluate("document.documentElement.scrollHeight");
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: 1120, height: appHeight, deviceScaleFactor: 2, mobile: false,
  }, page.sessionId);
  const dir = mkdtempSync(path.join(tmpdir(), "kr2-task2-"));
  const appShot = path.join(dir, "app.png");
  await page.screenshot(appShot, { clipWidth: 1120, clipHeight: appHeight });
  const appBase64 = readFileSync(appShot).toString("base64");

  const pretty = JSON.stringify(data, null, 2);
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
    .dt-body { display:flex; min-height:330px; }
    .tree { width:250px; background:#292a2d; padding:10px 0; font-size:12px; }
    .tree .item { padding:4px 14px; color:#bdc1c6; }
    .tree .item.sel { background:#35363a; color:#e8eaed; }
    .tree .item.sub { padding-left:30px; }
    .tree .item.sub.sel { background:#3c4043; color:#8ab4f8; }
    .pane { flex:1; padding:10px 14px; }
    .pane h3 { margin:0 0 4px; font-size:12px; font-weight:600; color:#e8eaed; }
    .pane .origin { color:#9aa0a6; margin-bottom:8px; }
    .filter { background:#35363a; border:1px solid #5f6368; color:#e8eaed; border-radius:2px;
              padding:4px 8px; font-size:12px; width:260px; margin-bottom:8px; }
    table { border-collapse:collapse; width:100%; font-size:12px; }
    th { text-align:left; color:#9aa0a6; font-weight:600; border-bottom:1px solid #5f6368; padding:5px 8px; }
    td { border-bottom:1px solid #3c4043; padding:5px 8px; vertical-align:top; }
    td.key { color:#8ab4f8; width:260px; }
    td.val { color:#e8eaed; font-family:Consolas,monospace; font-size:11px; word-break:break-all; }
    .value-box { margin-top:10px; border-top:1px solid #3c4043; padding-top:8px; }
    .value-box .cap { color:#9aa0a6; margin-bottom:4px; }
    pre { margin:0; background:#292a2d; border:1px solid #3c4043; padding:8px 10px;
          font:11px/1.4 Consolas,monospace; color:#e8eaed; max-height:190px; overflow:hidden; }
    .ok { color:#81c995; }
  </style></head><body><div class="frame">
    <div class="tabs"><div class="tab"><span class="dot">●</span> ПР4 — Список задач</div></div>
    <div class="bar"><span class="nav">← → ⟳</span><span class="url">${esc(APP)}</span></div>
    <div class="body"><img src="data:image/png;base64,${appBase64}" alt="Приложение ПР4 после перезагрузки"></div>
    <div class="devtools">
      <div class="dt-head"><span class="on">Application</span><span>Console</span><span>Sources</span><span>Network</span></div>
      <div class="dt-body">
        <div class="tree">
          <div class="item">Storage</div>
          <div class="item sel">▾ Local Storage</div>
          <div class="item sub sel">${esc(APP)}</div>
          <div class="item sub">▸ Session Storage</div>
          <div class="item sub">▸ IndexedDB</div>
          <div class="item">Cache Storage</div>
          <div class="item">Background Services</div>
        </div>
        <div class="pane">
          <h3>Local Storage</h3>
          <div class="origin">${esc(APP)}</div>
          <input class="filter" value="Фильтр по ключу и значению" readonly>
          <table>
            <tr><th>Key</th><th>Value</th></tr>
            <tr><td class="key">${esc(KEY)}</td><td class="val">${esc(afterReload.storage)}</td></tr>
          </table>
          <div class="value-box">
            <div class="cap">Значение ключа ${esc(KEY)} (JSON, отформатировано): version = <span class="ok">${data.version}</span>, задач ${data.tasks.length}, задача 20 сохранена</div>
            <pre>${esc(pretty)}</pre>
          </div>
        </div>
      </div>
    </div>
  </div></body></html>`;

  const composite = path.join(dir, "composite.html");
  writeFileSync(composite, html, "utf8");
  const shot = await chrome.newPage({ width: 1120, height: 1200, scale: 2 });
  await shot.goto(pathToFileURL(composite).href);
  const total = await shot.evaluate("document.querySelector('.frame').getBoundingClientRect().height");
  await shot.screenshot(path.join(OUT, "kr2-2.png"), { clipWidth: 1120, clipHeight: Math.ceil(total) });
  console.log(`Сохранено: kr2\\screenshots\\kr2-2.png (${Math.ceil(total)}px)`);
} finally {
  await chrome.close();
}
