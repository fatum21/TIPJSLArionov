const statusOptions = [
  ['', 'Все'],
  ['false', 'В работе'],
  ['true', 'Завершенные'],
];

export default function TaskFilters({ filters, categories, onChange }) {
  const change = event => onChange({ ...filters, [event.target.name]: event.target.value });
  return (
    <section aria-label="Фильтры" className="panel">
      <h2>Фильтры</h2>
      <div className="filters">
        <label htmlFor="q">Поиск</label>
        <input id="q" name="q" maxLength={100} value={filters.q} onChange={change} />

        <span className="filter-label">Статус</span>
        <div className="filter-buttons" role="group" aria-label="Фильтр по статусу">
          {statusOptions.map(([value, label]) => (
            <button
              key={label}
              type="button"
              className={filters.completed === value ? 'filter-button filter-button--active' : 'filter-button'}
              aria-pressed={filters.completed === value}
              onClick={() => onChange({ ...filters, completed: value })}
            >
              {label}
            </button>
          ))}
        </div>

        <label htmlFor="priority-filter">Приоритет</label>
        <select id="priority-filter" name="priority" value={filters.priority} onChange={change}>
          <option value="">Все</option>
          <option value="low">Низкий</option>
          <option value="medium">Средний</option>
          <option value="high">Высокий</option>
        </select>

        <label htmlFor="category-filter">Категория</label>
        <select id="category-filter" name="categoryId" value={filters.categoryId} onChange={change}>
          <option value="">Все</option>
          {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>

        <button type="button" onClick={() => onChange({ q: '', completed: '', priority: '', categoryId: '' })}>
          Сбросить фильтры
        </button>
      </div>
    </section>
  );
}
