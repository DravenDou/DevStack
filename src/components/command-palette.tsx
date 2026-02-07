import { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Server,
  Lock,
  CheckSquare,
  Plus,
  Moon,
  Sun,
  ArrowRight,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { useSistemasStore } from '@/stores/sistemas-store';
import { useTareasStore } from '@/stores/tareas-store';
import { useBovedaStore } from '@/stores/boveda-store';
import type { Page } from '@/components/layout/sidebar';

interface CommandPaletteProps {
  onNavigate: (page: Page) => void;
  onAddSystem: () => void;
  onAddCredential: () => void;
  onAddTask: () => void;
}

export function CommandPalette({
  onNavigate,
  onAddSystem,
  onAddCredential,
  onAddTask,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const { sistemas } = useSistemasStore();
  const { tareas } = useTareasStore();
  const { credenciales } = useBovedaStore();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const runCommand = useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, []);

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Buscar sistemas, tareas, credenciales..." />
      <CommandList>
        <CommandEmpty>No se encontraron resultados.</CommandEmpty>

        <CommandGroup heading="Navegacion">
          <CommandItem onSelect={() => runCommand(() => onNavigate('dashboard'))}>
            <LayoutDashboard className="mr-2 h-4 w-4" strokeWidth={1.5} />
            <span>Panel Principal</span>
            <CommandShortcut>Inicio</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => onNavigate('sistemas'))}>
            <Server className="mr-2 h-4 w-4" strokeWidth={1.5} />
            <span>Sistemas</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => onNavigate('boveda'))}>
            <Lock className="mr-2 h-4 w-4" strokeWidth={1.5} />
            <span>Boveda</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => onNavigate('tareas'))}>
            <CheckSquare className="mr-2 h-4 w-4" strokeWidth={1.5} />
            <span>Tareas</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Acciones rapidas">
          <CommandItem onSelect={() => runCommand(onAddSystem)}>
            <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
            <span>Nuevo Sistema</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(onAddCredential)}>
            <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
            <span>Nueva Credencial</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(onAddTask)}>
            <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
            <span>Nueva Tarea</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Preferencias">
          <CommandItem
            onSelect={() => runCommand(() => setTheme(theme === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? (
              <Sun className="mr-2 h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="mr-2 h-4 w-4" strokeWidth={1.5} />
            )}
            <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}</span>
          </CommandItem>
        </CommandGroup>

        {sistemas.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Sistemas">
              {sistemas.slice(0, 5).map((sistema) => (
                <CommandItem
                  key={sistema.id}
                  onSelect={() => runCommand(() => onNavigate('sistemas'))}
                >
                  <Server className="mr-2 h-4 w-4" strokeWidth={1.5} />
                  <span>{sistema.nombre}</span>
                  <ArrowRight className="ml-auto h-3 w-3 text-muted-foreground" strokeWidth={1.5} />
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {tareas.filter((t) => t.estado !== 'Completado').length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Tareas pendientes">
              {tareas
                .filter((t) => t.estado !== 'Completado')
                .slice(0, 5)
                .map((tarea) => (
                  <CommandItem
                    key={tarea.id}
                    onSelect={() => runCommand(() => onNavigate('tareas'))}
                  >
                    <CheckSquare className="mr-2 h-4 w-4" strokeWidth={1.5} />
                    <span>{tarea.titulo}</span>
                    <ArrowRight className="ml-auto h-3 w-3 text-muted-foreground" strokeWidth={1.5} />
                  </CommandItem>
                ))}
            </CommandGroup>
          </>
        )}

        {credenciales.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Credenciales">
              {credenciales.slice(0, 5).map((cred) => (
                <CommandItem
                  key={cred.id}
                  onSelect={() => runCommand(() => onNavigate('boveda'))}
                >
                  <Lock className="mr-2 h-4 w-4" strokeWidth={1.5} />
                  <span>{cred.nombre_credencial}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {cred.sistema?.nombre}
                  </span>
                  <ArrowRight className="ml-auto h-3 w-3 text-muted-foreground" strokeWidth={1.5} />
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>

      <div className="flex items-center justify-between border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">
            <span className="text-xs">Cmd</span> K
          </kbd>
          <span>para abrir</span>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>
          <span>para cerrar</span>
        </div>
      </div>
    </CommandDialog>
  );
}
