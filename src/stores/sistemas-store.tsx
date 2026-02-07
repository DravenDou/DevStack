import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Sistema, EstadoSistema } from '@/types/database';

interface SistemasState {
  sistemas: Sistema[];
  loading: boolean;
  error: string | null;
  initialized: boolean;
}

interface SistemasActions {
  fetchSistemas: () => Promise<void>;
  createSistema: (sistema: {
    nombre: string;
    url_proyecto?: string;
    ip_servidor?: string;
    estado?: EstadoSistema;
    descripcion?: string;
  }) => Promise<Sistema>;
  updateSistema: (id: string, updates: Partial<Sistema>) => Promise<Sistema>;
  deleteSistema: (id: string) => Promise<void>;
  getSistemaById: (id: string) => Promise<Sistema | null>;
}

type SistemasContextType = SistemasState & SistemasActions;

const SistemasContext = createContext<SistemasContextType | null>(null);

export function SistemasProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SistemasState>({
    sistemas: [],
    loading: true,
    error: null,
    initialized: false,
  });

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchSistemas = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));

    const { data, error } = await supabase
      .from('sistemas')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setState((s) => ({ ...s, error: error.message, loading: false }));
    } else {
      setState((s) => ({ ...s, sistemas: data || [], loading: false, initialized: true }));
    }
  }, []);

  const createSistema = useCallback(async (sistema: {
    nombre: string;
    url_proyecto?: string;
    ip_servidor?: string;
    estado?: EstadoSistema;
    descripcion?: string;
  }) => {
    const { data, error } = await supabase
      .from('sistemas')
      .insert({
        nombre: sistema.nombre,
        url_proyecto: sistema.url_proyecto || null,
        ip_servidor: sistema.ip_servidor || null,
        estado: sistema.estado || 'Activo',
        descripcion: sistema.descripcion || null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      sistemas: [data, ...s.sistemas],
    }));

    return data;
  }, []);

  const updateSistema = useCallback(async (id: string, updates: Partial<Sistema>) => {
    const { data, error } = await supabase
      .from('sistemas')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      sistemas: s.sistemas.map((sys) => (sys.id === id ? data : sys)),
    }));

    return data;
  }, []);

  const deleteSistema = useCallback(async (id: string) => {
    const { error } = await supabase.from('sistemas').delete().eq('id', id);

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      sistemas: s.sistemas.filter((sys) => sys.id !== id),
    }));
  }, []);

  const getSistemaById = useCallback(async (id: string) => {
    const { data, error } = await supabase
      .from('sistemas')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data;
  }, []);

  useEffect(() => {
    channelRef.current = supabase
      .channel('sistemas-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'sistemas' },
        (payload) => {
          const newSistema = payload.new as Sistema;
          setState((s) => {
            const exists = s.sistemas.some((sys) => sys.id === newSistema.id);
            if (exists) return s;
            return { ...s, sistemas: [newSistema, ...s.sistemas] };
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'sistemas' },
        (payload) => {
          const updated = payload.new as Sistema;
          setState((s) => ({
            ...s,
            sistemas: s.sistemas.map((sys) => (sys.id === updated.id ? updated : sys)),
          }));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'sistemas' },
        (payload) => {
          const deleted = payload.old as { id: string };
          setState((s) => ({
            ...s,
            sistemas: s.sistemas.filter((sys) => sys.id !== deleted.id),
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
    <SistemasContext.Provider
      value={{
        ...state,
        fetchSistemas,
        createSistema,
        updateSistema,
        deleteSistema,
        getSistemaById,
      }}
    >
      {children}
    </SistemasContext.Provider>
  );
}

export function useSistemasStore() {
  const context = useContext(SistemasContext);
  if (!context) {
    throw new Error('useSistemasStore must be used within a SistemasProvider');
  }
  return context;
}
