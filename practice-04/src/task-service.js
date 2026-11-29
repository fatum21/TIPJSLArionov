// ПР4. Операции над задачами. Логика перенесена из ПР2–ПР3 и дополнена updateTask.
// Все изменяющие операции возвращают новый массив и не меняют входные данные.
// При ошибке возвращается { ok: false, error: "..." }.

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

function isValidId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function normalizeTitle(title) {
  if (typeof title !== "string") return null;
  const normalized = title.trim();
  if (normalized.length < 1 || normalized.length > 100) return null;
  return normalized;
}

function isValidPriority(priority) {
  return ALLOWED_PRIORITIES.has(priority);
}

function failure(message) {
  return { ok: false, error: message };
}

export function createTask(id, title, priority = "medium") {
  if (!isValidId(id)) {
    return failure("Ошибка: id должен быть положительным безопасным целым числом");
  }
  const normalized = normalizeTitle(title);
  if (normalized === null) {
    return failure("Ошибка: название должно содержать от 1 до 100 символов");
  }
  if (!isValidPriority(priority)) {
    return failure("Ошибка: приоритет должен быть low, medium или high");
  }
  return {
    ok: true,
    task: { id, title: normalized, completed: false, priority },
  };
}

export function findTaskById(tasks, id) {
  return tasks.find((task) => task.id === id);
}

export function getPendingTasks(tasks) {
  return tasks.filter((task) => task.completed === false);
}

export function getTaskTitles(tasks) {
  return tasks.map((task) => task.title);
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed === true).length;
  const pending = total - completed;
  const progress = total === 0 ? 0 : (completed / total) * 100;
  return { total, completed, pending, progress };
}

export function addTask(tasks, id, title, priority = "medium") {
  const created = createTask(id, title, priority);
  if (!created.ok) return created;
  if (findTaskById(tasks, id)) {
    return failure(`Ошибка: задача с id = ${id} уже существует`);
  }
  return { ok: true, tasks: [...tasks, created.task] };
}

export function setTaskCompleted(tasks, id, completed) {
  if (!isValidId(id)) {
    return failure("Ошибка: id должен быть положительным безопасным целым числом");
  }
  if (completed !== true && completed !== false) {
    return failure("Ошибка: completed должен быть строго true или false");
  }
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) {
    return failure(`Ошибка: задача с id = ${id} не найдена`);
  }
  const nextTasks = tasks.slice();
  nextTasks[index] = { ...tasks[index], completed };
  return { ok: true, tasks: nextTasks };
}

export function renameTask(tasks, id, title) {
  if (!isValidId(id)) {
    return failure("Ошибка: id должен быть положительным безопасным целым числом");
  }
  const normalized = normalizeTitle(title);
  if (normalized === null) {
    return failure("Ошибка: название должно содержать от 1 до 100 символов");
  }
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) {
    return failure(`Ошибка: задача с id = ${id} не найдена`);
  }
  const nextTasks = tasks.slice();
  nextTasks[index] = { ...tasks[index], title: normalized };
  return { ok: true, tasks: nextTasks };
}

export function removeTask(tasks, id) {
  if (!isValidId(id)) {
    return failure("Ошибка: id должен быть положительным безопасным целым числом");
  }
  if (!findTaskById(tasks, id)) {
    return failure(`Ошибка: задача с id = ${id} не найдена`);
  }
  return { ok: true, tasks: tasks.filter((task) => task.id !== id) };
}

export function updateTask(tasks, id, title, priority) {
  if (!isValidId(id)) {
    return failure("Ошибка: id должен быть положительным безопасным целым числом");
  }
  const normalized = normalizeTitle(title);
  if (normalized === null) {
    return failure("Ошибка: название должно содержать от 1 до 100 символов");
  }
  if (!isValidPriority(priority)) {
    return failure("Ошибка: приоритет должен быть low, medium или high");
  }
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) {
    return failure(`Ошибка: задача с id = ${id} не найдена`);
  }
  const nextTasks = tasks.slice();
  // Меняются только title и priority; id и completed сохраняются.
  nextTasks[index] = { ...tasks[index], title: normalized, priority };
  return { ok: true, tasks: nextTasks };
}
