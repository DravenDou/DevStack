import { Search, Database } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface HeaderProps {
  title: string;
  subtitle?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  showSearch?: boolean;
}

export function Header({
  title,
  subtitle,
  searchValue,
  onSearchChange,
  showSearch = false,
}: HeaderProps) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pt-16 lg:pt-0">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-4">
        {showSearch && (
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              strokeWidth={1.5}
            />
            <Input
              type="text"
              placeholder="Buscar..."
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              className="pl-10 w-full sm:w-64 rounded-2xl bg-card border-border"
            />
          </div>
        )}
        <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground bg-secondary px-3 py-2 rounded-2xl">
          <Database className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Conectado</span>
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
        </div>
      </div>
    </header>
  );
}
