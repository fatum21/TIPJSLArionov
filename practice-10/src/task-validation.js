import { ApiError } from './errors.js';

const PRIORITIES = new Set(['low', 'medium', 'high']);
const POST_FIELDS = new Set(['title', 'priority', 'categoryId']);
const PATCH_FIELDS = new Set(['title', 'priority', 'categoryId', 'completed']);

// Возвращает НОВЫЙ объект только с нормализованными разрешёнными полями.
// partial=false: title, priority, categoryId обязательны; completed/id запрещены.
// partial=true: хотя бы одно из title, priority, categoryId, completed; id запрещён.
export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Тело запроса должно быть JSON-объектом.', {
      body: 'Ожидается объект.',
    });
  }

  // details создаётся без прототипа, чтобы имя __proto__ было обычным ключом.
  const details = Object.create(null);
  const allowed = partial ? PATCH_FIELDS : POST_FIELDS;
  const result = {};

  for (const key of Object.keys(value)) {
    if (key === 'id') {
      details.id = 'Поле id назначается сервером и не принимается.';
    } else if (!allowed.has(key)) {
      details[key] = `Поле ${key} не поддерживается.`;
    }
  }

  if (Object.hasOwn(value, 'title')) {
    const raw = value.title;
    if (typeof raw !== 'string') {
      details.title = 'Название должно быть строкой.';
    } else {
      const title = raw.trim();
      if (title.length < 1 || title.length > 100) {
        details.title = 'Название должно содержать от 1 до 100 символов.';
      } else {
        result.title = title;
      }
    }
  } else if (!partial) {
    details.title = 'Поле title обязательно.';
  }

  if (Object.hasOwn(value, 'priority')) {
    if (!PRIORITIES.has(value.priority)) {
      details.priority = 'Приоритет должен быть low, medium или high.';
    } else {
      result.priority = value.priority;
    }
  } else if (!partial) {
    details.priority = 'Поле priority обязательно.';
  }

  if (Object.hasOwn(value, 'categoryId')) {
    const categoryId = value.categoryId;
    const known = categoryIds instanceof Set && categoryIds.has(categoryId);
    if (!Number.isInteger(categoryId) || categoryId <= 0 || !known) {
      details.categoryId = 'Категория должна существовать; нужен положительный целый id.';
    } else {
      result.categoryId = categoryId;
    }
  } else if (!partial) {
    details.categoryId = 'Поле categoryId обязательно.';
  }

  if (Object.hasOwn(value, 'completed')) {
    if (typeof value.completed !== 'boolean') {
      details.completed = 'Поле completed должно быть логическим значением.';
    } else {
      result.completed = value.completed;
    }
  }

  if (partial && Object.keys(value).length === 0) {
    details.body = 'Нужно хотя бы одно изменение.';
  }

  if (Object.keys(details).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте поля запроса.', details);
  }
  return result;
}
