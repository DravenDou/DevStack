import { useState } from 'react';
import { useTheme } from 'next-themes';
import {
  LayoutDashboard,
  Server,
  Lock,
  CheckSquare,
  Layers,
  Menu,
  Moon,
  Sun,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

type Page = 'dashboard' | 'sistemas' | 'boveda' | 'tareas';

interface SidebarProps {
  currentPage: Page;
  onPageChange: (page: Page) => void;
}

const navItems = [
  { id: 'dashboard' as Page, label: 'Panel', icon: LayoutDashboard },
  { id: 'sistemas' as Page, label: 'Sistemas', icon: Server },
  { id: 'boveda' as Page, label: 'Boveda', icon: Lock },
  { id: 'tareas' as Page, label: 'Tareas', icon: CheckSquare },
];

function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-all hover:scale-[1.02] active:scale-[0.98]"
    >
      {theme === 'dark' ? (
        <>
          <Sun className="w-5 h-5" strokeWidth={1.5} />
          Modo Claro
        </>
      ) : (
        <>
          <Moon className="w-5 h-5" strokeWidth={1.5} />
          Modo Oscuro
        </>
      )}
    </button>
  );
}

function NavContent({ currentPage, onPageChange, onItemClick }: SidebarProps & { onItemClick?: () => void }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-6 border-b border-border">
        <div className="w-10 h-10 rounded-2xl bg-foreground flex items-center justify-center">
          <Layers className="w-5 h-5 text-background" strokeWidth={1.5} />
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">DevStack</h1>
          <p className="text-xs text-muted-foreground">Centro de Operaciones</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onPageChange(item.id);
                onItemClick?.();
              }}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all hover:scale-[1.02] active:scale-[0.98]',
                isActive
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              <item.icon className="w-5 h-5" strokeWidth={1.5} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-2 border-t border-border">
        <ThemeToggle />
      </div>

      <div className="px-4 py-4">
        <p className="text-xs text-muted-foreground text-center">
          Open Source Project
        </p>
      </div>
    </div>
  );
}

export function Sidebar({ currentPage, onPageChange }: SidebarProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="hidden lg:flex w-64 flex-col bg-card border-r border-border h-screen sticky top-0">
        <NavContent currentPage={currentPage} onPageChange={onPageChange} />
      </aside>

      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="rounded-2xl bg-card bento-shadow"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <NavContent
              currentPage={currentPage}
              onPageChange={onPageChange}
              onItemClick={() => setOpen(false)}
            />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

export type { Page };
