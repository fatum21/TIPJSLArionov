import { Router } from 'express';
import { ApiError } from './errors.js';
import { parsePositiveId, parseFilters } from './validation.js';
import { registerWriteRoutes } from './write-routes.js';

export function createRouter(store, { enableWrite = false } = {}) {
  const router = Router({ caseSensitive: true });
  router.get('/health', (req, res) => res.json({ data: { status: 'ok' } }));

  router.get('/categories', (req, res) => {
    const data = store.listCategories();
    res.json({ data, meta: { total: data.length } });
  });

  router.get('/tasks', (req, res) => {
    const filters = parseFilters(new URL(req.originalUrl, 'http://localhost').searchParams);
    const data = store.listTasks(filters);
    res.json({ data, meta: { total: data.length, filters } });
  });

  router.get('/tasks/:id', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (id === null) throw new ApiError(400, 'INVALID_ID', 'Некорректный id.');
    const task = store.getTask(id);
    if (!task) throw new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id });
    res.json({ data: task });
  });

  if (enableWrite) registerWriteRoutes(router, store);

  const methods = [
    ['/health', 'GET, HEAD, OPTIONS'],
    ['/categories', 'GET, HEAD, OPTIONS'],
    ['/tasks', enableWrite ? 'GET, HEAD, POST, OPTIONS' : 'GET, HEAD, OPTIONS'],
    ['/tasks/:id', 'GET, HEAD, OPTIONS'],
  ];
  for (const [path, allow] of methods) {
    router.all(path, (req, res) => {
      res.set('Allow', allow);
      throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Метод не поддерживается.');
    });
  }
  return router;
}
