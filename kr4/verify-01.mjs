// КР4, задание 1: фактический PATCH-запрос к API ПР12 (PostgreSQL).
const base = process.env.KR4_API_URL ?? 'http://127.0.0.1:5505';
const url = `${base}/api/tasks/4`;
const payload = { title: 'Подготовить модель задач', completed: true };
const response = await fetch(url, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
const body = await response.text();
console.log(`PATCH ${url}`);
console.log(`Content-Type: application/json`);
console.log(`Тело запроса: ${JSON.stringify(payload)}`);
console.log('');
console.log(`HTTP ${response.status} ${response.statusText}`);
console.log(`content-type: ${response.headers.get('content-type')}`);
console.log('');
console.log(JSON.stringify(JSON.parse(body), null, 2));

const check = await fetch(url);
const current = await check.json();
console.log('');
console.log('Повторное чтение GET /api/tasks/4:');
console.log(JSON.stringify(current, null, 2));

if (response.status !== 200 || current.data?.completed !== true) {
  console.error('Ожидались статус 200 и сохранённое значение completed=true.');
  process.exitCode = 1;
}
