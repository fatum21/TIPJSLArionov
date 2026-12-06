// Чистые функции: без React, DOM, сети, случайных значений и изменения аргументов.
// Точные контракты и допустимые входы приведены в методичке.
const PRIORITIES = ['low', 'medium', 'high'];

function normalizeTitle(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateTaskDraft(draft, categories) {
  const errors = {};
  const source = draft && typeof draft === 'object' && !Array.isArray(draft) ? draft : {};
  const title = normalizeTitle(source.title);
  if (title.length < 1 || title.length > 100) {
    errors.title = 'Название должно содержать от 1 до 100 символов.';
  }
  const priority = source.priority;
  if (!PRIORITIES.includes(priority)) {
    errors.priority = 'Выберите приоритет: low, medium или high.';
  }
  let categoryId = null;
  if (typeof source.categoryId === 'number' && Number.isInteger(source.categoryId)) {
    categoryId = source.categoryId;
  } else if (typeof source.categoryId === 'string' && /^[1-9]\d*$/.test(source.categoryId)) {
    categoryId = Number(source.categoryId);
  }
  const knownCategory = Array.isArray(categories)
    && categories.some(category => category.id === categoryId);
  if (!knownCategory) {
    errors.categoryId = 'Выберите существующую категорию.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    value: { title, priority, categoryId },
    errors,
  };
}

export function selectTasks(tasks, filters) {
  const q = typeof filters.q === 'string' ? filters.q.trim().toLocaleLowerCase('ru-RU') : '';
  return tasks.filter(task => {
    if (q && !task.title.toLocaleLowerCase('ru-RU').includes(q)) return false;
    if (filters.completed === 'true' && task.completed !== true) return false;
    if (filters.completed === 'false' && task.completed !== false) return false;
    if (filters.priority && task.priority !== filters.priority) return false;
    if (filters.categoryId && String(task.categoryId) !== String(filters.categoryId)) return false;
    return true;
  });
}

export function getTaskStats(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}

function assertTaskValue(value) {
  if (!value || typeof value !== 'object') throw new TypeError('Нужен объект задачи.');
}

export function addTask(tasks, value, id) {
  assertTaskValue(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw new TypeError('id должен быть положительным целым.');
  if (tasks.some(task => task.id === id)) throw new Error('Задача с таким id уже существует.');
  return [...tasks, { id, title: value.title, priority: value.priority, categoryId: value.categoryId, completed: false }];
}

export function updateTask(tasks, id, value) {
  if (!tasks.some(task => task.id === id)) return tasks;
  return tasks.map(task => task.id === id
    ? { ...task, title: value.title, priority: value.priority, categoryId: value.categoryId }
    : task);
}

export function toggleTask(tasks, id) {
  if (!tasks.some(task => task.id === id)) return tasks;
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
}

export function removeTask(tasks, id) {
  if (!tasks.some(task => task.id === id)) return tasks;
  return tasks.filter(task => task.id !== id);
}
