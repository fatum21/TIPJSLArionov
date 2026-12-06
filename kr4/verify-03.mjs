// КР4, задание 3: программная генерация SQL по фильтру.
import { buildListTasksQuery } from '../practice-12/src/query-builders.js';

const filters = { completed: false };
const query = buildListTasksQuery(filters);
console.log('Фильтр:', JSON.stringify(filters));
console.log('');
console.log('Сгенерированный SQL:');
console.log(query.text);
console.log('');
console.log('Параметры (values):', JSON.stringify(query.values));
console.log('');
console.log('Проверка: id, title, completed, priority, category_id AS "categoryId"');
console.log('Плейсхолдеры:', query.text.match(/\$\d+/g).join(', '));
