# Arquitectura Técnica - DevStack

> Documentación exhaustiva de la arquitectura, patrones de diseño y decisiones técnicas

---

## 📋 Tabla de Contenidos

1. [Visión General](#visión-general)
2. [Estado Global con Context API](#estado-global-con-context-api)
3. [Real-Time Pattern](#real-time-pattern)
4. [Esquema de Datos](#esquema-de-datos)
5. [Flujo de Datos](#flujo-de-datos)
6. [Componentes y Composición](#componentes-y-composición)
7. [Optimizaciones de Performance](#optimizaciones-de-performance)

---

## Visión General

DevStack implementa una arquitectura moderna basada en React 18 con patrones de composición, estado centralizado mediante Context API, y sincronización en tiempo real con Supabase PostgreSQL.

### Stack Decision Rationale

| Tecnología | Justificación |
|------------|---------------|
| **React 18** | Concurrent features, Suspense, mejor performance |
| **TypeScript** | Type safety, IntelliSense, menos bugs en runtime |
| **Context API** | Estado global sin overhead de Redux, nativo de React |
| **Supabase** | PostgreSQL + Realtime + Auth ready, desarrollo rápido |
| **Tailwind CSS** | Utility-first, design system consistente, performance |
| **Vite** | HMR instantáneo, build optimizado, mejor DX |

---

## Estado Global con Context API

### Arquitectura de Providers

DevStack utiliza un **patrón de múltiples Context Providers** con un `AppProvider` centralizado que compone todos los contextos específicos de dominio:

```typescript
// src/stores/app-provider.tsx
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
```

### Ventajas de este Patrón

1. **Separation of Concerns**: Cada dominio (Sistemas, Bóveda, Tareas) tiene su propio contexto
2. **Código Reutilizable**: Los providers son independientes y pueden testearse aisladamente
3. **Performance**: Re-renders localizados solo a componentes suscritos a contextos específicos
4. **Type Safety**: Cada contexto tiene sus propios tipos TypeScript

### Anatomía de un Store

Tomemos `sistemas-store.tsx` como ejemplo:

```typescript
// 1. Definición de tipos del estado
interface SistemasState {
  sistemas: Sistema[];
  loading: boolean;
  error: string | null;
  initialized: boolean;
}

// 2. Definición de acciones disponibles
interface SistemasActions {
  fetchSistemas: () => Promise<void>;
  createSistema: (sistema: {...}) => Promise<Sistema>;
  updateSistema: (id: string, updates: Partial<Sistema>) => Promise<Sistema>;
  deleteSistema: (id: string) => Promise<void>;
  getSistemaById: (id: string) => Promise<Sistema | null>;
}

// 3. Unión de estado + acciones
type SistemasContextType = SistemasState & SistemasActions;

// 4. Creación del contexto
const SistemasContext = createContext<SistemasContextType | null>(null);
```

### Estado Interno con useState

Cada provider mantiene su estado interno con `useState`:

```typescript
const [state, setState] = useState<SistemasState>({
  sistemas: [],
  loading: true,
  error: null,
  initialized: false,
});
```

#### ¿Por qué useState y no useReducer?

- **Simplicidad**: Las acciones son directas (CRUD), no hay lógica de negocio compleja
- **Legibilidad**: Actualizaciones de estado más claras y concisas
- **Performance**: useReducer no ofrece ventajas de performance aquí
- **Mantenibilidad**: Menos boilerplate, más rápido de iterar

### Acciones CRUD

Las acciones siguen un patrón consistente:

```typescript
const createSistema = useCallback(async (sistema: {...}) => {
  // 1. Llamada a Supabase
  const { data, error } = await supabase
    .from('sistemas')
    .insert({...})
    .select()
    .single();

  // 2. Manejo de errores
  if (error) throw new Error(error.message);

  // 3. Actualización optimista del estado local
  setState((s) => ({
    ...s,
    sistemas: [data, ...s.sistemas],
  }));

  // 4. Retorno del resultado
  return data;
}, []);
```

**Key Points:**
- `useCallback`: Evita recrear funciones en cada render
- **Optimistic Updates**: UI se actualiza antes de confirmar con Realtime
- **Error Propagation**: Los errores se propagan al componente llamador
- **Immutable Updates**: Nunca mutamos el estado directamente

### Custom Hooks Pattern

Cada store exporta un custom hook para consumirlo:

```typescript
// src/hooks/useSistemas.ts
export function useSistemas() {
  const {
    sistemas,
    loading,
    error,
    initialized,
    fetchSistemas,
    createSistema,
    updateSistema,
    deleteSistema,
    getSistemaById,
  } = useSistemasStore();

  // Auto-fetch on mount si no está inicializado
  useEffect(() => {
    if (!initialized) {
      fetchSistemas();
    }
  }, [initialized, fetchSistemas]);

  return {
    sistemas,
    loading,
    error,
    refetch: fetchSistemas,
    createSistema,
    updateSistema,
    deleteSistema,
    getSistemaById,
  };
}
```

**Ventajas:**
- **Encapsulación**: Lógica de auto-fetch escondida del consumidor
- **API Limpia**: Los componentes solo ven lo que necesitan
- **Fácil Refactoring**: Si cambiamos de Context API a Zustand, el hook no cambia

---

## Real-Time Pattern

### Supabase Realtime Subscriptions

DevStack implementa **sincronización bidireccional** entre PostgreSQL y React mediante Supabase Realtime.

### Setup de Canal

Cada provider configura un canal de Realtime en su `useEffect`:

```typescript
useEffect(() => {
  channelRef.current = supabase
    .channel('sistemas-realtime')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'sistemas' },
      (payload) => {
        const newSistema = payload.new as Sistema;
        setState((s) => {
          // Evitar duplicados
          const exists = s.sistemas.some((sys) => sys.id === newSistema.id);
          if (exists) return s;
          return { ...s, sistemas: [newSistema, ...s.sistemas] };
        });
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'sistemas' },
      (payload) => {
        const updated = payload.new as Sistema;
        setState((s) => ({
          ...s,
          sistemas: s.sistemas.map((sys) =>
            sys.id === updated.id ? updated : sys
          ),
        }));
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'sistemas' },
      (payload) => {
        const deleted = payload.old as { id: string };
        setState((s) => ({
          ...s,
          sistemas: s.sistemas.filter((sys) => sys.id !== deleted.id),
        }));
      }
    )
    .subscribe();

  // Cleanup: remover canal al desmontar
  return () => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }
  };
}, []);
```

### Eventos Soportados

| Evento | Descripción | Payload |
|--------|-------------|---------|
| `INSERT` | Nuevo registro creado | `payload.new` contiene el registro completo |
| `UPDATE` | Registro actualizado | `payload.new` (nuevo), `payload.old` (anterior) |
| `DELETE` | Registro eliminado | `payload.old` contiene el registro eliminado |

### Prevención de Duplicados

Cuando escuchamos `INSERT`, verificamos si ya existe:

```typescript
const exists = s.sistemas.some((sys) => sys.id === newSistema.id);
if (exists) return s; // No agregar duplicado
```

Esto previene que la actualización optimista + el evento Realtime creen duplicados.

### Sincronización Multi-Tab

Como cada tab/ventana del navegador tiene su propio canal Realtime:

1. Tab A crea un sistema → Actualización optimista + INSERT a DB
2. Tab B recibe evento INSERT → Actualiza su estado
3. Tab A recibe evento INSERT → Lo ignora (ya existe)

**Resultado:** Todas las pestañas sincronizadas sin refresh.

### Refs para Canales

Usamos `useRef` para mantener la referencia al canal:

```typescript
const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
```

Esto permite cleanup correcto en el useEffect return:

```typescript
return () => {
  if (channelRef.current) {
    supabase.removeChannel(channelRef.current);
  }
};
```

**Sin esto**, los canales se acumularían en cada re-render, causando memory leaks.

---

## Esquema de Datos

### Modelo Entidad-Relación

```
┌─────────────────┐
│    sistemas     │
├─────────────────┤
│ id (PK)         │◄──┐
│ nombre          │   │
│ url_proyecto    │   │
│ ip_servidor     │   │
│ estado          │   │ ON DELETE CASCADE
│ descripcion     │   │
│ created_at      │   │
│ updated_at      │   │
└─────────────────┘   │
                      │
                      │
┌─────────────────┐   │         ┌─────────────────┐
│     boveda      │   │         │     tareas      │
├─────────────────┤   │         ├─────────────────┤
│ id (PK)         │   │         │ id (PK)         │
│ sistema_id (FK) │───┘         │ sistema_id (FK) │──┐
│ nombre_cred     │             │ titulo          │  │
│ usuario         │             │ descripcion     │  │ ON DELETE SET NULL
│ password        │             │ prioridad       │  │ (opcional)
│ notas           │             │ tipo            │  │
│ created_at      │             │ estado          │  │
│ updated_at      │             │ fecha_venc      │  │
└─────────────────┘             │ created_at      │  │
                                │ updated_at      │  │
                                └─────────────────┘  │
                                                     │
                                        (Referencia a sistemas)
```

### Relaciones

#### 1. sistemas → boveda (One-to-Many)

- **Tipo:** Obligatorio
- **Comportamiento:** `ON DELETE CASCADE`
- **Razón:** Una credencial sin sistema no tiene sentido. Si eliminas el sistema, eliminas sus credenciales.

```sql
sistema_id uuid NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE
```

#### 2. sistemas → tareas (One-to-Many)

- **Tipo:** Opcional
- **Comportamiento:** `ON DELETE SET NULL`
- **Razón:** Una tarea puede existir sin sistema. Si eliminas el sistema, la tarea se desvincula.

```sql
sistema_id uuid REFERENCES sistemas(id) ON DELETE SET NULL
```

### Enums con CHECK Constraints

PostgreSQL no tiene enums nativos en Supabase, usamos CHECK constraints:

```sql
estado text NOT NULL DEFAULT 'Activo'
  CHECK (estado IN ('Activo', 'Mantenimiento', 'Caido'))

prioridad text NOT NULL DEFAULT 'Media'
  CHECK (prioridad IN ('Baja', 'Media', 'Alta', 'Critica'))

tipo text NOT NULL DEFAULT 'Tarea'
  CHECK (tipo IN ('Bug', 'Tarea', 'Deploy'))

estado text NOT NULL DEFAULT 'Pendiente'
  CHECK (estado IN ('Pendiente', 'En Progreso', 'Completado'))
```

**Ventajas:**
- Validación a nivel de base de datos
- Imposible insertar valores inválidos
- TypeScript + Zod refuerzan en el frontend

### Índices para Performance

```sql
CREATE INDEX idx_sistemas_estado ON sistemas(estado);
CREATE INDEX idx_boveda_sistema_id ON boveda(sistema_id);
CREATE INDEX idx_tareas_sistema_id ON tareas(sistema_id);
CREATE INDEX idx_tareas_estado ON tareas(estado);
CREATE INDEX idx_tareas_prioridad ON tareas(prioridad);
CREATE INDEX idx_tareas_tipo ON tareas(tipo);
```

**Razones:**
- `idx_sistemas_estado`: Dashboard filtra por "Activo"
- `idx_boveda_sistema_id`: JOIN frecuente con sistemas
- `idx_tareas_estado`: Filtrado por "Pendiente", "En Progreso"
- `idx_tareas_prioridad`: Dashboard busca "Critica"
- `idx_tareas_tipo`: Filtrado por "Bug", "Deploy"

### Triggers para updated_at

Actualizamos `updated_at` automáticamente:

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_sistemas_updated_at
  BEFORE UPDATE ON sistemas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

**Aplicado a:** sistemas, boveda, tareas

---

## Flujo de Datos

### Caso: Crear un Sistema

```
┌──────────────┐
│  Component   │ onClick={onAddSystem}
│ (Dashboard)  │
└──────┬───────┘
       │
       ▼
┌──────────────────┐
│ SistemaDialog    │ onSubmit(formData)
│ (React Hook Form)│
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│  useSistemas()   │ createSistema(data)
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ SistemasProvider │ supabase.from('sistemas').insert()
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│   PostgreSQL     │ INSERT → Trigger actualiza updated_at
└──────┬───────────┘
       │
       ├──────────────────┐
       │                  │
       ▼                  ▼
┌─────────────┐    ┌─────────────┐
│ Optimistic  │    │  Realtime   │
│   Update    │    │   Event     │
│  (Tab A)    │    │  (Tab B)    │
└─────────────┘    └─────────────┘
       │                  │
       └────────┬─────────┘
                ▼
        ┌───────────────┐
        │  UI Re-render │
        │  (Ambos tabs) │
        └───────────────┘
```

### Caso: Filtrar Tareas por Prioridad

```
┌──────────────┐
│  TareasPage  │ useState([prioridad, setPrioridad])
└──────┬───────┘
       │
       ▼
┌──────────────────┐
│  useTareas()     │ { tareas, loading }
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│  useMemo(() =>   │ tareas.filter(t => t.prioridad === prioridad)
│    filteredTareas│
│  , [tareas, pri])│
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│  .map(tarea =>   │ Renderizar TareaCard
│    <TareaCard/>  │
└──────────────────┘
```

**Key Point:** El filtrado es **derivado state**, no almacenado. Usamos `useMemo` para evitar re-cálculos innecesarios.

---

## Componentes y Composición

### Compound Components Pattern

Los dialogs usan composición de Radix UI:

```typescript
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Título</DialogTitle>
    </DialogHeader>
    <form onSubmit={handleSubmit}>
      {/* contenido */}
    </form>
  </DialogContent>
</Dialog>
```

**Ventajas:**
- Accesibilidad automática (aria-labels, focus trap)
- Gestión de estado interno (open/close)
- Composable y extensible

### Render Props Pattern

No usado extensivamente, pero presente en React Hook Form:

```typescript
<FormField
  control={form.control}
  name="nombre"
  render={({ field }) => (
    <FormItem>
      <FormControl>
        <Input {...field} />
      </FormControl>
    </FormItem>
  )}
/>
```

### Children as Function

Usado en componentes de layout:

```typescript
export function Header({ title, subtitle, actions }: HeaderProps) {
  return (
    <div className="flex justify-between items-start mb-6">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {actions && <div>{actions()}</div>}
    </div>
  );
}
```

---

## Optimizaciones de Performance

### 1. Code Splitting (Lazy Loading)

Aunque no implementado actualmente, la estructura permite:

```typescript
const Dashboard = lazy(() => import('./pages/dashboard'));
const Sistemas = lazy(() => import('./pages/sistemas'));
```

### 2. Memoización Selectiva

```typescript
const filteredTareas = useMemo(
  () => tareas.filter(t => t.prioridad === prioridad),
  [tareas, prioridad]
);
```

### 3. useCallback en Actions

Todas las acciones de stores usan `useCallback` para evitar recreación:

```typescript
const createSistema = useCallback(async (sistema) => {
  // ...
}, []); // Dependencies array vacío = función nunca cambia
```

### 4. Refs para Subscriptions

Evitamos memory leaks con refs:

```typescript
const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

useEffect(() => {
  channelRef.current = supabase.channel('...');
  return () => supabase.removeChannel(channelRef.current);
}, []);
```

### 5. Índices de Base de Datos

Los índices en `sistema_id`, `estado`, `prioridad` aceleran queries:

```sql
CREATE INDEX idx_tareas_prioridad ON tareas(prioridad);
```

### 6. Single Source of Truth

No duplicamos datos. Los sistemas viven en `SistemasProvider`, las tareas en `TareasProvider`. Cuando necesitamos el nombre del sistema en una tarea:

```typescript
// En el query de Supabase
.select('*, sistema:sistemas(nombre)')
```

Esto hace un JOIN y expande la relación.

---

## Decisiones de Arquitectura

### ¿Por qué Context API y no Redux?

- **Simplicidad**: Menos boilerplate (no actions, reducers, action creators)
- **Nativo**: Parte de React, no agrega dependencias
- **Suficiente**: Nuestro estado es simple, sin lógica compleja
- **Performance**: Con múltiples contextos, re-renders localizados

### ¿Por qué Supabase y no Firebase?

- **PostgreSQL**: Base de datos relacional (mejor para nuestro modelo)
- **Realtime Built-in**: Sin configuración adicional
- **TypeScript Support**: Generación automática de tipos
- **Open Source**: Self-hosteable, no vendor lock-in

### ¿Por qué Tailwind y no CSS-in-JS?

- **Performance**: No runtime, CSS estático
- **Design System**: Utility classes fomentan consistencia
- **DX**: IntelliSense, autocompletado en VS Code
- **Bundle Size**: Purge automático de clases no usadas

---

**DevStack Architecture** - Diseñado para escalar, construido para durar.
