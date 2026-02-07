import type { ReactNode } from 'react';
import { SistemasProvider } from './sistemas-store';
import { BovedaProvider } from './boveda-store';
import { TareasProvider } from './tareas-store';

export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <SistemasProvider>
      <BovedaProvider>
        <TareasProvider>
          {children}
        </TareasProvider>
      </BovedaProvider>
    </SistemasProvider>
  );
}
