// КР3, задание 3: фактический GET-запрос к API ПР9.
const base = process.env.KR3_API_URL ?? 'http://127.0.0.1:5506';
const url = `${base}/api/tasks?completed=true`;
const response = await fetch(url);
const body = await response.text();
const data = JSON.parse(body);
console.log(`GET ${url}`);
console.log(`HTTP ${response.status} ${response.statusText}`);
console.log(`content-type: ${response.headers.get('content-type')}`);
console.log('');
console.log(`Найдено задач: ${data.meta.total}`);
console.log(`Фильтр: completed=${data.meta.filters.completed}`);
console.log(`id выполненных задач: [${data.data.map(task => task.id).join(', ')}]`);
console.log('');
console.log(JSON.stringify(data, null, 2));

if (response.status !== 200 || data.meta?.total !== 5) {
  console.error('Ожидались статус 200 и 5 выполненных задач.');
  process.exitCode = 1;
}
