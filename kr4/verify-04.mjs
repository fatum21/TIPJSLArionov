// КР4, задание 4: интеграционный тест слоя хранения с PostgreSQL.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', 'practice-12');
const env = {
  ...process.env,
  DATABASE_URL: process.env.DATABASE_URL || 'postgres://tip_app:tippass@127.0.0.1:55432/tip_tasks',
};
console.log('Команда: npm run check:db');
console.log('DATABASE_URL: postgres://tip_app:***@127.0.0.1:55432/tip_tasks');
console.log('');
const result = spawnSync('node', ['--test', 'checks/database.test.js'], {
  cwd: root,
  env,
  encoding: 'utf8',
});
process.stdout.write(result.stdout || '');
process.stdout.write(result.stderr || '');
console.log(`\nКод завершения: ${result.status}`);
process.exitCode = result.status ?? 1;
