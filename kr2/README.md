# Контрольная работа № 2. Формы, хранение данных и API

**Автор:** Ларионов Роман<br>
**Группа:** ЭФБО-15-25<br>
**Дата:** 23.11.2026<br>
**Дисциплина:** Технологии индустриального программирования

## 1. Задание

Формы, хранение данных и API. Максимум — 5 баллов, пять задач по
приложениям ПР4–ПР6.

| № | Задание | Материалы | Результат |
|---:|---|---|---|
| 1 | Проверка названия задачи | `kr2/verify-01.mjs` | `ok: true`, `errors.title` — корректно |
| 2 | Сохранение после перезагрузки | `kr2/tools/shot-task2.mjs`, `kr2/screenshots/kr2-2.png` | task 20 в `localStorage`, `version: 1` |
| 3 | Получение задач с сервера | `kr2/verify-03.mjs`, `kr2/screenshots/kr2-3.png` | id `[4, 13, 34]`, `meta.total = 3` |
| 4 | Обработка HTTP-ошибки | `kr2/verify-04.mjs`, `kr2/screenshots/kr2-4.png` | `kind: "http"`, `status: 404` |
| 5 | Изменение задачи через API | `kr2/tools/shot-task5.mjs`, `kr2/screenshots/kr2-5.png` | `PATCH /api/tasks/4` → 200, `GET completed=false` → 200 |

## 2. Как воспроизводить проверки

```bash
# задание 1
node kr2/verify-01.mjs

# задания 3 и 4
node practice-05/api/server.mjs 5505 &
node kr2/verify-03.mjs
node kr2/verify-04.mjs
kill %1

# задание 5
node practice-06
# затем kr2/tools/shot-task5.mjs
```

## 3. Значения, подтверждённые проверками

- `validateTaskDraft` с `draft = { id: "20", title: "  Изучить localStorage  ", priority: "high" }`:
  `ok: true`, `value.title = "Изучить localStorage"`;
  для `title = "   "`: `ok: false`, `errors.title` — непустое сообщение.
- `loadTasks` / `saveTasks`: после добавления задачи 20 и перезагрузки
  данные восстанавливаются, `version: 1`, задача сохраняется.
- `getTasks({ completed: false, priority: "high" })` на общем наборе:
  задачи id `[4, 13, 34]`, `meta.total: 3`.
- `getTaskById(999)`: `kind: "http"`, `status: 404`, сообщение о задаче.
- Задача 5: после отметки задачи id = 4 срабатывает `PATCH /api/tasks/4`
  со статусом `200`, затем повторный `GET /api/tasks?completed=false` с
  тем же статусом `200`; задача исчезает из выборки.

## 4. Запланированные материалы

Скриншоты 1–5, листинги кода, заполненный `КР2_ЭФБО-15-25_ЛарионовР.docx`.

Сборка скриншотов выполняется через CDP-конфигурацию в `kr2/tools/`
(Chrome DevTools Protocol, без внешних пакетов).
