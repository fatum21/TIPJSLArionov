# Контрольная работа № 3. React-компоненты, API и серверная разработка

**Автор:** Ларионов Роман<br>
**Группа:** ЭФБО-15-25<br>
**Дата:** 06.12.2026<br>
**Дисциплина:** Технологии индустриального программирования<br>
**Вариант:** 1

## 1. Задание

Четыре задания по готовым решениям ПР7–ПР9. Заново приложение не пишется:
нужно выполнить перечисленные проверки и подтвердить их листингами и
скриншотами.

| № | Задание | Материалы | Результат |
|---:|---|---|---|
| 1 | Компоненты `TaskList` и `TaskFilters`, условный вывод списка | [ПР7](./../practice-07/README.md), `kr3/screenshots/kr3-1.png` | Фильтр «Завершенные»: 5 задач (id 1, 10, 16, 25, 31), кнопка активна |
| 2 | Хук `useTaskData` и журналирование состояний загрузки | [ПР8](./../practice-08/README.md), `kr3/screenshots/kr3-2.png` | `isLoading=true, 0` → `isLoading=false, 7` |
| 3 | `GET /api/tasks?completed=true` на сервере ПР9 | [ПР9](./../practice-09/README.md), `kr3/verify-03.mjs`, `kr3/screenshots/kr3-3.png` | `HTTP 200`, `meta.total = 5`, id `[1, 10, 16, 25, 31]` |
| 4 | Валидация `POST /api/tasks` и ответ 400 | [ПР9](./../practice-09/README.md), `kr3/verify-04.mjs`, `kr3/screenshots/kr3-4.png` | `HTTP 400`, `VALIDATION_ERROR`, `details.title` |

## 2. Как воспроизводить проверки

```bash
# задание 1: интерфейс ПР7
cd practice-07
npm ci
npm test          # 28/28
npm run dev       # http://127.0.0.1:5173/

# задание 2: клиент и API ПР8
cd ../practice-08
npm ci
node api/server.mjs 5509 &
VITE_API_URL=http://127.0.0.1:5509/api npm run dev -- --port 5174
# консоль браузера: [ПР8] isLoading=... tasks.length=...

# задания 3 и 4: серверы ПР9
cd ../practice-09
npm start                       # чтение, http://127.0.0.1:5505/api
node src/demo-server.js 5508 &  # тот же API с POST, http://127.0.0.1:5508/api

cd ..
node kr3/verify-03.mjs
node kr3/verify-04.mjs
```

Скриншоты собираются скриптом `kr3/tools/make-shots.mjs` через Chrome DevTools
Protocol и реальные HTTP-запросы к запущенным серверам. Адреса API можно
переопределить переменными `KR3_API_URL` и `KR3_WRITE_API_URL`.

## 3. Значения, подтверждённые проверками

- **Задание 1.** Начальный фильтр варианта 1 — `completed: 'false'`. После
  нажатия «Завершенные» в списке остаются 5 задач: «Изучить функции»,
  «Оформить README», «Проверить учебный API», «Исправить обработку ошибок»,
  «Сверить отчёт». Кнопка получает класс `filter-button--active`; при пустом
  результате `TaskList` показывает заглушку, а не пустой блок.
- **Задание 2.** Хук `useTaskData` хранит `data`, `isLoading`, `error` и
  отменяет устаревшие ответы через `AbortController`. В консоли видна
  последовательность: `[ПР8] isLoading=true, tasks.length=0` (две строки из-за
  проверочного рендера `StrictMode`), затем `[ПР8] isLoading=false,
  tasks.length=7`.
- **Задание 3.** `GET /api/tasks?completed=true` возвращает `HTTP 200 OK`,
  `content-type: application/json; charset=utf-8`, `meta.total = 5` и только
  выполненные задачи. Фильтрация выполняется на сервере, клиент получает уже
  готовую выборку.
- **Задание 4.** `POST /api/tasks` с `title: "   "` возвращает `HTTP 400 Bad
  Request`, код `VALIDATION_ERROR` и `details.title` с объяснением, что после
  `trim()` название должно содержать от 1 до 100 символов. Запись не создаётся:
  проверка выполняется до обращения к хранилищу.

## 4. Материалы

Скриншоты 1–4 находятся в `kr3/screenshots/`, заполненный документ —
`КР3_ЭФБО-15-25_ЛарионовР.docx`. Листинги в документе соответствуют файлам
`practice-07/src/components/TaskList.jsx`, `practice-07/src/App.jsx`,
`practice-08/src/hooks/useTaskData.js`, `practice-09/src/routes.js`,
`practice-09/src/task-service.js`, `practice-09/src/task-validation.js` и
`practice-09/src/write-routes.js`.

Для задания 4 в ПР9 добавлен отдельный демонстрационный сервер
`src/demo-server.js`: практика 9 по методичке реализует только чтение, поэтому
маршрут записи включается флагом `enableWrite` и не меняет поведение
основного `npm start`.
