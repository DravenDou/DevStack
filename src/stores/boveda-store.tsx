import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Credencial } from '@/types/database';

interface BovedaState {
  credenciales: Credencial[];
  loading: boolean;
  error: string | null;
  initialized: boolean;
}

interface BovedaActions {
  fetchCredenciales: (sistemaId?: string) => Promise<void>;
  createCredencial: (credencial: {
    sistema_id: string;
    nombre_credencial: string;
    usuario?: string;
    password?: string;
    notas?: string;
  }) => Promise<Credencial>;
  updateCredencial: (id: string, updates: Partial<Credencial>) => Promise<Credencial>;
  deleteCredencial: (id: string) => Promise<void>;
}

type BovedaContextType = BovedaState & BovedaActions;

const BovedaContext = createContext<BovedaContextType | null>(null);

export function BovedaProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BovedaState>({
    credenciales: [],
    loading: true,
    error: null,
    initialized: false,
  });

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchCredenciales = useCallback(async (sistemaId?: string) => {
    setState((s) => ({ ...s, loading: true, error: null }));

    let query = supabase
      .from('boveda')
      .select('*, sistema:sistemas(*)')
      .order('created_at', { ascending: false });

    if (sistemaId) {
      query = query.eq('sistema_id', sistemaId);
    }

    const { data, error } = await query;

    if (error) {
      setState((s) => ({ ...s, error: error.message, loading: false }));
    } else {
      setState((s) => ({ ...s, credenciales: data || [], loading: false, initialized: true }));
    }
  }, []);

  const createCredencial = useCallback(async (credencial: {
    sistema_id: string;
    nombre_credencial: string;
    usuario?: string;
    password?: string;
    notas?: string;
  }) => {
    const { data, error } = await supabase
      .from('boveda')
      .insert({
        sistema_id: credencial.sistema_id,
        nombre_credencial: credencial.nombre_credencial,
        usuario: credencial.usuario || null,
        password: credencial.password || null,
        notas: credencial.notas || null,
      })
      .select('*, sistema:sistemas(*)')
      .single();

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      credenciales: [data, ...s.credenciales],
    }));

    return data;
  }, []);

  const updateCredencial = useCallback(async (id: string, updates: Partial<Credencial>) => {
    const { sistema, ...updateData } = updates;
    const { data, error } = await supabase
      .from('boveda')
      .update(updateData)
      .eq('id', id)
      .select('*, sistema:sistemas(*)')
      .single();

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      credenciales: s.credenciales.map((c) => (c.id === id ? data : c)),
    }));

    return data;
  }, []);

  const deleteCredencial = useCallback(async (id: string) => {
    const { error } = await supabase.from('boveda').delete().eq('id', id);

    if (error) throw new Error(error.message);

    setState((s) => ({
      ...s,
      credenciales: s.credenciales.filter((c) => c.id !== id),
    }));
  }, []);

  useEffect(() => {
    const fetchWithSistema = async (id: string) => {
      const { data } = await supabase
        .from('boveda')
        .select('*, sistema:sistemas(*)')
        .eq('id', id)
        .maybeSingle();
      return data;
    };

    channelRef.current = supabase
      .channel('boveda-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'boveda' },
        async (payload) => {
          const newCredencial = await fetchWithSistema(payload.new.id);
          if (newCredencial) {
            setState((s) => {
              const exists = s.credenciales.some((c) => c.id === newCredencial.id);
              if (exists) return s;
              return { ...s, credenciales: [newCredencial, ...s.credenciales] };
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'boveda' },
        async (payload) => {
          const updated = await fetchWithSistema(payload.new.id);
          if (updated) {
            setState((s) => ({
              ...s,
              credenciales: s.credenciales.map((c) => (c.id === updated.id ? updated : c)),
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'boveda' },
        (payload) => {
          const deleted = payload.old as { id: string };
          setState((s) => ({
            ...s,
            credenciales: s.credenciales.filter((c) => c.id !== deleted.id),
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
    <BovedaContext.Provider
      value={{
        ...state,
        fetchCredenciales,
        createCredencial,
        updateCredencial,
        deleteCredencial,
      }}
    >
      {children}
    </BovedaContext.Provider>
  );
}

export function useBovedaStore() {
  const context = useContext(BovedaContext);
  if (!context) {
    throw new Error('useBovedaStore must be used within a BovedaProvider');
  }
  return context;
}
