// КР3, задание 4: фактический POST-запрос с невалидным title.
const base = process.env.KR3_WRITE_API_URL ?? 'http://127.0.0.1:5508';
const url = `${base}/api/tasks`;
const payload = { title: '   ', priority: 'high', categoryId: 2 };
const response = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
const body = await response.text();
console.log(`POST ${url}`);
console.log(`Content-Type: application/json`);
console.log(`Тело запроса: ${JSON.stringify(payload)}`);
console.log('');
console.log(`HTTP ${response.status} ${response.statusText}`);
console.log(`content-type: ${response.headers.get('content-type')}`);
console.log('');
const data = JSON.parse(body);
console.log(JSON.stringify(data, null, 2));

if (response.status !== 400 || data.error?.code !== 'VALIDATION_ERROR' || !data.error?.details?.title) {
  console.error('Ожидались статус 400, код VALIDATION_ERROR и описание ошибки title.');
  process.exitCode = 1;
}
