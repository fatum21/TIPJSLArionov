-- Вариант 1: невыполненные задачи категории «Учёба», с названием категории.
-- Ожидаемые id: 7, 13.
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON c.id = t.category_id
WHERE c.name = 'Учёба' AND t.completed = false
ORDER BY t.id;
