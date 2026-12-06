# Контрольная работа № 4. Серверная архитектура, SQL и персистентность

**Автор:** Ларионов Роман<br>
**Группа:** ЭФБО-15-25<br>
**Дата:** 06.12.2026<br>
**Дисциплина:** Технологии индустриального программирования<br>
**Вариант:** 1

## 1. Задание

Четыре задания по готовым решениям ПР10–ПР12: маршрут изменения, реляционная
схема с SQL-выборкой, генератор запросов и интеграционный тест слоя хранения.

| № | Задание | Материалы | Результат |
|---:|---|---|---|
| 1 | `PATCH /api/tasks/4` через маршруты записи ПР10 | `kr4/verify-01.mjs`, `kr4/screenshots/kr4-1.png` | `HTTP 200`, `completed=true`, повторный `GET` подтверждает |
| 2 | Схема `tasks` и SQL-выборка незавершённых задач `high` | `practice-11/sql/01_schema.sql`, `03_queries.sql`, `kr4/screenshots/kr4-2.png` | PostgreSQL 18, id `4, 13, 34` |
| 3 | Генерация SQL в `query-builders.js` | `kr4/verify-03.mjs`, `kr4/screenshots/kr4-3.png` | SQL с плейсхолдером `$1`, параметр `false` |
| 4 | Слой хранения и интеграционный тест БД | `kr4/verify-04.mjs`, `kr4/screenshots/kr4-4.png` | `pass 1`, `fail 0`, код завершения 0 |

## 2. Как воспроизводить проверки

```bash
# PostgreSQL 18 в Docker
docker run -d --name tip-pg \
  -e POSTGRES_USER=tip_app -e POSTGRES_PASSWORD=tippass \
  -e POSTGRES_DB=tip_tasks -p 55432:5432 postgres:18-alpine

docker cp practice-11/. tip-pg:/work
docker exec tip-pg psql -X -U tip_app -d tip_tasks -v ON_ERROR_STOP=1 -1 -f /work/sql/01_schema.sql
docker exec tip-pg psql -X -U tip_app -d tip_tasks -v ON_ERROR_STOP=1 -1 -f /work/sql/02_seed.sql

# API ПР12 с базой
cd practice-12
npm ci
DATABASE_URL=postgres://tip_app:tippass@127.0.0.1:55432/tip_tasks \
ENABLE_DEBUG_RESET=true npm start   # http://127.0.0.1:5505/api

# проверки
cd ..
node kr4/verify-01.mjs
node kr4/verify-03.mjs
node kr4/verify-04.mjs
```

Скриншоты собираются скриптом `kr4/tools/make-shots.mjs`: запросы выполняются
к работающему API, схема и выборка — через `psql` в контейнере, тест — через
`node --test`. Адрес API переопределяется переменной `KR4_API_URL`, строка
подключения — `DATABASE_URL`.

## 3. Значения, подтверждённые проверками

- **Задание 1.** `PATCH /api/tasks/4` с телом
  `{"title":"Подготовить модель задач","completed":true}` возвращает
  `HTTP 200 OK` и обновлённый объект. Повторный `GET /api/tasks/4` отдаёт те же
  значения, то есть изменение сохранено в PostgreSQL, а не только в памяти
  процесса. После проверки учебный набор сбрасывается через
  `POST /api/debug/reset`.
- **Задание 2.** В `psql` команда `\d public.tasks` показывает колонки
  `id`, `title`, `completed`, `priority`, `category_id`, первичный ключ,
  `CHECK`-ограничения, внешний ключ на `categories` и индекс
  `tasks_category_id_idx`. Запрос
  `WHERE completed = false AND priority = 'high' ORDER BY id` возвращает
  строки 4, 13 и 34.
- **Задание 3.** `buildListTasksQuery({ completed: false })` формирует
  `SELECT ... FROM public.tasks WHERE completed = $1 ORDER BY id` и массив
  параметров `[false]`. Значения не подставляются в текст SQL, поэтому
  SQL-инъекция через фильтр невозможна; для `LIKE` дополнительно экранируются
  `%`, `_` и `\`.
- **Задание 4.** `npm run check:db` запускает `checks/database.test.js`:
  проверяются `ping`, `reset`, количество категорий и задач, создание, чтение,
  фильтрация, обновление и удаление. Итог: `tests 1`, `pass 1`, `fail 0`,
  код завершения 0.

## 4. Материалы

Скриншоты 1–4 находятся в `kr4/screenshots/`, заполненный документ —
`КР4_ЭФБО-15-25_ЛарионовР.docx`. Листинги в документе соответствуют файлам
`practice-10/src/write-routes.js`, `practice-10/src/json-body.js`,
`practice-11/sql/01_schema.sql`, `practice-11/sql/03_queries.sql`,
`practice-12/src/query-builders.js`, `practice-12/src/store.js` и
`practice-12/checks/database.test.js`.
