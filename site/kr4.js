// КР4: демонстрация buildListTasksQuery из practice-12/src/query-builders.js.
(function () {
  const completed = document.querySelector('#completed');
  const priority = document.querySelector('#priority');
  const category = document.querySelector('#category');
  const q = document.querySelector('#q');
  const sqlOutput = document.querySelector('#sql-output');
  const valuesOutput = document.querySelector('#sql-values');

  const COLUMNS = [
    '  id,',
    '  title,',
    '  completed,',
    '  priority,',
    '  category_id AS "categoryId"',
  ].join('\n');

  function escapeLikePattern(value) {
    return value
      .replace(/\\/g, '\\\\')
      .replace(/%/g, '\\%')
      .replace(/_/g, '\\_');
  }

  function build() {
    const conditions = [];
    const values = [];

    if (completed.value !== '') {
      values.push(completed.value === 'true');
      conditions.push('completed = $' + values.length);
    }
    if (priority.value !== '') {
      values.push(priority.value);
      conditions.push('priority = $' + values.length);
    }
    if (category.value !== '') {
      values.push(Number(category.value));
      conditions.push('category_id = $' + values.length);
    }
    if (q.value.trim() !== '') {
      values.push('%' + escapeLikePattern(q.value.trim()) + '%');
      conditions.push('title ILIKE $' + values.length + " ESCAPE '\\\\'");
    }

    let sql = 'SELECT\n' + COLUMNS + '\nFROM public.tasks';
    if (conditions.length > 0) {
      sql += '\nWHERE ' + conditions.join('\n  AND ');
    }
    sql += '\nORDER BY id';

    sqlOutput.textContent = sql;
    valuesOutput.textContent = 'Параметры (values): ' + JSON.stringify(values) +
      '\nПлейсхолдеры: ' + (values.length ? values.map(function (_, i) { return '$' + (i + 1); }).join(', ') : 'нет');
  }

  [completed, priority, category].forEach(function (element) {
    element.addEventListener('change', build);
  });
  q.addEventListener('input', build);

  build();
})();
