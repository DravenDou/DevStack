import { useState } from 'react';
import { Toaster } from 'sonner';
import { Sidebar, type Page } from '@/components/layout/sidebar';
import { Dashboard } from '@/pages/dashboard';
import { SistemasPage } from '@/pages/sistemas';
import { BovedaPage } from '@/pages/boveda';
import { TareasPage } from '@/pages/tareas';
import { AppProvider } from '@/stores/app-provider';
import { ThemeProvider } from '@/components/theme-provider';
import { CommandPalette } from '@/components/command-palette';

function AppContent() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [sistemaDialogOpen, setSistemaDialogOpen] = useState(false);
  const [credencialDialogOpen, setCredencialDialogOpen] = useState(false);
  const [tareaDialogOpen, setTareaDialogOpen] = useState(false);

  const handleAddSystem = () => {
    setCurrentPage('sistemas');
    setSistemaDialogOpen(true);
  };

  const handleAddCredential = () => {
    setCurrentPage('boveda');
    setCredencialDialogOpen(true);
  };

  const handleAddTask = () => {
    setCurrentPage('tareas');
    setTareaDialogOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="flex-1 min-h-screen">
        {currentPage === 'dashboard' && (
          <Dashboard
            onNavigate={setCurrentPage}
            onAddSystem={handleAddSystem}
            onAddCredential={handleAddCredential}
            onAddTask={handleAddTask}
          />
        )}
        {currentPage === 'sistemas' && (
          <SistemasPage
            dialogOpen={sistemaDialogOpen}
            onDialogOpenChange={setSistemaDialogOpen}
          />
        )}
        {currentPage === 'boveda' && (
          <BovedaPage
            dialogOpen={credencialDialogOpen}
            onDialogOpenChange={setCredencialDialogOpen}
          />
        )}
        {currentPage === 'tareas' && (
          <TareasPage
            dialogOpen={tareaDialogOpen}
            onDialogOpenChange={setTareaDialogOpen}
          />
        )}
      </main>

      <CommandPalette
        onNavigate={setCurrentPage}
        onAddSystem={handleAddSystem}
        onAddCredential={handleAddCredential}
        onAddTask={handleAddTask}
      />

      <Toaster
        position="bottom-right"
        toastOptions={{
          className: 'rounded-2xl',
          duration: 3000,
        }}
      />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ThemeProvider>
  );
}

export default App;
