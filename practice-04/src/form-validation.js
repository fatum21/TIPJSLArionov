// ПР4. Чистая проверка черновика формы.
// Функция не обращается к DOM, форме и localStorage и не меняет входные данные.
const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

function isValidId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

// draft: { id, title, priority }; editingId: null либо id редактируемой задачи.
export function validateTaskDraft(draft, tasks, editingId = null) {
  const errors = {};
  const source = draft ?? {};

  let id = null;
  if (editingId === null) {
    id = Number(source.id);
    if (!isValidId(id)) {
      errors.id = "Идентификатор должен быть положительным целым числом.";
    } else if (tasks.some((task) => task.id === id)) {
      errors.id = `Задача с id = ${id} уже существует.`;
    }
  } else {
    id = editingId;
    if (!isValidId(id) || !tasks.some((task) => task.id === id)) {
      errors.id = `Задача с id = ${id} не найдена.`;
    }
  }

  let title = null;
  if (typeof source.title !== "string") {
    errors.title = "Название должно быть строкой.";
  } else {
    title = source.title.trim();
    if (title.length < 1) {
      errors.title = "Название не может состоять только из пробелов.";
    } else if (title.length > 100) {
      errors.title = "Название не должно быть длиннее 100 символов.";
    }
  }

  let priority = null;
  if (!ALLOWED_PRIORITIES.has(source.priority)) {
    errors.priority = "Приоритет должен быть low, medium или high.";
  } else {
    priority = source.priority;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: { id, title, priority } };
}
