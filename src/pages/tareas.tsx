import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  CheckSquare,
  Bug,
  Rocket,
  Circle,
  CheckCircle2,
  PlayCircle,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  Server,
  Filter,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { BentoCard } from '@/components/ui/bento-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { TasksPageSkeleton } from '@/components/ui/loading-skeletons';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { TareaDialog } from '@/components/dialogs/tarea-dialog';
import { useTareas } from '@/hooks/useTareas';
import {
  getPrioridadVariant,
  getTipoTareaVariant,
  isOverdue,
} from '@/lib/helpers';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { Tarea } from '@/types/database';

interface TareasPageProps {
  dialogOpen: boolean;
  onDialogOpenChange: (open: boolean) => void;
}

const tipoIcons = {
  Bug: Bug,
  Tarea: CheckSquare,
  Deploy: Rocket,
};

const estadoIcons = {
  Pendiente: Circle,
  'En Progreso': PlayCircle,
  Completado: CheckCircle2,
};

export function TareasPage({ dialogOpen, onDialogOpenChange }: TareasPageProps) {
  const { tareas, loading, deleteTarea, toggleEstado } = useTareas();
  const [search, setSearch] = useState('');
  const [filterPrioridad, setFilterPrioridad] = useState<string>('all');
  const [filterTipo, setFilterTipo] = useState<string>('all');
  const [filterEstado, setFilterEstado] = useState<string>('all');
  const [editingTarea, setEditingTarea] = useState<Tarea | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredTareas = tareas.filter((t) => {
    const matchesSearch = t.titulo.toLowerCase().includes(search.toLowerCase());
    const matchesPrioridad = filterPrioridad === 'all' || t.prioridad === filterPrioridad;
    const matchesTipo = filterTipo === 'all' || t.tipo === filterTipo;
    const matchesEstado = filterEstado === 'all' || t.estado === filterEstado;
    return matchesSearch && matchesPrioridad && matchesTipo && matchesEstado;
  });

  const handleToggleEstado = async (tarea: Tarea) => {
    try {
      await toggleEstado(tarea.id, tarea.estado);
      toast.success('Estado actualizado');
    } catch (error) {
      toast.error('Error al actualizar estado');
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await deleteTarea(deletingId);
      toast.success('Tarea eliminada correctamente');
    } catch (error) {
      toast.error('Error al eliminar la tarea');
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (tarea: Tarea) => {
    setEditingTarea(tarea);
    onDialogOpenChange(true);
  };

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setEditingTarea(null);
    }
    onDialogOpenChange(open);
  };

  useEffect(() => {
    if (!dialogOpen) {
      setEditingTarea(null);
    }
  }, [dialogOpen]);

  const hasActiveFilters = filterPrioridad !== 'all' || filterTipo !== 'all' || filterEstado !== 'all';

  const clearFilters = () => {
    setFilterPrioridad('all');
    setFilterTipo('all');
    setFilterEstado('all');
  };

  return (
    <div className="flex-1 p-4 md:p-8 overflow-auto">
      <Header
        title="Tareas"
        subtitle="Gestiona tus tareas tecnicas y pendientes"
        showSearch
        searchValue={search}
        onSearchChange={setSearch}
      />

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex flex-wrap gap-2 flex-1">
          <Select value={filterTipo} onValueChange={setFilterTipo}>
            <SelectTrigger className="w-32 rounded-2xl">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="Bug">Bug</SelectItem>
              <SelectItem value="Tarea">Tarea</SelectItem>
              <SelectItem value="Deploy">Deploy</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterPrioridad} onValueChange={setFilterPrioridad}>
            <SelectTrigger className="w-32 rounded-2xl">
              <SelectValue placeholder="Prioridad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="Baja">Baja</SelectItem>
              <SelectItem value="Media">Media</SelectItem>
              <SelectItem value="Alta">Alta</SelectItem>
              <SelectItem value="Critica">Critica</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterEstado} onValueChange={setFilterEstado}>
            <SelectTrigger className="w-36 rounded-2xl">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="Pendiente">Pendiente</SelectItem>
              <SelectItem value="En Progreso">En Progreso</SelectItem>
              <SelectItem value="Completado">Completado</SelectItem>
            </SelectContent>
          </Select>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="rounded-2xl text-muted-foreground"
            >
              Limpiar filtros
            </Button>
          )}
        </div>
        <Button
          onClick={() => onDialogOpenChange(true)}
          className="rounded-2xl gap-2"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Nueva Tarea
        </Button>
      </div>

      {loading ? (
        <TasksPageSkeleton />
      ) : filteredTareas.length === 0 ? (
        search || hasActiveFilters ? (
          <EmptyState
            icon={Filter}
            title="Sin resultados"
            description="No se encontraron tareas que coincidan con tus filtros."
            actionLabel="Limpiar filtros"
            onAction={clearFilters}
          />
        ) : (
          <EmptyState
            icon={CheckSquare}
            title="Sin tareas"
            description="Agrega tu primera tarea para comenzar a organizar tu trabajo."
            actionLabel="Agregar Tarea"
            onAction={() => onDialogOpenChange(true)}
          />
        )
      ) : (
        <BentoCard hover={false} className="p-0 overflow-hidden">
          <div className="divide-y divide-border">
            {filteredTareas.map((tarea) => {
              const TipoIcon = tipoIcons[tarea.tipo];
              const EstadoIcon = estadoIcons[tarea.estado];
              const overdue = isOverdue(tarea.fecha_vencimiento) && tarea.estado !== 'Completado';

              return (
                <div
                  key={tarea.id}
                  className={cn(
                    'flex items-center gap-4 p-4 md:p-5 hover:bg-secondary/50 transition-colors',
                    tarea.estado === 'Completado' && 'opacity-60'
                  )}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 rounded-xl flex-shrink-0"
                    onClick={() => handleToggleEstado(tarea)}
                  >
                    <EstadoIcon
                      className={cn(
                        'w-5 h-5',
                        tarea.estado === 'Completado' && 'text-emerald-500',
                        tarea.estado === 'En Progreso' && 'text-sky-500',
                        tarea.estado === 'Pendiente' && 'text-muted-foreground'
                      )}
                      strokeWidth={1.5}
                    />
                  </Button>

                  <div
                    className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                      tarea.tipo === 'Bug' && 'bg-red-100',
                      tarea.tipo === 'Tarea' && 'bg-sky-100',
                      tarea.tipo === 'Deploy' && 'bg-teal-100'
                    )}
                  >
                    <TipoIcon
                      className={cn(
                        'w-5 h-5',
                        tarea.tipo === 'Bug' && 'text-red-600',
                        tarea.tipo === 'Tarea' && 'text-sky-600',
                        tarea.tipo === 'Deploy' && 'text-teal-600'
                      )}
                      strokeWidth={1.5}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p
                        className={cn(
                          'font-medium tracking-tight',
                          tarea.estado === 'Completado' && 'line-through'
                        )}
                      >
                        {tarea.titulo}
                      </p>
                      <Badge variant={getPrioridadVariant(tarea.prioridad)}>
                        {tarea.prioridad}
                      </Badge>
                      <Badge variant={getTipoTareaVariant(tarea.tipo)}>
                        {tarea.tipo}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      {tarea.sistema && (
                        <span className="flex items-center gap-1">
                          <Server className="w-3 h-3" strokeWidth={1.5} />
                          {tarea.sistema.nombre}
                        </span>
                      )}
                      {tarea.fecha_vencimiento && (
                        <span
                          className={cn(
                            'flex items-center gap-1',
                            overdue && 'text-red-500'
                          )}
                        >
                          <Calendar className="w-3 h-3" strokeWidth={1.5} />
                          {format(new Date(tarea.fecha_vencimiento), 'dd MMM', { locale: es })}
                          {overdue && ' (vencida)'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-xl"
                      onClick={() => handleEdit(tarea)}
                    >
                      <Pencil className="w-4 h-4" strokeWidth={1.5} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-xl text-destructive hover:text-destructive"
                      onClick={() => setDeletingId(tarea.id)}
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </BentoCard>
      )}

      <TareaDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        tarea={editingTarea}
      />

      <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Tarea</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion eliminara la tarea permanentemente.
              Esta accion no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="rounded-2xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
