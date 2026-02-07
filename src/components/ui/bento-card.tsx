import { cn } from '@/lib/utils';

interface BentoCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
}

export function BentoCard({ children, className, onClick, hover = true }: BentoCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-card rounded-3xl p-6 bento-shadow transition-all duration-200',
        hover && 'hover:bento-shadow-hover hover:scale-[1.01] cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  );
}

interface BentoGridProps {
  children: React.ReactNode;
  className?: string;
}

export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div
      className={cn(
        'grid gap-4 md:gap-6',
        'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
        className
      )}
    >
      {children}
    </div>
  );
}
