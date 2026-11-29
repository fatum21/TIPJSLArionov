export const STORAGE_VERSION = 1;

// Работа с хранилищем через переданный объект storage.
// Модуль не обращается к глобальному localStorage и перехватывает исключения.

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

function isTask(value) {
  return Boolean(
    value
    && typeof value === "object"
    && Number.isSafeInteger(value.id)
    && value.id > 0
    && typeof value.title === "string"
    && value.title.trim().length >= 1
    && value.title.trim().length <= 100
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority),
  );
}

function copyTasks(tasks) {
  return tasks.map((task) => ({ ...task }));
}

export function isValidTaskList(value) {
  if (!Array.isArray(value)) return false;
  if (!value.every(isTask)) return false;
  const ids = new Set(value.map((task) => task.id));
  return ids.size === value.length;
}

export function loadTasks(storage, key, fallbackTasks) {
  const fallback = copyTasks(fallbackTasks);
  let raw;
  try {
    raw = storage.getItem(key);
  } catch (error) {
    return {
      ok: false,
      source: "fallback",
      tasks: fallback,
      error: `Ошибка чтения хранилища: ${error.message}`,
    };
  }

  if (raw === null) {
    return { ok: true, source: "initial", tasks: fallback };
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (error) {
    return {
      ok: false,
      source: "fallback",
      tasks: fallback,
      error: `Сохранённые данные повреждены: ${error.message}`,
    };
  }

  if (!payload || typeof payload !== "object" || payload.version !== STORAGE_VERSION) {
    return {
      ok: false,
      source: "fallback",
      tasks: fallback,
      error: "Сохранённые данные имеют неизвестную версию.",
    };
  }

  if (!isValidTaskList(payload.tasks)) {
    return {
      ok: false,
      source: "fallback",
      tasks: fallback,
      error: "Сохранённые задачи не соответствуют схеме.",
    };
  }

  return { ok: true, source: "storage", tasks: copyTasks(payload.tasks) };
}

export function saveTasks(storage, key, tasks) {
  if (!isValidTaskList(tasks)) {
    return { ok: false, error: "Ошибка: некорректный список задач не сохранён." };
  }
  try {
    storage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, tasks }));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Ошибка записи в хранилище: ${error.message}` };
  }
}

export function removeSavedTasks(storage, key) {
  try {
    storage.removeItem(key);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Ошибка удаления из хранилища: ${error.message}` };
  }
}
