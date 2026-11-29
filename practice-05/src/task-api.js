import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isTask(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.title === "string"
    && value.title.trim().length >= 1
    && value.title.trim().length <= 100
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority)
    && isPositiveSafeInteger(value.categoryId),
  );
}

function isCategory(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.name === "string"
    && value.name.trim().length >= 1
    && value.name.trim().length <= 100,
  );
}

function hasUniqueIds(items) {
  return new Set(items.map((item) => item.id)).size === items.length;
}

// Проверяет и нормализует фильтры до запроса. Неверные значения — TypeError.
function normalizeFilters(filters = {}) {
  if (filters === null || typeof filters !== "object" || Array.isArray(filters)) {
    throw new TypeError("filters должен быть объектом");
  }
  const normalized = {};
  for (const [name, value] of Object.entries(filters)) {
    if (!ALLOWED_FILTERS.has(name)) {
      throw new TypeError(`Неизвестный фильтр: ${name}`);
    }
    if (name === "completed") {
      if (typeof value !== "boolean") {
        throw new TypeError("Фильтр completed должен быть boolean");
      }
      normalized.completed = value;
    } else if (name === "priority") {
      if (!ALLOWED_PRIORITIES.has(value)) {
        throw new TypeError("Фильтр priority должен быть low, medium или high");
      }
      normalized.priority = value;
    } else if (name === "categoryId") {
      if (!isPositiveSafeInteger(value)) {
        throw new TypeError("Фильтр categoryId должен быть положительным целым числом");
      }
      normalized.categoryId = value;
    } else {
      if (typeof value !== "string") {
        throw new TypeError("Фильтр q должен быть строкой");
      }
      const q = value.trim();
      if (q.length > 100) {
        throw new TypeError("Фильтр q не должен быть длиннее 100 символов");
      }
      if (q !== "") normalized.q = q;
    }
  }
  return normalized;
}

function readTasksPayload(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw invalidResponse("Ответ со списком задач имеет неверную структуру.");
  }
  if (!payload.data.every(isTask) || !hasUniqueIds(payload.data)) {
    throw invalidResponse("Задачи в ответе не соответствуют схеме.");
  }
  const meta = payload.meta;
  if (!meta || typeof meta !== "object" || meta.total !== payload.data.length) {
    throw invalidResponse("Поле meta.total не совпадает с длиной списка.");
  }
  return { tasks: payload.data, meta };
}

function readCategoriesPayload(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw invalidResponse("Ответ со списком категорий имеет неверную структуру.");
  }
  if (!payload.data.every(isCategory) || !hasUniqueIds(payload.data)) {
    throw invalidResponse("Категории в ответе не соответствуют схеме.");
  }
  const meta = payload.meta;
  if (meta && typeof meta.total === "number" && meta.total !== payload.data.length) {
    throw invalidResponse("Поле meta.total не совпадает с длиной списка категорий.");
  }
  return payload.data;
}

// client — объект, созданный createApiClient.
// Контракт результата:
// getTasks(filters) -> Promise<{ tasks, meta }>
// getTaskById(id) -> Promise<task>
// getCategories() -> Promise<category[]>
// loadInitialData(filters) -> Promise<{ tasks, categories, meta }>
export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== "function") {
    throw new TypeError("createTaskApi требует client.requestJson");
  }

  async function getTasks(filters = {}) {
    const query = normalizeFilters(filters);
    const payload = await client.requestJson("/tasks", { query });
    return readTasksPayload(payload);
  }

  async function getTaskById(id) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным безопасным целым числом");
    }
    const payload = await client.requestJson(`/tasks/${id}`);
    if (!payload || typeof payload !== "object" || !isTask(payload.data)) {
      throw invalidResponse("Ответ с задачей не соответствует схеме.");
    }
    return payload.data;
  }

  async function getCategories() {
    const payload = await client.requestJson("/categories");
    return readCategoriesPayload(payload);
  }

  async function loadInitialData(filters = {}) {
    const query = normalizeFilters(filters);
    // Оба запроса начинаются до общего await: они независимы.
    const tasksPromise = client.requestJson("/tasks", { query });
    const categoriesPromise = client.requestJson("/categories");
    const [tasksPayload, categoriesPayload] = await Promise.all([
      tasksPromise,
      categoriesPromise,
    ]);
    const { tasks, meta } = readTasksPayload(tasksPayload);
    const categories = readCategoriesPayload(categoriesPayload);
    return { tasks, categories, meta };
  }

  return { getTasks, getTaskById, getCategories, loadInitialData };
}
