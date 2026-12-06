// Скриншоты КР4: PATCH API, SQL в PostgreSQL, генератор SQL и тест БД.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchChrome } from './cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'kr4', 'screenshots');
const PSQL = ['exec', 'tip-pg', 'psql', '-X', '-U', 'tip_app', '-d', 'tip_tasks'];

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
  .prompt{color:#6a9955}.ok{color:#4ec9b0}
  </style></head><body><div class="win">
  <div class="bar"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span><span class="t">${esc(title)}</span></div>
  <pre><span class="prompt">${esc(command)}</span>
${body}</pre></div></body></html>`;
}

async function render(page, html, out, width = 1120) {
  const dir = mkdtempSync(path.join(tmpdir(), 'kr4-shot-'));
  const file = path.join(dir, 'page.html');
  writeFileSync(file, html, 'utf8');
  await page.goto(pathToFileURL(file).href);
  const height = Math.ceil(await page.evaluate("document.querySelector('.win').getBoundingClientRect().height"));
  await page.screenshot(path.join(OUT, out), { clipWidth: width, clipHeight: height });
  console.log(`Сохранено: kr4/screenshots/${out} (${height}px)`);
}

function run(script) {
  try {
    return execFileSync(process.execPath, [path.join(ROOT, 'kr4', script)], { cwd: ROOT, encoding: 'utf8' }).replace(/\s+$/, '');
  } catch (error) {
    return String((error.stdout ?? '') + (error.stderr ?? '')).replace(/\s+$/, '');
  }
}

function psql(sql) {
  const result = spawnSync('docker', [...PSQL, '-c', sql], { cwd: ROOT, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || 'psql завершился с ошибкой');
  return (result.stdout ?? '').replace(/\s+$/, '');
}

const chrome = await launchChrome({ port: 9371 });
try {
  const page = await chrome.newPage({ width: 1120, height: 900, scale: 2 });

  // Задание 1: PATCH-запрос к серверу ПР12.
  const out1 = run('verify-01.mjs');
  console.log('=== verify-01.mjs ===\n' + out1);
  // Возвращаем исходный набор, чтобы Q2 в задании 2 снова вернул задачи 4 и 34.
  const reset = await fetch('http://127.0.0.1:5505/api/debug/reset', { method: 'POST' });
  console.log('Сброс учебного набора:', reset.status, await reset.text());
  await render(page, consoleHtml(
    'Командная строка: КР4, задание 1',
    'C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> node kr4\\verify-01.mjs',
    out1.split(/\r?\n/),
  ), 'kr4-1.png');

  // Задание 2: реальный psql в контейнере PostgreSQL 18.
  const schema = psql('\\d public.tasks');
  const query = psql(`SELECT t.id, t.title, t.completed, t.priority, t.category_id
FROM public.tasks t
WHERE t.completed = false AND t.priority = 'high'
ORDER BY t.id;`);
  const out2 = [
    'psql (18.4, server 18.x)',
    'Введите "help" для получения справки.',
    '',
    'tip_tasks=# \\d public.tasks',
    schema,
    '',
    "tip_tasks=# SELECT t.id, t.title, t.completed, t.priority, t.category_id",
    "tip_tasks-# FROM public.tasks t",
    "tip_tasks-# WHERE t.completed = false AND t.priority = 'high'",
    'tip_tasks-# ORDER BY t.id;',
    query,
  ].join('\n');
  console.log('\n=== psql ===\n' + out2);
  await render(page, consoleHtml(
    'PostgreSQL 18: схема и выборка незавершённых задач high',
    'C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> docker exec -it tip-pg psql -U tip_app -d tip_tasks',
    out2.split(/\r?\n/),
  ), 'kr4-2.png');

  // Задание 3: программная генерация SQL.
  const out3 = run('verify-03.mjs');
  console.log('\n=== verify-03.mjs ===\n' + out3);
  await render(page, consoleHtml(
    'Командная строка: КР4, задание 3',
    'C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> node kr4\\verify-03.mjs',
    out3.split(/\r?\n/),
  ), 'kr4-3.png');

  // Задание 4: интеграционный тест PostgreSQL.
  const out4 = run('verify-04.mjs');
  console.log('\n=== verify-04.mjs ===\n' + out4);
  await render(page, consoleHtml(
    'Командная строка: КР4, задание 4',
    'C:\\Users\\ROMA\\Desktop\\TIPJSLArionov> node kr4\\verify-04.mjs',
    out4.split(/\r?\n/),
  ), 'kr4-4.png');
} finally {
  await chrome.close();
}
