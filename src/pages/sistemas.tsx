import { useState } from 'react';
import {
  Server,
  ExternalLink,
  Copy,
  Pencil,
  Trash2,
  Plus,
  MoreVertical,
  Download,
  FileJson,
  FileCode,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { BentoCard } from '@/components/ui/bento-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SystemsPageSkeleton } from '@/components/ui/loading-skeletons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { SistemaDialog } from '@/components/dialogs/sistema-dialog';
import { useSistemas } from '@/hooks/useSistemas';
import { useBoveda } from '@/hooks/useBoveda';
import { getEstadoSistemaVariant } from '@/lib/helpers';
import { exportAsEnv, exportAsJson, downloadFile } from '@/lib/export';
import { toast } from 'sonner';
import type { Sistema } from '@/types/database';

interface SistemasPageProps {
  dialogOpen: boolean;
  onDialogOpenChange: (open: boolean) => void;
}

export function SistemasPage({ dialogOpen, onDialogOpenChange }: SistemasPageProps) {
  const { sistemas, loading, deleteSistema } = useSistemas();
  const { credenciales } = useBoveda();
  const [search, setSearch] = useState('');
  const [editingSistema, setEditingSistema] = useState<Sistema | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredSistemas = sistemas.filter((s) =>
    s.nombre.toLowerCase().includes(search.toLowerCase())
  );

  const getCredencialesForSistema = (sistemaId: string) => {
    return credenciales.filter((c) => c.sistema_id === sistemaId);
  };

  const handleExportEnv = (sistema: Sistema) => {
    const sistemaCredenciales = getCredencialesForSistema(sistema.id);
    const content = exportAsEnv({ sistema, credenciales: sistemaCredenciales });
    const filename = `${sistema.nombre.toLowerCase().replace(/[^a-z0-9]/g, '-')}.env`;
    downloadFile(content, filename, 'text/plain');
    toast.success('Archivo .env exportado correctamente');
  };

  const handleExportJson = (sistema: Sistema) => {
    const sistemaCredenciales = getCredencialesForSistema(sistema.id);
    const content = exportAsJson({ sistema, credenciales: sistemaCredenciales });
    const filename = `${sistema.nombre.toLowerCase().replace(/[^a-z0-9]/g, '-')}.json`;
    downloadFile(content, filename, 'application/json');
    toast.success('Archivo JSON exportado correctamente');
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado al portapapeles`);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await deleteSistema(deletingId);
      toast.success('Sistema eliminado correctamente');
    } catch (error) {
      toast.error('Error al eliminar el sistema');
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (sistema: Sistema) => {
    setEditingSistema(sistema);
    onDialogOpenChange(true);
  };

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setEditingSistema(null);
    }
    onDialogOpenChange(open);
  };

  return (
    <div className="flex-1 p-4 md:p-8 overflow-auto">
      <Header
        title="Sistemas"
        subtitle="Gestiona tus proyectos y servidores"
        showSearch
        searchValue={search}
        onSearchChange={setSearch}
      />

      <div className="flex justify-end mb-6">
        <Button
          onClick={() => onDialogOpenChange(true)}
          className="rounded-2xl gap-2"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Nuevo Sistema
        </Button>
      </div>

      {loading ? (
        <SystemsPageSkeleton />
      ) : filteredSistemas.length === 0 ? (
        search ? (
          <EmptyState
            icon={Server}
            title="Sin resultados"
            description="No se encontraron sistemas que coincidan con tu busqueda."
          />
        ) : (
          <EmptyState
            icon={Server}
            title="Sin sistemas"
            description="Agrega tu primer sistema para comenzar a organizar tu infraestructura."
            actionLabel="Agregar Sistema"
            onAction={() => onDialogOpenChange(true)}
          />
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {filteredSistemas.map((sistema) => (
            <div key={sistema.id}>
              <BentoCard className="h-full" hover={false}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center">
                      <Server className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
                    </div>
                    <div>
                      <h3 className="font-medium tracking-tight">{sistema.nombre}</h3>
                      <Badge variant={getEstadoSistemaVariant(sistema.estado)} className="mt-1">
                        {sistema.estado}
                      </Badge>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="rounded-xl h-8 w-8">
                        <MoreVertical className="w-4 h-4" strokeWidth={1.5} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-2xl">
                      <DropdownMenuItem
                        onClick={() => handleEdit(sistema)}
                        className="rounded-xl"
                      >
                        <Pencil className="w-4 h-4 mr-2" strokeWidth={1.5} />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger className="rounded-xl">
                          <Download className="w-4 h-4 mr-2" strokeWidth={1.5} />
                          Exportar
                        </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent className="rounded-2xl">
                          <DropdownMenuItem
                            onClick={() => handleExportEnv(sistema)}
                            className="rounded-xl"
                          >
                            <FileCode className="w-4 h-4 mr-2" strokeWidth={1.5} />
                            Como .env
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleExportJson(sistema)}
                            className="rounded-xl"
                          >
                            <FileJson className="w-4 h-4 mr-2" strokeWidth={1.5} />
                            Como JSON
                          </DropdownMenuItem>
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setDeletingId(sistema.id)}
                        className="rounded-xl text-destructive focus:text-destructive"
                      >
                        <Trash2 className="w-4 h-4 mr-2" strokeWidth={1.5} />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="space-y-3">
                  {sistema.url_proyecto && (
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-2xl">
                      <div className="flex items-center gap-2 min-w-0">
                        <ExternalLink className="w-4 h-4 text-muted-foreground flex-shrink-0" strokeWidth={1.5} />
                        <a
                          href={sistema.url_proyecto}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm truncate text-foreground hover:text-primary"
                        >
                          {sistema.url_proyecto}
                        </a>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-xl flex-shrink-0"
                        onClick={() => handleCopy(sistema.url_proyecto!, 'URL')}
                      >
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </Button>
                    </div>
                  )}
                  {sistema.ip_servidor && (
                    <div className="flex items-center justify-between p-3 bg-secondary rounded-2xl">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono">IP</span>
                        <span className="text-sm font-mono">{sistema.ip_servidor}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-xl"
                        onClick={() => handleCopy(sistema.ip_servidor!, 'IP')}
                      >
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </Button>
                    </div>
                  )}
                  {sistema.descripcion && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {sistema.descripcion}
                    </p>
                  )}
                </div>
              </BentoCard>
            </div>
          ))}
        </div>
      )}

      <SistemaDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        sistema={editingSistema}
      />

      <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Sistema</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion eliminara el sistema y todas sus credenciales asociadas.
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
