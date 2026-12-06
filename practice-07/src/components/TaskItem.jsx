const priorities = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  return (
    <li className={task.completed ? 'task task--done' : 'task'}>
      <div>
        <strong>{task.title}</strong>
        <p>
          {task.completed ? 'Выполнена' : 'В работе'} · {priorities[task.priority] ?? task.priority} · {categoryName}
        </p>
      </div>
      <div className="task__actions">
        <button type="button" onClick={() => onToggle(task.id)}>
          {task.completed ? 'Вернуть в работу' : 'Завершить'}
        </button>
        <button type="button" onClick={() => onEdit(task.id)}>Редактировать</button>
        <button type="button" onClick={() => onDelete(task.id)}>Удалить</button>
      </div>
    </li>
  );
}
