// КР1: демонстрация summarizeProgress из practice-01/src/progress.js.
(function () {
  const totalInput = document.querySelector('#total');
  const completedInput = document.querySelector('#completed');
  const button = document.querySelector('#calc');
  const output = document.querySelector('#summary');

  const MAX_TOTAL = 1000;

  function isValidTotal(value) {
    return Number.isInteger(value) && value >= 0 && value <= MAX_TOTAL;
  }

  function isValidCompleted(value, total) {
    return Number.isInteger(value) && value >= 0 && value <= total;
  }

  function status(completed, total) {
    if (total === 0) return 'Задач пока нет';
    if (completed === 0) return 'Не начато';
    if (completed === total) return 'Завершено';
    return 'В работе';
  }

  function summarize(total, completed) {
    if (!isValidTotal(total)) {
      return { ok: false, error: 'Ошибка: totalTasks должен быть целым числом от 0 до ' + MAX_TOTAL };
    }
    if (!isValidCompleted(completed, total)) {
      return { ok: false, error: 'Ошибка: completedTasks должен быть целым числом от 0 до totalTasks' };
    }
    if (total === 0) {
      return { ok: true, empty: true, text: 'Задач пока нет' };
    }
    const percent = ((completed / total) * 100).toFixed(1);
    return {
      ok: true,
      empty: false,
      text: 'Всего: ' + total + ', выполнено: ' + completed +
        ', осталось: ' + (total - completed) +
        ', прогресс: ' + percent + '%' +
        ', статус: ' + status(completed, total),
    };
  }

  function render() {
    const total = Number(totalInput.value);
    const completed = Number(completedInput.value);
    const result = summarize(total, completed);
    output.classList.remove('ok', 'error');
    output.classList.add(result.ok ? 'ok' : 'error');
    output.textContent = result.ok ? result.text : result.error;
  }

  button.addEventListener('click', render);
  totalInput.addEventListener('input', render);
  completedInput.addEventListener('input', render);
})();
