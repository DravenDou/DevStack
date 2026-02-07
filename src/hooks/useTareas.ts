import { useEffect, useMemo } from 'react';
import { useTareasStore } from '@/stores/tareas-store';
import type { Prioridad, TipoTarea, EstadoTarea } from '@/types/database';

interface TareasFilters {
  prioridad?: Prioridad;
  tipo?: TipoTarea;
  estado?: EstadoTarea;
  sistema_id?: string;
}

export function useTareas(filters?: TareasFilters) {
  const {
    tareas,
    loading,
    error,
    initialized,
    fetchTareas,
    createTarea,
    updateTarea,
    deleteTarea,
    toggleEstado,
  } = useTareasStore();

  useEffect(() => {
    if (!initialized) {
      fetchTareas(filters);
    }
  }, [initialized, fetchTareas]);

  const filteredTareas = useMemo(() => {
    return tareas.filter((t) => {
      if (filters?.prioridad && t.prioridad !== filters.prioridad) return false;
      if (filters?.tipo && t.tipo !== filters.tipo) return false;
      if (filters?.estado && t.estado !== filters.estado) return false;
      if (filters?.sistema_id && t.sistema_id !== filters.sistema_id) return false;
      return true;
    });
  }, [tareas, filters?.prioridad, filters?.tipo, filters?.estado, filters?.sistema_id]);

  return {
    tareas: filteredTareas,
    loading,
    error,
    refetch: () => fetchTareas(filters),
    createTarea,
    updateTarea,
    deleteTarea,
    toggleEstado,
  };
}
