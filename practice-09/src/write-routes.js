import express from 'express';
import { ApiError } from './errors.js';
import { validateTaskDraft } from './task-validation.js';

// Разбор JSON-тела только для маршрутов записи. GET-маршруты тело не читают.
const parseJson = express.json({ limit: 16 * 1024, strict: false });

function jsonBody(req, res, next) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
    return next(new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Нужен Content-Type application/json.'));
  }
  parseJson(req, res, error => {
    if (error) {
      const code = error.type === 'entity.too.large' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON';
      return next(new ApiError(error.type === 'entity.too.large' ? 413 : 400, code, 'Некорректное тело запроса.'));
    }
    next();
  });
}

export function registerWriteRoutes(router, store) {
  router.post('/tasks', jsonBody, (req, res) => {
    const categoryIds = new Set(store.listCategories().map(category => category.id));
    const value = validateTaskDraft(req.body, categoryIds);
    const task = store.createTask(value);
    res.status(201).location(`/api/tasks/${task.id}`).json({ data: task });
  });
}
