const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

// Возвращает { valid, value, errors }.
// value содержит нормализованные title, priority и числовой categoryId.
export function validateTaskDraft(draft, categories) {
  const errors = {};
  const source = draft ?? {};
  const available = Array.isArray(categories) ? categories : [];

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

  const categoryId = Number(source.categoryId);
  if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
    errors.categoryId = "Выберите категорию.";
  } else if (!available.some((category) => category.id === categoryId)) {
    errors.categoryId = "Такой категории нет в справочнике.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, value: null, errors };
  }
  return { valid: true, value: { title, priority, categoryId }, errors: {} };
}
