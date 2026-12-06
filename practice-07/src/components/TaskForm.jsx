import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const emptyDraft = () => ({ title: '', priority: 'medium', categoryId: String(categories[0]?.id ?? '') });
  const [draft, setDraft] = useState(() => initialTask ? {
    title: initialTask.title,
    priority: initialTask.priority,
    categoryId: String(initialTask.categoryId),
  } : emptyDraft());
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  const change = event => setDraft(previous => ({ ...previous, [event.target.name]: event.target.value }));

  function submit(event) {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);
    if (!result.valid) {
      setMessage('');
      return;
    }
    const saved = onSave(result.value);
    if (saved) {
      setMessage(initialTask ? 'Изменения сохранены.' : 'Задача добавлена.');
      if (!initialTask) setDraft(emptyDraft());
    } else {
      setMessage('Не удалось сохранить задачу.');
    }
  }

  return (
    <section aria-label="Форма задачи" className="panel">
      <h2>{initialTask ? 'Редактирование задачи' : 'Новая задача'}</h2>
      <form onSubmit={submit} noValidate className="task-form">
        <label htmlFor="title">Название</label>
        <input
          id="title"
          name="title"
          value={draft.title}
          onChange={change}
          aria-invalid={Boolean(errors.title)}
          aria-describedby="title-error"
        />
        <p id="title-error" className="error">{errors.title}</p>

        <label htmlFor="priority">Приоритет</label>
        <select id="priority" name="priority" value={draft.priority} onChange={change}>
          <option value="low">Низкий</option>
          <option value="medium">Средний</option>
          <option value="high">Высокий</option>
        </select>
        <p className="error">{errors.priority}</p>

        <label htmlFor="categoryId">Категория</label>
        <select id="categoryId" name="categoryId" value={draft.categoryId} onChange={change}>
          {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <p className="error">{errors.categoryId}</p>

        <div className="task-form__actions">
          <button type="submit">Сохранить</button>
          {initialTask && <button type="button" onClick={onCancel}>Отмена</button>}
        </div>
      </form>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
