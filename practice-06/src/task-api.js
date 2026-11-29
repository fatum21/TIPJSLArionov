import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function isTask(value) {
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

export function isCategory(value) {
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

function readTaskPayload(payload) {
  if (!payload || typeof payload !== "object" || !isTask(payload.data)) {
    throw invalidResponse("Ответ с задачей не соответствует схеме.");
  }
  return payload.data;
}

function requestOptions(options, extra) {
  const result = { ...extra };
  if (options?.signal !== undefined) result.signal = options.signal;
  return result;
}

// Методы результата:
// getTasks, getTaskById, getCategories, loadInitialData, createTask, updateTask,
// setTaskCompleted, deleteTask и resetDemoData.
// Последний аргумент каждого метода данных — { signal }.
export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== "function") {
    throw new TypeError("createTaskApi требует client.requestJson");
  }

  async function getTasks(filters = {}, options = {}) {
    const query = normalizeFilters(filters);
    const payload = await client.requestJson("/tasks", requestOptions(options, { query }));
    return readTasksPayload(payload);
  }

  async function getTaskById(id, options = {}) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным безопасным целым числом");
    }
    const payload = await client.requestJson(
      `/tasks/${id}`,
      requestOptions(options, {}),
    );
    return readTaskPayload(payload);
  }

  async function getCategories(options = {}) {
    const payload = await client.requestJson("/categories", requestOptions(options, {}));
    return readCategoriesPayload(payload);
  }

  async function loadInitialData(filters = {}, options = {}) {
    const query = normalizeFilters(filters);
    // Оба запроса начинаются до общего await: они независимы.
    const tasksPromise = client.requestJson("/tasks", requestOptions(options, { query }));
    const categoriesPromise = client.requestJson("/categories", requestOptions(options, {}));
    const [tasksPayload, categoriesPayload] = await Promise.all([
      tasksPromise,
      categoriesPromise,
    ]);
    const { tasks, meta } = readTasksPayload(tasksPayload);
    const categories = readCategoriesPayload(categoriesPayload);
    return { tasks, categories, meta };
  }

  async function createTask(draft, options = {}) {
    const payload = await client.requestJson("/tasks", requestOptions(options, {
      method: "POST",
      body: draft,
    }));
    return readTaskPayload(payload);
  }

  async function updateTask(id, changes, options = {}) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным безопасным целым числом");
    }
    const payload = await client.requestJson(`/tasks/${id}`, requestOptions(options, {
      method: "PATCH",
      body: changes,
    }));
    return readTaskPayload(payload);
  }

  async function setTaskCompleted(id, completed, options = {}) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным безопасным целым числом");
    }
    if (completed !== true && completed !== false) {
      throw new TypeError("completed должен быть строго true или false");
    }
    const payload = await client.requestJson(`/tasks/${id}`, requestOptions(options, {
      method: "PATCH",
      body: { completed },
    }));
    return readTaskPayload(payload);
  }

  async function deleteTask(id, options = {}) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id должен быть положительным безопасным целым числом");
    }
    return client.requestJson(`/tasks/${id}`, requestOptions(options, { method: "DELETE" }));
  }

  async function resetDemoData(options = {}) {
    const payload = await client.requestJson(
      "/debug/reset",
      requestOptions(options, { method: "POST" }),
    );
    if (!payload || typeof payload !== "object" || !payload.data) {
      throw invalidResponse("Ответ сброса данных имеет неверную структуру.");
    }
    return payload.data;
  }

  return {
    getTasks,
    getTaskById,
    getCategories,
    loadInitialData,
    createTask,
    updateTask,
    setTaskCompleted,
    deleteTask,
    resetDemoData,
  };
}
