// КР2. Отрисовка фактического stdout проверочных скриптов в виде окна консоли.
// Playwright не требуется: локальный Chrome управляется через CDP (tools/cdp.mjs).
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launchChrome } from "./cdp.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = path.join(ROOT, "kr2", "screenshots");

function esc(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderHtml(title, command, lines) {
  const body = lines
    .map((line) => `<div class="line">${line === "" ? "&nbsp;" : esc(line)}</div>`)
    .join("");
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">
<style>
  html,body { margin:0; background:#ffffff; font-family:"Consolas","Cascadia Mono",monospace; }
  .win { width:1040px; padding:0 0 18px; background:#0c0c0c; }
  .bar { background:#1f1f1f; padding:10px 14px; display:flex; align-items:center; gap:8px;
         font:12px "Segoe UI",Arial,sans-serif; color:#cccccc; }
  .dot { width:12px; height:12px; border-radius:50%; }
  .t { margin-left:8px; }
  pre { margin:0; padding:14px 18px; color:#d4d4d4; font-size:14px; line-height:1.45;
        white-space:pre-wrap; word-break:break-word; }
  .prompt { color:#6a9955; }
</style></head><body>
  <div class="win">
    <div class="bar"><span class="dot" style="background:#ff5f57"></span>
      <span class="dot" style="background:#febc2e"></span>
      <span class="dot" style="background:#28c840"></span>
      <span class="t">${esc(title)}</span></div>
    <pre><span class="prompt">${esc(command)}</span>
${body}</pre>
  </div></body></html>`;
}

function run(script) {
  try {
    return execFileSync(process.execPath, [path.join(ROOT, "kr2", script)], {
      cwd: ROOT,
      encoding: "utf8",
    }).replace(/\s+$/, "");
  } catch (error) {
    return String((error.stdout ?? "") + (error.stderr ?? "")).replace(/\s+$/, "");
  }
}

const jobs = [
  {
    script: "verify-01.mjs",
    out: "kr2-1.png",
    title: "Командная строка: КР2, задание 1",
    command: "C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> node kr2\\verify-01.mjs",
  },
  {
    script: "verify-03.mjs",
    out: "kr2-3.png",
    title: "Командная строка: КР2, задание 3",
    command: "C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> node kr2\\verify-03.mjs",
  },
  {
    script: "verify-04.mjs",
    out: "kr2-4.png",
    title: "Командная строка: КР2, задание 4",
    command: "C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> node kr2\\verify-04.mjs",
  },
];

const chrome = await launchChrome({ port: 9341 });
try {
  const page = await chrome.newPage({ width: 1040, height: 600, scale: 2 });
  for (const job of jobs) {
    const output = run(job.script);
    console.log(`=== ${job.script} ===\n${output}\n`);
    const lines = output.split(/\r?\n/);
    const dir = mkdtempSync(path.join(tmpdir(), "kr2-shot-"));
    const file = path.join(dir, "page.html");
    writeFileSync(file, renderHtml(job.title, job.command, lines), "utf8");
    await page.goto(pathToFileURL(file).href);
    const height = Math.ceil(await page.evaluate(
      "document.querySelector('.win').getBoundingClientRect().height",
    ));
    await page.screenshot(path.join(OUT, job.out), { clipWidth: 1040, clipHeight: height });
    console.log(`Сохранено: kr2\\screenshots\\${job.out} (${height}px)`);
  }
} finally {
  await chrome.close();
}
