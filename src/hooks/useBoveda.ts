import { useEffect } from 'react';
import { useBovedaStore } from '@/stores/boveda-store';

export function useBoveda(sistemaId?: string) {
  const {
    credenciales,
    loading,
    error,
    initialized,
    fetchCredenciales,
    createCredencial,
    updateCredencial,
    deleteCredencial,
  } = useBovedaStore();

  useEffect(() => {
    if (!initialized) {
      fetchCredenciales(sistemaId);
    }
  }, [initialized, sistemaId, fetchCredenciales]);

  const filteredCredenciales = sistemaId
    ? credenciales.filter((c) => c.sistema_id === sistemaId)
    : credenciales;

  return {
    credenciales: filteredCredenciales,
    loading,
    error,
    refetch: () => fetchCredenciales(sistemaId),
    createCredencial,
    updateCredencial,
    deleteCredencial,
  };
}
