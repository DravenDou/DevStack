import type { EstadoSistema, Prioridad, TipoTarea, EstadoTarea } from '@/types/database';

export const getEstadoSistemaVariant = (estado: EstadoSistema) => {
  const variants: Record<EstadoSistema, 'success' | 'warning' | 'error'> = {
    'Activo': 'success',
    'Mantenimiento': 'warning',
    'Caido': 'error',
  };
  return variants[estado];
};

export const getPrioridadVariant = (prioridad: Prioridad) => {
  const variants: Record<Prioridad, 'success' | 'warning' | 'orange' | 'error'> = {
    'Baja': 'success',
    'Media': 'warning',
    'Alta': 'orange',
    'Critica': 'error',
  };
  return variants[prioridad];
};

export const getTipoTareaVariant = (tipo: TipoTarea) => {
  const variants: Record<TipoTarea, 'error' | 'info' | 'teal'> = {
    'Bug': 'error',
    'Tarea': 'info',
    'Deploy': 'teal',
  };
  return variants[tipo];
};

export const getEstadoTareaVariant = (estado: EstadoTarea) => {
  const variants: Record<EstadoTarea, 'neutral' | 'info' | 'success'> = {
    'Pendiente': 'neutral',
    'En Progreso': 'info',
    'Completado': 'success',
  };
  return variants[estado];
};

export const formatRelativeTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Hace un momento';
  if (diffMins < 60) return `Hace ${diffMins} ${diffMins === 1 ? 'minuto' : 'minutos'}`;
  if (diffHours < 24) return `Hace ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;
  if (diffDays < 7) return `Hace ${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;

  return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
};

export const isOverdue = (dateString: string | null) => {
  if (!dateString) return false;
  const date = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
};
