import { useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  Copy,
  Pencil,
  Trash2,
  Plus,
  Server,
  User,
  Key,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { BentoCard } from '@/components/ui/bento-card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { CredentialsPageSkeleton } from '@/components/ui/loading-skeletons';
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
import { CredencialDialog } from '@/components/dialogs/credencial-dialog';
import { useBoveda } from '@/hooks/useBoveda';
import { useSistemas } from '@/hooks/useSistemas';
import { toast } from 'sonner';
import type { Credencial } from '@/types/database';

interface BovedaPageProps {
  dialogOpen: boolean;
  onDialogOpenChange: (open: boolean) => void;
}

export function BovedaPage({ dialogOpen, onDialogOpenChange }: BovedaPageProps) {
  const { credenciales, loading, deleteCredencial } = useBoveda();
  const { sistemas } = useSistemas();
  const [search, setSearch] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
  const [editingCredencial, setEditingCredencial] = useState<Credencial | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredCredenciales = credenciales.filter(
    (c) =>
      c.nombre_credencial.toLowerCase().includes(search.toLowerCase()) ||
      c.sistema?.nombre.toLowerCase().includes(search.toLowerCase())
  );

  const credencialesPorSistema = filteredCredenciales.reduce(
    (acc, cred) => {
      const sistemaId = cred.sistema_id;
      if (!acc[sistemaId]) {
        acc[sistemaId] = {
          sistema: cred.sistema || sistemas.find((s) => s.id === sistemaId),
          credenciales: [],
        };
      }
      acc[sistemaId].credenciales.push(cred);
      return acc;
    },
    {} as Record<string, { sistema: typeof sistemas[0] | undefined; credenciales: Credencial[] }>
  );

  const togglePasswordVisibility = (id: string) => {
    const newVisible = new Set(visiblePasswords);
    if (newVisible.has(id)) {
      newVisible.delete(id);
    } else {
      newVisible.add(id);
    }
    setVisiblePasswords(newVisible);
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado al portapapeles`);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await deleteCredencial(deletingId);
      toast.success('Credencial eliminada correctamente');
    } catch (error) {
      toast.error('Error al eliminar la credencial');
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (credencial: Credencial) => {
    setEditingCredencial(credencial);
    onDialogOpenChange(true);
  };

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setEditingCredencial(null);
    }
    onDialogOpenChange(open);
  };

  return (
    <div className="flex-1 p-4 md:p-8 overflow-auto">
      <Header
        title="Boveda"
        subtitle="Gestiona tus credenciales de forma segura"
        showSearch
        searchValue={search}
        onSearchChange={setSearch}
      />

      <div className="flex justify-end mb-6">
        <Button
          onClick={() => onDialogOpenChange(true)}
          className="rounded-2xl gap-2"
          disabled={sistemas.length === 0}
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Nueva Credencial
        </Button>
      </div>

      {loading ? (
        <CredentialsPageSkeleton />
      ) : filteredCredenciales.length === 0 ? (
        search ? (
          <EmptyState
            icon={Lock}
            title="Sin resultados"
            description="No se encontraron credenciales que coincidan con tu busqueda."
          />
        ) : sistemas.length === 0 ? (
          <EmptyState
            icon={Server}
            title="Primero agrega un sistema"
            description="Necesitas crear al menos un sistema antes de agregar credenciales."
          />
        ) : (
          <EmptyState
            icon={Lock}
            title="Sin credenciales"
            description="Agrega tu primera credencial para mantener tus accesos seguros."
            actionLabel="Agregar Credencial"
            onAction={() => onDialogOpenChange(true)}
          />
        )
      ) : (
        <div className="space-y-6">
          {Object.entries(credencialesPorSistema).map(([sistemaId, { sistema, credenciales: creds }]) => (
            <div key={sistemaId}>
              <BentoCard hover={false}>
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border">
                  <div className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center">
                    <Server className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="font-medium tracking-tight">{sistema?.nombre || 'Sistema'}</h3>
                    <p className="text-sm text-muted-foreground">
                      {creds.length} {creds.length === 1 ? 'credencial' : 'credenciales'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {creds.map((cred) => (
                    <div
                      key={cred.id}
                      className="p-4 bg-secondary rounded-2xl"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-background flex items-center justify-center">
                            <Key className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{cred.nombre_credencial}</p>
                            {cred.notas && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                {cred.notas}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl"
                            onClick={() => handleEdit(cred)}
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl text-destructive hover:text-destructive"
                            onClick={() => setDeletingId(cred.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {cred.usuario && (
                          <div className="flex items-center justify-between p-3 bg-background rounded-xl">
                            <div className="flex items-center gap-2 min-w-0">
                              <User className="w-4 h-4 text-muted-foreground flex-shrink-0" strokeWidth={1.5} />
                              <span className="text-sm truncate">{cred.usuario}</span>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 rounded-lg flex-shrink-0"
                              onClick={() => handleCopy(cred.usuario!, 'Usuario')}
                            >
                              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </Button>
                          </div>
                        )}
                        {cred.password && (
                          <div className="flex items-center justify-between p-3 bg-background rounded-xl">
                            <div className="flex items-center gap-2 min-w-0">
                              <Lock className="w-4 h-4 text-muted-foreground flex-shrink-0" strokeWidth={1.5} />
                              <span className="text-sm font-mono truncate">
                                {visiblePasswords.has(cred.id) ? cred.password : '••••••••'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 rounded-lg"
                                onClick={() => togglePasswordVisibility(cred.id)}
                              >
                                {visiblePasswords.has(cred.id) ? (
                                  <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 rounded-lg"
                                onClick={() => handleCopy(cred.password!, 'Contrasena')}
                              >
                                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </BentoCard>
            </div>
          ))}
        </div>
      )}

      <CredencialDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        credencial={editingCredencial}
      />

      <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Credencial</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion eliminara la credencial permanentemente.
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
