import { ApiError } from "./api-client.js";
import { validateTaskDraft } from "./form-validation.js";

export function messageForError(error) {
  if (!(error instanceof ApiError)) return "Не удалось выполнить операцию.";
  if (error.kind === "timeout") return "Сервер не ответил вовремя. Попробуйте ещё раз.";
  if (error.kind === "network") return "Нет соединения с учебным API. Проверьте, запущен ли npm start.";
  if (error.kind === "invalid-response") return "Сервер вернул ответ неожиданного формата.";
  if (error.kind === "http" && error.status === 404) return "Запись уже отсутствует на сервере. Обновите список.";
  if (error.kind === "http") return error.message || `Сервер вернул ошибку ${error.status}.`;
  return "Не удалось выполнить операцию.";
}

const API_METHODS = [
  "loadInitialData",
  "getTasks",
  "createTask",
  "updateTask",
  "setTaskCompleted",
  "deleteTask",
  "resetDemoData",
];

const VIEW_METHODS = [
  "setListState",
  "setTasks",
  "setCategories",
  "setTotal",
  "setFormTask",
  "showFormErrors",
  "setMutationPending",
  "notify",
];

// view — адаптер из dom-app.js. Контроллер не должен обращаться к document.
// Обязательные методы результата:
// start, applyFilters, refresh, submit, beginEdit, cancelEdit,
// toggleTask, deleteTask, resetData и destroy.
export function createAppController({ api, view, validateDraft = validateTaskDraft } = {}) {
  if (!api || API_METHODS.some((name) => typeof api[name] !== "function")) {
    throw new TypeError("createAppController требует объект api с методами данных");
  }
  if (!view || VIEW_METHODS.some((name) => typeof view[name] !== "function")) {
    throw new TypeError("createAppController требует объект view с методами интерфейса");
  }

  let tasks = [];
  let categories = [];
  let filters = {};
  let editingId = null;
  let categoriesLoaded = false;
  let requestNumber = 0;
  let abortController = null;
  let destroyed = false;

  function findTask(id) {
    return tasks.find((task) => task.id === id) ?? null;
  }

  function isAborted(error) {
    return error instanceof ApiError && error.kind === "aborted";
  }

  function showTasks(list, meta) {
    tasks = list;
    view.setTasks(tasks, categories);
    view.setTotal(meta?.total ?? tasks.length);
    view.setListState(tasks.length === 0 ? "empty" : "ready");
  }

  async function load({ initial = false } = {}) {
    const number = ++requestNumber;
    abortController?.abort();
    const controller = new AbortController();
    abortController = controller;
    view.setListState("loading");

    try {
      if (initial || !categoriesLoaded) {
        const result = await api.loadInitialData(filters, { signal: controller.signal });
        if (number !== requestNumber || destroyed) return;
        categories = result.categories;
        categoriesLoaded = true;
        view.setCategories(categories);
        showTasks(result.tasks, result.meta);
      } else {
        const result = await api.getTasks(filters, { signal: controller.signal });
        if (number !== requestNumber || destroyed) return;
        showTasks(result.tasks, result.meta);
      }
    } catch (error) {
      if (number !== requestNumber || destroyed) return;
      if (isAborted(error)) return;
      tasks = [];
      view.setTasks(tasks, categories);
      view.setTotal(0);
      view.setListState("error", messageForError(error));
    }
  }

  async function start(initialFilters = {}) {
    filters = { ...initialFilters };
    editingId = null;
    view.setFormTask(null);
    view.showFormErrors?.({});
    view.setFilters?.(filters);
    return load({ initial: true });
  }

  async function applyFilters(nextFilters = {}) {
    filters = { ...nextFilters };
    editingId = null;
    view.setFormTask(null);
    return load({ initial: false });
  }

  async function refresh() {
    return load({ initial: !categoriesLoaded });
  }

  async function submit(draft) {
    const validation = validateDraft(draft, categories);
    if (!validation.valid) {
      view.showFormErrors(validation.errors);
      return;
    }
    view.showFormErrors({});
    view.setMutationPending(true);
    try {
      if (editingId === null) {
        await api.createTask(validation.value);
        view.notify("Задача создана.", "success");
      } else {
        await api.updateTask(editingId, validation.value);
        view.notify("Задача обновлена.", "success");
      }
      editingId = null;
      view.setFormTask(null);
      await load({ initial: false });
    } catch (error) {
      if (isAborted(error)) return;
      view.notify(messageForError(error), "error");
    } finally {
      view.setMutationPending(false);
    }
  }

  function beginEdit(id) {
    const task = findTask(id);
    if (!task) {
      view.notify("Задача не найдена. Обновите список.", "error");
      return;
    }
    editingId = id;
    view.showFormErrors({});
    view.setFormTask(task);
  }

  function cancelEdit() {
    editingId = null;
    view.showFormErrors({});
    view.setFormTask(null);
  }

  async function toggleTask(id) {
    const task = findTask(id);
    if (!task) {
      view.notify("Задача не найдена. Обновите список.", "error");
      return;
    }
    view.setMutationPending(true);
    try {
      await api.setTaskCompleted(id, !task.completed);
      view.notify("Статус задачи изменён.", "success");
      await load({ initial: false });
    } catch (error) {
      if (isAborted(error)) return;
      view.notify(messageForError(error), "error");
    } finally {
      view.setMutationPending(false);
    }
  }

  async function deleteTask(id) {
    view.setMutationPending(true);
    try {
      await api.deleteTask(id);
      if (editingId === id) {
        editingId = null;
        view.setFormTask(null);
      }
      view.notify("Задача удалена.", "success");
      await load({ initial: false });
    } catch (error) {
      if (isAborted(error)) return;
      view.notify(messageForError(error), "error");
    } finally {
      view.setMutationPending(false);
    }
  }

  async function resetData() {
    view.setMutationPending(true);
    try {
      await api.resetDemoData();
      if (editingId !== null) {
        editingId = null;
        view.setFormTask(null);
      }
      view.notify("Исходные данные восстановлены.", "success");
      await load({ initial: false });
    } catch (error) {
      if (isAborted(error)) return;
      view.notify(messageForError(error), "error");
    } finally {
      view.setMutationPending(false);
    }
  }

  function destroy() {
    destroyed = true;
    abortController?.abort();
  }

  return {
    start,
    applyFilters,
    refresh,
    submit,
    beginEdit,
    cancelEdit,
    toggleTask,
    deleteTask,
    resetData,
    destroy,
  };
}
