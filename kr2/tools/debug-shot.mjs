import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { launchChrome } from "./cdp.mjs";

const ROOT = "C:\\Users\\ROMA\\Desktop\\TIPJSLArionov";
const out = execFileSync(process.execPath, [path.join(ROOT, "kr2", "verify-01.mjs")], {
  cwd: ROOT, encoding: "utf8",
}).replace(/\s+$/, "");
const lines = out.split(/\r?\n/);
console.log("lines:", lines.length, JSON.stringify(lines));

const body = lines.map((l) => `<div class="line">${l === "" ? "&nbsp;" : l}</div>`).join("\n");
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#fff;font-family:Consolas,monospace}
.win{width:1040px;padding:0 0 18px;background:#0c0c0c}
.bar{background:#1f1f1f;padding:10px 14px;color:#ccc;font:12px Arial}
pre{margin:0;padding:14px 18px;color:#d4d4d4;font-size:14px;line-height:1.45;white-space:pre-wrap}
</style></head><body><div class="win"><div class="bar">Заголовок окна</div><pre>${body}</pre></div></body></html>`;
const file = path.join(ROOT, "kr2", "screenshots", "_debug.html");
writeFileSync(file, html, "utf8");

const chrome = await launchChrome({ port: 9351 });
try {
  const page = await chrome.newPage({ width: 1040, height: 600, scale: 2 });
  await page.goto(pathToFileURL(file).href);
  const metrics = await page.evaluate("JSON.stringify({h: document.querySelector('.win').getBoundingClientRect().height, body: document.body.scrollHeight, lines: document.querySelectorAll('.line').length, dpr: devicePixelRatio, innerW: innerWidth, innerH: innerHeight})");
  console.log("metrics:", metrics);
  await page.screenshot(path.join(ROOT, "kr2", "screenshots", "_debug.png"), { clipWidth: 1040, clipHeight: 600 });
} finally {
  await chrome.close();
}
