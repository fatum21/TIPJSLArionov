// Сборка общего сайта контрольных работ: статические страницы, скриншоты,
// DOCX, демонстрационное приложение ПР4 и собранное приложение ПР7.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const site = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(site, '..');
const dist = path.join(root, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(path.join(dist, 'docs'), { recursive: true });
mkdirSync(path.join(dist, 'screenshots'), { recursive: true });
mkdirSync(path.join(dist, 'downloads'), { recursive: true });

// 1. Статические страницы сайта.
for (const file of ['index.html', 'kr1.html', 'kr2.html', 'kr3.html', 'kr4.html', 'style.css', 'kr1.js', 'kr4.js']) {
  cpSync(path.join(site, file), path.join(dist, file));
}

writeFileSync(
  path.join(dist, '404.html'),
  '<!doctype html><html lang="ru"><meta charset="utf-8"><title>Страница не найдена</title>' +
    '<body style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:80px auto;padding:0 20px">' +
    '<h1>Страница не найдена</h1><p><a href="/TIPJSLArionov/">Вернуться на главную</a></p></body></html>',
  'utf8',
);

// 2. Скриншоты контрольных работ.
for (const report of ['kr1', 'kr2', 'kr3', 'kr4']) {
  const source = path.join(root, report, 'screenshots');
  if (existsSync(source)) {
    cpSync(source, path.join(dist, 'screenshots', report), { recursive: true });
  }
}
const shot4 = path.join(root, 'practice-03', 'screenshots', 'screenshot4.png');
if (existsSync(shot4)) {
  cpSync(shot4, path.join(dist, 'screenshots', 'kr1', 'screenshot4.png'));
}

// 3. Заполненные DOCX.
for (const report of ['kr1', 'kr2', 'kr3', 'kr4']) {
  const folder = path.join(root, report);
  const file = existsSync(folder)
    ? readdirSync(folder).find(name => name.toLowerCase().endsWith('.docx'))
    : undefined;
  if (file) cpSync(path.join(folder, file), path.join(dist, 'docs', report + '.docx'));
}

// 4. Архивы контрольных работ для скачивания.
for (const name of ['kr3', 'kr4']) {
  const file = path.join(root, 'downloads', name + '.zip');
  if (existsSync(file)) cpSync(file, path.join(dist, 'downloads', name + '.zip'));
}

// 5. Живая форма ПР4 (обычные ES-модули, без сборки).
cpSync(path.join(root, 'practice-04'), path.join(dist, 'demo', 'practice-04'), {
  recursive: true,
  filter: source => !source.includes('node_modules'),
});

// 6. Сборка React-приложения ПР7 с относительными путями.
execFileSync(
  process.platform === 'win32' ? 'npm.cmd' : 'npm',
  ['run', 'build', '--', '--base=./', '--outDir=../dist/demo/practice-07', '--emptyOutDir'],
  { cwd: path.join(root, 'practice-07'), stdio: 'inherit', shell: process.platform === 'win32' },
);

console.log('Сайт собран в', dist);
