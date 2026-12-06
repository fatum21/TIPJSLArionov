import { createApp } from './app.js';

// Демонстрационный запуск для КР3: тот же API ПР9 плюс POST /api/tasks.
const raw = process.argv[2] ?? process.env.API_PORT ?? '5508';
const port = Number(raw);
if (!/^\d+$/.test(raw) || !Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error('Порт должен быть целым числом от 1024 до 65535.');
  process.exit(1);
}
const server = createApp({ enableWrite: true }).listen(port, '127.0.0.1', () => {
  console.log(`Демонстрационный API ПР9 + POST: http://127.0.0.1:${port}/api`);
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Порт ${port} занят.` : error.message);
  process.exitCode = 1;
});
