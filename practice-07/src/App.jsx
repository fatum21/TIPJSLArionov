import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import {
  addTask, getTaskStats, removeTask, selectTasks, toggleTask, updateTask,
} from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState('');

  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;

  function nextId() {
    return tasks.reduce((max, task) => Math.max(max, task.id), 0) + 1;
  }

  function save(value) {
    setNotice('');
    if (editingTask) {
      if (!tasks.some(task => task.id === editingTask.id)) return false;
      setTasks(previous => updateTask(previous, editingTask.id, value));
      setEditingId(null);
      setNotice('Задача обновлена.');
      return true;
    }
    setTasks(previous => addTask(previous, value, nextId()));
    setNotice('Задача создана.');
    return true;
  }

  function toggle(id) {
    setTasks(previous => toggleTask(previous, id));
    setNotice('Статус задачи изменён.');
  }

  function edit(id) {
    setEditingId(id);
    setNotice('');
  }

  function remove(id) {
    if (!window.confirm('Удалить задачу?')) return;
    setTasks(previous => removeTask(previous, id));
    if (editingId === id) setEditingId(null);
    setNotice('Задача удалена.');
  }

  return (
    <main>
      <h1>Задачи на React</h1>
      <p>ПР7: данные в памяти. Обновление страницы восстанавливает исходный набор.</p>
      <p role="status">{notice || `В наборе ${tasks.length} задач, категорий: ${categories.length}.`}</p>

      <div className="layout">
        <div>
          <TaskStats stats={stats} />
          <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
        </div>
        <div>
          <TaskForm
            key={editingId ?? 'new'}
            categories={categories}
            initialTask={editingTask}
            onSave={save}
            onCancel={() => setEditingId(null)}
          />
          <TaskList
            tasks={visibleTasks}
            categories={categories}
            onToggle={toggle}
            onEdit={edit}
            onDelete={remove}
          />
        </div>
      </div>
    </main>
  );
}
