import { useEffect, useRef, useState } from 'react';

// Основное задание ПР8. api передаётся зависимостью, поэтому хук проверяется без сети.
export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);

  const mountedRef = useRef(true);
  const mutationRef = useRef(null);

  const { q, completed, priority, categoryId } = filters;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (mutationRef.current) {
        mutationRef.current.abort();
        mutationRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setStatus('loading');
    setError(null);

    async function load() {
      try {
        const next = await api.loadInitialData(
          { q, completed, priority, categoryId },
          { signal: controller.signal },
        );
        if (!active) return;
        setSnapshot(next);
        setStatus('ready');
      } catch (cause) {
        if (!active || controller.signal.aborted) return;
        setError(cause);
        setStatus('error');
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [api, q, completed, priority, categoryId, revision]);

  async function mutate(operation) {
    if (mutationRef.current || !mountedRef.current) return false;
    const controller = new AbortController();
    mutationRef.current = controller;
    setPending(true);
    setMutationError(null);
    try {
      await operation(controller.signal);
      if (!mountedRef.current || controller.signal.aborted) return false;
      if (mutationRef.current === controller) setRevision(previous => previous + 1);
      return true;
    } catch (cause) {
      if (mountedRef.current && !controller.signal.aborted && mutationRef.current === controller) {
        setMutationError(cause);
      }
      return false;
    } finally {
      if (mountedRef.current && mutationRef.current === controller) {
        mutationRef.current = null;
        setPending(false);
      }
    }
  }

  return {
    snapshot,
    tasks: snapshot.tasks,
    status,
    isLoading: status === 'loading',
    error,
    mutationError,
    pending,
    refresh() {
      setRevision(previous => previous + 1);
    },
    saveTask(id, value) {
      return mutate(signal => id === null || id === undefined
        ? api.createTask(value, { signal })
        : api.updateTask(id, value, { signal }));
    },
    toggleTask(task) {
      return mutate(signal => api.setTaskCompleted(task.id, !task.completed, { signal }));
    },
    deleteTask(id) {
      return mutate(signal => api.deleteTask(id, { signal }));
    },
    resetData() {
      return mutate(signal => api.resetDemoData({ signal }));
    },
  };
}
