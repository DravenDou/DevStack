import {
  Server,
  Lock,
  CheckSquare,
  Plus,
  Activity,
  AlertTriangle,
  Rocket,
  Bug,
  TrendingUp,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { BentoCard, BentoGrid } from '@/components/ui/bento-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DashboardSkeleton } from '@/components/ui/loading-skeletons';
import { useSistemas } from '@/hooks/useSistemas';
import { useTareas } from '@/hooks/useTareas';
import { useBoveda } from '@/hooks/useBoveda';
import { getTipoTareaVariant, formatRelativeTime } from '@/lib/helpers';
import type { Page } from '@/components/layout/sidebar';

interface DashboardProps {
  onNavigate: (page: Page) => void;
  onAddSystem: () => void;
  onAddCredential: () => void;
  onAddTask: () => void;
}

export function Dashboard({ onNavigate, onAddSystem, onAddCredential, onAddTask }: DashboardProps) {
  const { sistemas, loading: sistemasLoading } = useSistemas();
  const { tareas, loading: tareasLoading } = useTareas();
  const { credenciales, loading: credencialesLoading } = useBoveda();

  const isLoading = sistemasLoading || tareasLoading || credencialesLoading;

  const sistemasActivos = sistemas.filter((s) => s.estado === 'Activo').length;
  const tareasCriticas = tareas.filter((t) => t.prioridad === 'Critica' && t.estado !== 'Completado');
  const tareasCompletadas = tareas.filter((t) => t.estado === 'Completado').length;
  const deploysPendientes = tareas.filter((t) => t.tipo === 'Deploy' && t.estado !== 'Completado').length;
  const bugsPendientes = tareas.filter((t) => t.tipo === 'Bug' && t.estado !== 'Completado').length;

  if (isLoading) {
    return (
      <div className="flex-1 p-4 md:p-8 overflow-auto">
        <Header
          title="Panel Principal"
          subtitle="Vista general de tu infraestructura de desarrollo"
        />
        <DashboardSkeleton />
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 md:p-8 overflow-auto">
      <Header
        title="Panel Principal"
        subtitle="Vista general de tu infraestructura de desarrollo"
      />

      <div className="space-y-4 md:space-y-6">
        <BentoGrid>
          <BentoCard className="md:col-span-2 lg:col-span-2" hover={false}>
            <div className="flex items-start justify-between mb-6">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Estado Global</h3>
                <p className="text-2xl font-semibold tracking-tight">
                  {sistemasActivos} de {sistemas.length} sistemas activos
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center">
                <Activity className="w-6 h-6 text-emerald-600" strokeWidth={1.5} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-secondary rounded-2xl p-4">
                <Server className="w-5 h-5 text-muted-foreground mb-2" strokeWidth={1.5} />
                <p className="text-2xl font-semibold tracking-tight">{sistemas.length}</p>
                <p className="text-xs text-muted-foreground">Sistemas</p>
              </div>
              <div className="bg-secondary rounded-2xl p-4">
                <Lock className="w-5 h-5 text-muted-foreground mb-2" strokeWidth={1.5} />
                <p className="text-2xl font-semibold tracking-tight">{credenciales.length}</p>
                <p className="text-xs text-muted-foreground">Credenciales</p>
              </div>
              <div className="bg-secondary rounded-2xl p-4">
                <CheckSquare className="w-5 h-5 text-muted-foreground mb-2" strokeWidth={1.5} />
                <p className="text-2xl font-semibold tracking-tight">{tareas.length}</p>
                <p className="text-xs text-muted-foreground">Tareas</p>
              </div>
            </div>
          </BentoCard>

          <BentoCard className="lg:col-span-1" hover={false}>
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Accesos Rapidos</h3>
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start rounded-2xl h-12"
                onClick={onAddSystem}
              >
                <Server className="w-4 h-4 mr-3" strokeWidth={1.5} />
                Nuevo Sistema
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start rounded-2xl h-12"
                onClick={onAddCredential}
              >
                <Lock className="w-4 h-4 mr-3" strokeWidth={1.5} />
                Nueva Credencial
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start rounded-2xl h-12"
                onClick={onAddTask}
              >
                <Plus className="w-4 h-4 mr-3" strokeWidth={1.5} />
                Nueva Tarea
              </Button>
            </div>
          </BentoCard>

          <BentoCard className="lg:col-span-1" hover={false}>
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Estadisticas</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-emerald-600" strokeWidth={1.5} />
                  </div>
                  <span className="text-sm">Completadas</span>
                </div>
                <span className="text-lg font-semibold">{tareasCompletadas}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-teal-100 flex items-center justify-center">
                    <Rocket className="w-4 h-4 text-teal-600" strokeWidth={1.5} />
                  </div>
                  <span className="text-sm">Deploys</span>
                </div>
                <span className="text-lg font-semibold">{deploysPendientes}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-red-100 flex items-center justify-center">
                    <Bug className="w-4 h-4 text-red-600" strokeWidth={1.5} />
                  </div>
                  <span className="text-sm">Bugs</span>
                </div>
                <span className="text-lg font-semibold">{bugsPendientes}</span>
              </div>
            </div>
          </BentoCard>
        </BentoGrid>

        <BentoGrid className="grid-cols-1 lg:grid-cols-2">
          <BentoCard hover={false}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-muted-foreground">Tareas Criticas</h3>
              <Badge variant="error" className="gap-1">
                <AlertTriangle className="w-3 h-3" strokeWidth={1.5} />
                {tareasCriticas.length}
              </Badge>
            </div>
            {tareasCriticas.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No hay tareas criticas pendientes
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {tareasCriticas.slice(0, 4).map((tarea) => (
                  <div
                    key={tarea.id}
                    className="flex items-center justify-between p-3 bg-secondary rounded-2xl"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-red-100 flex items-center justify-center">
                        {tarea.tipo === 'Bug' && <Bug className="w-4 h-4 text-red-600" strokeWidth={1.5} />}
                        {tarea.tipo === 'Deploy' && <Rocket className="w-4 h-4 text-red-600" strokeWidth={1.5} />}
                        {tarea.tipo === 'Tarea' && <CheckSquare className="w-4 h-4 text-red-600" strokeWidth={1.5} />}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{tarea.titulo}</p>
                        {tarea.sistema && (
                          <p className="text-xs text-muted-foreground">{tarea.sistema.nombre}</p>
                        )}
                      </div>
                    </div>
                    <Badge variant={getTipoTareaVariant(tarea.tipo)}>{tarea.tipo}</Badge>
                  </div>
                ))}
                {tareasCriticas.length > 4 && (
                  <Button
                    variant="ghost"
                    className="w-full rounded-2xl text-muted-foreground"
                    onClick={() => onNavigate('tareas')}
                  >
                    Ver todas las tareas
                  </Button>
                )}
              </div>
            )}
          </BentoCard>

          <BentoCard hover={false}>
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Actividad Reciente</h3>
            {tareas.length === 0 && sistemas.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No hay actividad reciente
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {[...tareas, ...sistemas]
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                  .slice(0, 5)
                  .map((item) => {
                    const isTarea = 'titulo' in item;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 p-3 bg-secondary rounded-2xl"
                      >
                        <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center">
                          {isTarea ? (
                            <CheckSquare className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                          ) : (
                            <Server className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {isTarea ? (item as typeof tareas[0]).titulo : (item as typeof sistemas[0]).nombre}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {isTarea ? 'Tarea creada' : 'Sistema agregado'}
                          </p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}
          </BentoCard>
        </BentoGrid>
      </div>
    </div>
  );
}
