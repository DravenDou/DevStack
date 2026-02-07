import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Tarea, Prioridad, TipoTarea, EstadoTarea } from '@/types/database';

interface TareasState {
  tareas: Tarea[];
  loading: boolean;
  error: string | null;
  initialized: boolean;
}

interface TareasFilters {
  prioridad?: Prioridad;
  tipo?: TipoTarea;
  estado?: EstadoTarea;
  sistema_id?: string;
}

interface TareasActions {
  fetchTareas: (filters?: TareasFilters) => Promise<void>;
  createTarea: (tarea: {
    titulo: string;
    descripcion?: string;
    prioridad?: Prioridad;
    tipo?: TipoTarea;
    estado?: EstadoTarea;
    sistema_id?: string;
    fecha_vencimiento?: string;
  }) => Promise<Tarea>;
  updateTarea: (id: string, updates: Partial<Tarea>) => Promise<Tarea>;
  deleteTarea: (id: string) => Promise<void>;
  toggleEstado: (id: string, currentEstado: EstadoTarea) => Promise<Tarea>;
}

type TareasContextType = TareasState & TareasActions;

const TareasContext = createContext<TareasContextType | null>(null);

export function TareasProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TareasState>({
    tareas: [],
    loading: true,
    error: null,
    initialized: false,
  });

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchTareas = useCallback(async (filters?: TareasFilters) => {
    setState((s) => ({ ...s, loading: true, error: null }));

    let query = supabase
      .from('tareas')
      .select('*, sistema:sistemas(*)')
      .order('created_at', { ascending: false });

    if (filters?.prioridad) {
      query = query.eq('prioridad', filters.prioridad);
    }
    if (filters?.tipo) {
      query = query.eq('tipo', filters.tipo);
    }
    if (filters?.estado) {
      query = query.eq('estado', filters.estado);
    }
    if (filters?.sistema_id) {
      query = query.eq('sistema_id', filters.sistema_id);
    }

    const { data, error } = await query;

    if (error) {
      setState((s) => ({ ...s, error: error.message, loading: false }));
    } else {
      setState((s) => ({ ...s, tareas: data || [], loading: false, initialized: true }));
    }
  }, []);

  const createTarea = useCallback(async (tarea: {
    titulo: string;
    descripcion?: string;
    prioridad?: Prioridad;
    tipo?: TipoTarea;
    estado?: EstadoTarea;
    sistema_id?: string;
    fecha_vencimiento?: string;
  }) => {
    const { data, error } = await supabase
      .from('tareas')
      .insert({
        titulo: tarea.titulo,
        descripcion: tarea.descripcion || null,
        prioridad: tarea.prioridad || 'Media',
        tipo: tarea.tipo || 'Tarea',
        estado: tarea.estado || 'Pendiente',
        sistema_id: tarea.sistema_id || null,
        fecha_vencimiento: tarea.fecha_vencimiento || null,
      })
      .select('*, sistema:sistemas(*)')
      .single();

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      tareas: [data, ...s.tareas],
    }));

    return data;
  }, []);

  const updateTarea = useCallback(async (id: string, updates: Partial<Tarea>) => {
    const { sistema, ...updateData } = updates;
    const { data, error } = await supabase
      .from('tareas')
      .update(updateData)
      .eq('id', id)
      .select('*, sistema:sistemas(*)')
      .single();

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      tareas: s.tareas.map((t) => (t.id === id ? data : t)),
    }));

    return data;
  }, []);

  const deleteTarea = useCallback(async (id: string) => {
    const { error } = await supabase.from('tareas').delete().eq('id', id);

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      tareas: s.tareas.filter((t) => t.id !== id),
    }));
  }, []);

  const toggleEstado = useCallback(async (id: string, currentEstado: EstadoTarea) => {
    const nextEstado: Record<EstadoTarea, EstadoTarea> = {
      Pendiente: 'En Progreso',
      'En Progreso': 'Completado',
      Completado: 'Pendiente',
    };

    const { data, error } = await supabase
      .from('tareas')
      .update({ estado: nextEstado[currentEstado] })
      .eq('id', id)
      .select('*, sistema:sistemas(*)')
      .single();

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      tareas: s.tareas.map((t) => (t.id === id ? data : t)),
    }));

    return data;
  }, []);

  useEffect(() => {
    const fetchWithSistema = async (id: string) => {
      const { data } = await supabase
        .from('tareas')
        .select('*, sistema:sistemas(*)')
        .eq('id', id)
        .maybeSingle();
      return data;
    };

    channelRef.current = supabase
      .channel('tareas-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'tareas' },
        async (payload) => {
          const newTarea = await fetchWithSistema(payload.new.id);
          if (newTarea) {
            setState((s) => {
              const exists = s.tareas.some((t) => t.id === newTarea.id);
              if (exists) return s;
              return { ...s, tareas: [newTarea, ...s.tareas] };
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'tareas' },
        async (payload) => {
          const updated = await fetchWithSistema(payload.new.id);
          if (updated) {
            setState((s) => ({
              ...s,
              tareas: s.tareas.map((t) => (t.id === updated.id ? updated : t)),
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'tareas' },
        (payload) => {
          const deleted = payload.old as { id: string };
          setState((s) => ({
            ...s,
            tareas: s.tareas.filter((t) => t.id !== deleted.id),
          }));
        }
      )
      .subscribe();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, []);

  return (
    <TareasContext.Provider
      value={{
        ...state,
        fetchTareas,
        createTarea,
        updateTarea,
        deleteTarea,
        toggleEstado,
      }}
    >
      {children}
    </TareasContext.Provider>
  );
}

export function useTareasStore() {
  const context = useContext(TareasContext);
  if (!context) {
    throw new Error('useTareasStore must be used within a TareasProvider');
  }
  return context;
}
