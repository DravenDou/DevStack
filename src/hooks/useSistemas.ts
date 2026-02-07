import { useEffect } from 'react';
import { useSistemasStore } from '@/stores/sistemas-store';

export function useSistemas() {
  const {
    sistemas,
    loading,
    error,
    initialized,
    fetchSistemas,
    createSistema,
    updateSistema,
    deleteSistema,
    getSistemaById,
  } = useSistemasStore();

  useEffect(() => {
    if (!initialized) {
      fetchSistemas();
    }
  }, [initialized, fetchSistemas]);

  return {
    sistemas,
    loading,
    error,
    refetch: fetchSistemas,
    createSistema,
    updateSistema,
    deleteSistema,
    getSistemaById,
  };
}
