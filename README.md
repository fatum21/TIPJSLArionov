# Технологии индустриального программирования. Решения ПР1–ПР6, КР1 и КР2

**Студент:** Ларионов Роман<br>
**Группа:** ЭФБО-15-25<br>
**Дисциплина:** Технологии индустриального программирования, 3 семестр

[![Проверки](https://github.com/fatum21/TIPJSLArionov/actions/workflows/checks.yml/badge.svg)](https://github.com/fatum21/TIPJSLArionov/actions/workflows/checks.yml)

Репозиторий с решениями практических работ № 1–6 и контрольных работ № 1–2.
Сквозной пример — учебное приложение «Список задач»: от расчётных функций
и модели данных до браузерного интерфейса, `localStorage` и работы с HTTP API.

## Что где лежит

```text
TIPJSLArionov/
├── README.md                    описание репозитория и навигация
├── practice-01/                 ПР1. Основы JavaScript, сводка задач
│   ├── README.md                отчёт
│   ├── src/progress.js
│   └── checks/check1.js
├── practice-02/                 ПР2. Функции, объекты и массивы
│   ├── README.md                отчёт
│   ├── src/tasks.js
│   └── checks/check2.js, check3.js
├── practice-03/                 ПР3. DOM и события
│   ├── README.md                отчёт
│   ├── index.html, styles.css
│   ├── src/app.js
│   └── screenshots/screenshot4.png
├── practice-04/                 ПР4. Формы, валидация, localStorage
│   ├── README.md                отчёт
│   ├── index.html, checks.html, styles.css
│   ├── src/                     data, service, selectors, view, validation, storage, main
│   ├── checks/                  service, modules, browser
│   ├── examples/                форма и хранилище
│   └── tools/serve.mjs
├── practice-05/                 ПР5. Асинхронность и учебный API
│   ├── README.md                отчёт
│   ├── api/server.mjs           учебный API на стандартных модулях Node.js
│   ├── src/                     api-client, task-api, variant, main
│   ├── checks/                  api, client, integration
│   └── examples/                цикл событий и fetch
├── practice-06/                 ПР6. Браузерное приложение и API
│   ├── README.md                отчёт
│   ├── api/server.mjs           изменяемый API
│   ├── src/                     клиент, доменный API, контроллер, представление
│   ├── checks/                  api, modules, integration, browser
│   └── tools/                   запуск API и статики
├── kr1/                         КР1. Основы JavaScript
│   ├── README.md                отчёт
│   ├── checks/selftest.js       самопроверка всех требований, 82 проверки
│   ├── tools/                   скрипты получения скриншотов
│   ├── screenshots/             скриншоты 1–3
│   └── КР1_ЭФБО-15-25_ЛарионовР.docx
├── kr2/                         КР2. Формы, хранение и API
│   ├── README.md                отчёт
│   ├── verify-01.mjs            задание 1
│   ├── verify-03.mjs            задание 3
│   ├── verify-04.mjs            задание 4
│   ├── tools/                   CDP-клиент и скрипты скриншотов
│   ├── screenshots/             скриншоты 1–5
│   └── КР2_ЭФБО-15-25_ЛарионовР.docx
└── .github/workflows/checks.yml автозапуск проверок
```

## Практические работы

| № | Тема | Отчёт | Что проверено |
|---:|---|---|---|
| 1 | Основы JavaScript. Сводка выполнения задач | [practice-01](practice-01/README.md) | `check1.js`: 3 сценария, ошибок 0 |
| 2 | Функции, объекты, массивы | [practice-02](practice-02/README.md) | `check2.js`, `check3.js`: отбор и смена статуса без изменения исходных данных |
| 3 | Работа с DOM и событиями | [practice-03](practice-03/README.md) | фильтры, сводка, переключение статуса; [скриншот](practice-03/screenshots/screenshot4.png) |
| 4 | Формы, валидация и локальное хранение | [practice-04](practice-04/README.md) | сервис 35/35, модули 27/27, браузер 23/23 |
| 5 | Асинхронные операции и данные с сервера | [practice-05](practice-05/README.md) | API 18/18, клиент 26/26, интеграция 13/13 |
| 6 | Подключение приложения к API | [practice-06](practice-06/README.md) | API 23/23, модули 33/33, интеграция 14/14, браузер 14/14 |

Работы выполнялись последовательно, поэтому более поздние папки используют
код предыдущих. `practice-03/index.html` подключает модули ПР1 и ПР2 по
относительным путям — это единственная межпапковая зависимость, она отмечена
в отчёте ПР3. Остальные папки самостоятельны.

## Контрольные работы

| Работа | Содержание | Материалы |
|---|---|---|
| КР1 | Основы JavaScript: сводка, отбор задач, смена статуса, браузерный сценарий | [отчёт](kr1/README.md), [DOCX](kr1/КР1_ЭФБО-15-25_ЛарионовР.docx) |
| КР2 | Формы, хранение и API: 5 заданий по ПР4–ПР6 | [отчёт](kr2/README.md), DOCX |

## Как запускать

Проверки не требуют установки зависимостей: используются только стандартные
модули Node.js. Версия Node.js — 24.

```bash
# ПР1–ПР2 и КР1
node practice-01/checks/check1.js
node practice-02/checks/check2.js
node practice-02/checks/check3.js
node kr1/checks/selftest.js

# ПР4
cd practice-04
npm test                # сервис + модули
npm start               # http://127.0.0.1:5504/

# ПР5
cd practice-05
npm test                # API + клиент + интеграция
npm start               # API: http://127.0.0.1:5505/api

# ПР6
cd practice-06
npm test                # API + модули + интеграция
npm start               # приложение: http://127.0.0.1:5506/
```

Браузерные наборы `practice-04/checks.html` и `practice-06/checks.html`
открываются при запущенном локальном сервере и выводят текстовый протокол.
Приложение ПР3 открывается двойным щелчком по `practice-03/index.html`.

Проверки ПР1–ПР6 и КР1, а также сценарии КР2 без браузера автоматически
запускаются в GitHub Actions при push в `main` и при pull request.

## Сквозной проект

```text
Расчётные функции и модель данных (ПР1–ПР2)
    → интерфейс на DOM (ПР3)
    → формы, валидация и localStorage (ПР4)
    → HTTP-клиент и учебный API (ПР5)
    → браузерное приложение, работающее с API (ПР6)
```

Общий набор задач: id 1, 4, 7 и 10; выполнены задачи 1 и 10. На нём
построены автоматические проверки. Индивидуальный набор задач в заготовках
не настроен (`variantNumber = null`), поэтому все приведённые результаты
получены на общем контрольном наборе.
