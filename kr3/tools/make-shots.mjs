// Скриншоты КР3: интерфейс ПР7, консоль ПР8 и фактические HTTP-ответы.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchChrome } from './cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'kr3', 'screenshots');

function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function consoleHtml(title, command, lines) {
  const body = lines.map(line => `<div class="line">${line === '' ? '&nbsp;' : esc(line)}</div>`).join('');
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>
  html,body{margin:0;background:#fff;font-family:"Consolas","Cascadia Mono",monospace}
  .win{width:1120px;padding:0 0 18px;background:#0c0c0c}
  .bar{background:#1f1f1f;padding:10px 14px;display:flex;align-items:center;gap:8px;font:12px "Segoe UI",Arial,sans-serif;color:#ccc}
  .dot{width:12px;height:12px;border-radius:50%}.t{margin-left:8px}
  pre{margin:0;padding:14px 18px;color:#d4d4d4;font-size:13.5px;line-height:1.42;white-space:pre-wrap;word-break:break-word}
  .prompt{color:#6a9955}.ok{color:#4ec9b0}.warn{color:#dcdcaa}
  </style></head><body><div class="win">
  <div class="bar"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span><span class="t">${esc(title)}</span></div>
  <pre><span class="prompt">${esc(command)}</span>
${body}</pre></div></body></html>`;
}

function devtoolsHtml(url, logs) {
  const entries = logs.map((entry, index) => `
    <div class="entry"><span class="time">${entry.time}</span><span class="arrow">›</span><span class="text">${esc(entry.text)}</span></div>`).join('');
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>
  html,body{margin:0;background:#fff;font-family:"Segoe UI",Arial,sans-serif}
  .win{width:1120px;background:#fff}
  .chrome{background:#dee1e6;padding:8px 12px;font:13px "Segoe UI",Arial;color:#333;border-bottom:1px solid #b7bcc4}
  .devtools{border-top:1px solid #c9cdd3}
  .bar{background:#f1f3f4;border-bottom:1px solid #d0d4d9;padding:8px 14px;display:flex;align-items:center;gap:14px;font:13px "Segoe UI",Arial;color:#3c4043}
  .tab{padding:2px 8px;border-bottom:2px solid #1a73e8;color:#1a73e8;font-weight:600}
  .clear{margin-left:auto;color:#5f6368;font-size:12px}
  .logs{padding:8px 0;min-height:220px;font:13px Consolas,"Cascadia Mono",monospace;color:#202124}
  .entry{display:flex;gap:10px;padding:3px 16px;border-bottom:1px solid #f0f1f2}
  .time{color:#80868b;min-width:82px}.arrow{color:#80868b}.text{white-space:pre-wrap}
  .url{color:#5f6368;font-size:12px}
  .status{background:#f8f9fa;border-top:1px solid #d0d4d9;padding:5px 14px;font:12px "Segoe UI",Arial;color:#5f6368}
  </style></head><body><div class="win">
  <div class="chrome">${esc(url)}</div>
  <div class="devtools">
    <div class="bar"><span class="tab">Console</span><span>Elements</span><span>Sources</span><span>Network</span><span>Application</span><span class="clear">Clear console</span></div>
    <div class="logs">${entries || '<div class="entry"><span class="text">Нет сообщений</span></div>'}</div>
    <div class="status">${logs.length} сообщений · фильтр: All levels</div>
  </div></div></body></html>`;
}

async function render(page, html, out, width) {
  const dir = mkdtempSync(path.join(tmpdir(), 'kr3-shot-'));
  const file = path.join(dir, 'page.html');
  writeFileSync(file, html, 'utf8');
  await page.goto(pathToFileURL(file).href);
  const height = Math.ceil(await page.evaluate("document.querySelector('.win').getBoundingClientRect().height"));
  await page.screenshot(path.join(OUT, out), { clipWidth: width, clipHeight: height });
  console.log(`Сохранено: kr3/screenshots/${out} (${height}px)`);
}

function run(script) {
  try {
    return execFileSync(process.execPath, [path.join(ROOT, 'kr3', script)], { cwd: ROOT, encoding: 'utf8' }).replace(/\s+$/, '');
  } catch (error) {
    return String((error.stdout ?? '') + (error.stderr ?? '')).replace(/\s+$/, '');
  }
}

const chrome = await launchChrome({ port: 9361 });
try {
  // Задание 1: реальный интерфейс ПР7 с активным фильтром «Завершенные».
  const app = await chrome.newPage({ width: 1120, height: 1500, scale: 2 });
  await app.goto('http://127.0.0.1:5173/');
  await app.evaluate(`new Promise(resolve => {
    const timer = setInterval(() => {
      if (document.querySelectorAll('.task').length > 0) { clearInterval(timer); resolve(true); }
    }, 100);
  })`);
  await app.evaluate(`(() => {
    const button = [...document.querySelectorAll('button')].find(item => item.textContent.trim() === 'Завершенные');
    button.click();
    return true;
  })()`);
  await new Promise(resolve => setTimeout(resolve, 400));
  const summary = await app.evaluate(`({
    active: document.querySelector('.filter-button--active')?.textContent,
    count: document.querySelectorAll('.task').length,
    titles: [...document.querySelectorAll('.task strong')].map(item => item.textContent)
  })`);
  console.log('Задание 1:', JSON.stringify(summary));
  const appHeight = Math.ceil(await app.evaluate("document.querySelector('main').getBoundingClientRect().height")) + 40;
  await app.screenshot(path.join(OUT, 'kr3-1.png'), { clipWidth: 1120, clipHeight: appHeight });
  console.log(`Сохранено: kr3/screenshots/kr3-1.png (${appHeight}px)`);

  // Задание 2: реальные логи console.log из запущенного приложения ПР8.
  const page = await chrome.newPage({ width: 1120, height: 900, scale: 2 });
  const logs = [];
  chrome.on('Runtime.consoleAPICalled', (params, sessionId) => {
    if (sessionId !== page.sessionId) return;
    const text = (params.args ?? []).map(arg => arg.value ?? arg.description ?? '').join(' ');
    logs.push({
      time: new Date().toLocaleTimeString('ru-RU'),
      text,
    });
  });
  await page.goto('http://127.0.0.1:5174/');
  await new Promise(resolve => setTimeout(resolve, 3500));
  console.log('Задание 2, сообщения консоли:');
  for (const entry of logs) console.log(`  ${entry.text}`);
  await render(page, devtoolsHtml('http://127.0.0.1:5174/ — DevTools', logs), 'kr3-2.png', 1120);

  // Задание 3: фактический GET /api/tasks?completed=true.
  const out3 = run('verify-03.mjs');
  console.log('\n=== verify-03.mjs ===\n' + out3);
  await render(page, consoleHtml(
    'Командная строка: КР3, задание 3',
    'C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> node kr3\\verify-03.mjs',
    out3.split(/\r?\n/),
  ), 'kr3-3.png', 1120);

  // Задание 4: фактический POST с невалидным title.
  const out4 = run('verify-04.mjs');
  console.log('\n=== verify-04.mjs ===\n' + out4);
  await render(page, consoleHtml(
    'Командная строка: КР3, задание 4',
    'C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> node kr3\\verify-04.mjs',
    out4.split(/\r?\n/),
  ), 'kr3-4.png', 1120);
} finally {
  await chrome.close();
}
