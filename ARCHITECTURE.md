# Technical Architecture - DevStack

> Comprehensive documentation of architecture, design patterns, and technical decisions

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Global State with Context API](#global-state-with-context-api)
3. [Real-Time Pattern](#real-time-pattern)
4. [Data Schema](#data-schema)
5. [Data Flow](#data-flow)
6. [Components and Composition](#components-and-composition)
7. [Performance Optimizations](#performance-optimizations)

---

## Overview

DevStack implements a modern architecture based on React 18 with composition patterns, centralized state via Context API, and real-time synchronization with Supabase PostgreSQL.

### Stack Decision Rationale

| Technology | Justification |
|------------|---------------|
| **React 18** | Concurrent features, Suspense, better performance |
| **TypeScript** | Type safety, IntelliSense, fewer runtime bugs |
| **Context API** | Global state without Redux overhead, native to React |
| **Supabase** | PostgreSQL + Realtime + Auth ready, rapid development |
| **Tailwind CSS** | Utility-first, consistent design system, performance |
| **Vite** | Instant HMR, optimized build, better DX |

---

## Global State with Context API

### Provider Architecture

DevStack uses a **multiple Context Providers pattern** with a centralized `AppProvider` that composes all domain-specific contexts:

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

### Advantages of This Pattern

1. **Separation of Concerns**: Each domain (Systems, Vault, Tasks) has its own context
2. **Reusable Code**: Providers are independent and can be tested in isolation
3. **Performance**: Localized re-renders only to components subscribed to specific contexts
4. **Type Safety**: Each context has its own TypeScript types

### Store Anatomy

Let's take `sistemas-store.tsx` as an example:

```typescript
// 1. State type definition
interface SistemasState {
  sistemas: Sistema[];
  loading: boolean;
  error: string | null;
  initialized: boolean;
}

// 2. Available actions definition
interface SistemasActions {
  fetchSistemas: () => Promise<void>;
  createSistema: (sistema: {...}) => Promise<Sistema>;
  updateSistema: (id: string, updates: Partial<Sistema>) => Promise<Sistema>;
  deleteSistema: (id: string) => Promise<void>;
  getSistemaById: (id: string) => Promise<Sistema | null>;
}

// 3. State + actions union
type SistemasContextType = SistemasState & SistemasActions;

// 4. Context creation
const SistemasContext = createContext<SistemasContextType | null>(null);
```

### Internal State with useState

Each provider maintains its internal state with `useState`:

```typescript
const [state, setState] = useState<SistemasState>({
  sistemas: [],
  loading: true,
  error: null,
  initialized: false,
});
```

#### Why useState and not useReducer?

- **Simplicity**: Actions are straightforward (CRUD), no complex business logic
- **Readability**: Clearer and more concise state updates
- **Performance**: useReducer offers no performance advantages here
- **Maintainability**: Less boilerplate, faster to iterate

### CRUD Actions

Actions follow a consistent pattern:

```typescript
const createSistema = useCallback(async (sistema: {...}) => {
  // 1. Supabase call
  const { data, error } = await supabase
    .from('sistemas')
    .insert({...})
    .select()
    .single();

  // 2. Error handling
  if (error) throw new Error(error.message);

  // 3. Optimistic local state update
  setState((s) => ({
    ...s,
    sistemas: [data, ...s.sistemas],
  }));

  // 4. Result return
  return data;
}, []);
```

**Key Points:**
- `useCallback`: Prevents recreating functions on each render
- **Optimistic Updates**: UI updates before confirming with Realtime
- **Error Propagation**: Errors propagate to the calling component
- **Immutable Updates**: Never mutate state directly

### Custom Hooks Pattern

Each store exports a custom hook to consume it:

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

  // Auto-fetch on mount if not initialized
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

**Advantages:**
- **Encapsulation**: Auto-fetch logic hidden from consumer
- **Clean API**: Components only see what they need
- **Easy Refactoring**: If we switch from Context API to Zustand, the hook doesn't change

---

## Real-Time Pattern

### Supabase Realtime Subscriptions

DevStack implements **bidirectional synchronization** between PostgreSQL and React via Supabase Realtime.

### Channel Setup

Each provider configures a Realtime channel in its `useEffect`:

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
          // Avoid duplicates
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

  // Cleanup: remove channel on unmount
  return () => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }
  };
}, []);
```

### Supported Events

| Event | Description | Payload |
|--------|-------------|---------|
| `INSERT` | New record created | `payload.new` contains the complete record |
| `UPDATE` | Record updated | `payload.new` (new), `payload.old` (previous) |
| `DELETE` | Record deleted | `payload.old` contains the deleted record |

### Duplicate Prevention

When listening to `INSERT`, we verify if it already exists:

```typescript
const exists = s.sistemas.some((sys) => sys.id === newSistema.id);
if (exists) return s; // Don't add duplicate
```

This prevents the optimistic update + Realtime event from creating duplicates.

### Multi-Tab Synchronization

Since each tab/browser window has its own Realtime channel:

1. Tab A creates a system → Optimistic update + INSERT to DB
2. Tab B receives INSERT event → Updates its state
3. Tab A receives INSERT event → Ignores it (already exists)

**Result:** All tabs synchronized without refresh.

### Refs for Channels

We use `useRef` to maintain the channel reference:

```typescript
const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
```

This allows proper cleanup in the useEffect return:

```typescript
return () => {
  if (channelRef.current) {
    supabase.removeChannel(channelRef.current);
  }
};
```

**Without this**, channels would accumulate on each re-render, causing memory leaks.

---

## Data Schema

### Entity-Relationship Model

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
│ password        │             │ prioridad       │  │ (optional)
│ notas           │             │ tipo            │  │
│ created_at      │             │ estado          │  │
│ updated_at      │             │ fecha_venc      │  │
└─────────────────┘             │ created_at      │  │
                                │ updated_at      │  │
                                └─────────────────┘  │
                                                     │
                                        (Reference to sistemas)
```

### Relations

#### 1. sistemas → boveda (One-to-Many)

- **Type:** Required
- **Behavior:** `ON DELETE CASCADE`
- **Reason:** A credential without a system doesn't make sense. If you delete the system, you delete its credentials.

```sql
sistema_id uuid NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE
```

#### 2. sistemas → tareas (One-to-Many)

- **Type:** Optional
- **Behavior:** `ON DELETE SET NULL`
- **Reason:** A task can exist without a system. If you delete the system, the task is unlinked.

```sql
sistema_id uuid REFERENCES sistemas(id) ON DELETE SET NULL
```

### Enums with CHECK Constraints

PostgreSQL doesn't have native enums in Supabase, we use CHECK constraints:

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

**Advantages:**
- Database-level validation
- Impossible to insert invalid values
- TypeScript + Zod reinforce on the frontend

### Performance Indexes

```sql
CREATE INDEX idx_sistemas_estado ON sistemas(estado);
CREATE INDEX idx_boveda_sistema_id ON boveda(sistema_id);
CREATE INDEX idx_tareas_sistema_id ON tareas(sistema_id);
CREATE INDEX idx_tareas_estado ON tareas(estado);
CREATE INDEX idx_tareas_prioridad ON tareas(prioridad);
CREATE INDEX idx_tareas_tipo ON tareas(tipo);
```

**Reasons:**
- `idx_sistemas_estado`: Dashboard filters by "Activo"
- `idx_boveda_sistema_id`: Frequent JOIN with sistemas
- `idx_tareas_estado`: Filtering by "Pendiente", "En Progreso"
- `idx_tareas_prioridad`: Dashboard searches for "Critica"
- `idx_tareas_tipo`: Filtering by "Bug", "Deploy"

### Triggers for updated_at

We update `updated_at` automatically:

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

**Applied to:** sistemas, boveda, tareas

---

## Data Flow

### Case: Create a System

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
│   PostgreSQL     │ INSERT → Trigger updates updated_at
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
        │  (Both tabs)  │
        └───────────────┘
```

### Case: Filter Tasks by Priority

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
│  .map(tarea =>   │ Render TareaCard
│    <TareaCard/>  │
└──────────────────┘
```

**Key Point:** Filtering is **derived state**, not stored. We use `useMemo` to avoid unnecessary recalculations.

---

## Components and Composition

### Compound Components Pattern

Dialogs use Radix UI composition:

```typescript
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
    </DialogHeader>
    <form onSubmit={handleSubmit}>
      {/* content */}
    </form>
  </DialogContent>
</Dialog>
```

**Advantages:**
- Automatic accessibility (aria-labels, focus trap)
- Internal state management (open/close)
- Composable and extensible

### Render Props Pattern

Not extensively used, but present in React Hook Form:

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

Used in layout components:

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

## Performance Optimizations

### 1. Code Splitting (Lazy Loading)

Although not currently implemented, the structure allows:

```typescript
const Dashboard = lazy(() => import('./pages/dashboard'));
const Sistemas = lazy(() => import('./pages/sistemas'));
```

### 2. Selective Memoization

```typescript
const filteredTareas = useMemo(
  () => tareas.filter(t => t.prioridad === prioridad),
  [tareas, prioridad]
);
```

### 3. useCallback in Actions

All store actions use `useCallback` to prevent recreation:

```typescript
const createSistema = useCallback(async (sistema) => {
  // ...
}, []); // Empty dependencies array = function never changes
```

### 4. Refs for Subscriptions

We avoid memory leaks with refs:

```typescript
const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

useEffect(() => {
  channelRef.current = supabase.channel('...');
  return () => supabase.removeChannel(channelRef.current);
}, []);
```

### 5. Database Indexes

Indexes on `sistema_id`, `estado`, `prioridad` speed up queries:

```sql
CREATE INDEX idx_tareas_prioridad ON tareas(prioridad);
```

### 6. Single Source of Truth

We don't duplicate data. Systems live in `SistemasProvider`, tasks in `TareasProvider`. When we need the system name in a task:

```typescript
// In the Supabase query
.select('*, sistema:sistemas(nombre)')
```

This performs a JOIN and expands the relation.

---

## Architecture Decisions

### Why Context API and not Redux?

- **Simplicity**: Less boilerplate (no actions, reducers, action creators)
- **Native**: Part of React, doesn't add dependencies
- **Sufficient**: Our state is simple, without complex logic
- **Performance**: With multiple contexts, localized re-renders

### Why Supabase and not Firebase?

- **PostgreSQL**: Relational database (better for our model)
- **Realtime Built-in**: No additional configuration
- **TypeScript Support**: Automatic type generation
- **Open Source**: Self-hostable, no vendor lock-in

### Why Tailwind and not CSS-in-JS?

- **Performance**: No runtime, static CSS
- **Design System**: Utility classes encourage consistency
- **DX**: IntelliSense, autocomplete in VS Code
- **Bundle Size**: Automatic purge of unused classes

---

**DevStack Architecture** - Designed to scale, built to last.
