import { ApiError } from './errors.js';

const PRIORITIES = new Set(['low', 'medium', 'high']);
const ALLOWED = new Set(['title', 'priority', 'categoryId']);

// Проверка тела POST /api/tasks. Возвращает новый нормализованный объект.
export function validateTaskDraft(value, categoryIds) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Тело запроса должно быть JSON-объектом.', {
      body: 'Ожидается объект.',
    });
  }

  const details = Object.create(null);
  const result = {};

  if (typeof value.title !== 'string') {
    details.title = 'Название должно быть строкой.';
  } else {
    const title = value.title.trim();
    if (title.length < 1 || title.length > 100) {
      details.title = 'Название должно содержать от 1 до 100 символов после trim().';
    } else {
      result.title = title;
    }
  }

  if (!PRIORITIES.has(value.priority)) {
    details.priority = 'Приоритет должен быть low, medium или high.';
  } else {
    result.priority = value.priority;
  }

  if (!Number.isInteger(value.categoryId) || !(categoryIds instanceof Set) || !categoryIds.has(value.categoryId)) {
    details.categoryId = 'Категория должна существовать; нужен положительный целый id.';
  } else {
    result.categoryId = value.categoryId;
  }

  for (const key of Object.keys(value)) {
    if (!ALLOWED.has(key)) details[key] = `Поле ${key} не поддерживается.`;
  }

  if (Object.keys(details).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте поля запроса.', details);
  }
  return result;
}
