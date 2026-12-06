import { ApiError } from './errors.js';

const ALLOWED = new Set(['completed', 'priority', 'categoryId', 'q']);
const PRIORITIES = new Set(['low', 'medium', 'high']);

// raw: строка; результат: безопасное положительное целое либо null.
export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

// URLSearchParams -> { completed: boolean|null, priority: string|null,
// categoryId: number|null, q: string }. Ошибка: ApiError(400, 'INVALID_QUERY', ...).
export function parseFilters(searchParams) {
  for (const name of searchParams.keys()) {
    if (!ALLOWED.has(name)) {
      throw new ApiError(400, 'INVALID_QUERY', `Неизвестный параметр: ${name}.`);
    }
    if (searchParams.getAll(name).length > 1) {
      throw new ApiError(400, 'INVALID_QUERY', `Параметр ${name} указан более одного раза.`);
    }
  }

  let completed = null;
  if (searchParams.has('completed')) {
    const raw = searchParams.get('completed');
    if (raw !== 'true' && raw !== 'false') {
      throw new ApiError(400, 'INVALID_QUERY', 'completed должен быть true или false.');
    }
    completed = raw === 'true';
  }

  let priority = null;
  if (searchParams.has('priority')) {
    const raw = searchParams.get('priority');
    if (!PRIORITIES.has(raw)) {
      throw new ApiError(400, 'INVALID_QUERY', 'priority должен быть low, medium или high.');
    }
    priority = raw;
  }

  let categoryId = null;
  if (searchParams.has('categoryId')) {
    const raw = searchParams.get('categoryId');
    if (!/^[1-9]\d*$/.test(raw)) {
      throw new ApiError(400, 'INVALID_QUERY', 'categoryId должен быть положительным целым.');
    }
    categoryId = Number(raw);
    if (!Number.isSafeInteger(categoryId)) {
      throw new ApiError(400, 'INVALID_QUERY', 'categoryId вне допустимого диапазона.');
    }
  }

  const q = (searchParams.get('q') ?? '').trim();
  if (q.length > 100) {
    throw new ApiError(400, 'INVALID_QUERY', 'q не должен быть длиннее 100 символов.');
  }

  return { completed, priority, categoryId, q };
}
