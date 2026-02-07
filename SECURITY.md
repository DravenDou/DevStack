# Guía de Seguridad - DevStack

> Consideraciones de seguridad, limitaciones actuales y roadmap de implementación

---

## Estado Actual: MVP sin Autenticación

**ADVERTENCIA CRÍTICA**: La versión actual de DevStack es un **Minimum Viable Product (MVP)** diseñado para demostración y desarrollo local. No implementa autenticación ni autorización, lo que significa:

- Cualquier usuario con acceso a la URL puede ver/modificar datos
- Las contraseñas en la bóveda están almacenadas en texto plano en PostgreSQL
- No hay Row Level Security (RLS) habilitado en Supabase
- No hay gestión de sesiones ni tokens

**Esta aplicación NO debe ser deployada en producción sin implementar las medidas de seguridad descritas en este documento.**

---

## Lógica de Enmascaramiento de Contraseñas

### Implementación Actual (Solo UI)

El enmascaramiento de contraseñas en DevStack es **puramente visual**, implementado en el frontend:

```typescript
// src/pages/boveda.tsx
const [revealedPasswords, setRevealedPasswords] = useState<Set<string>>(
  new Set()
);

const togglePasswordVisibility = (id: string) => {
  setRevealedPasswords((prev) => {
    const next = new Set(prev);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    return next;
  });
};

// Renderizado condicional
{revealedPasswords.has(credencial.id) ? (
  <span className="font-mono">{credencial.password}</span>
) : (
  <span>••••••••••••</span>
)}
```

### Flujo de Datos

```
┌──────────────┐
│  PostgreSQL  │ Contraseña en texto plano: "myPassword123"
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Supabase   │ SELECT * FROM boveda
│   Realtime   │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│BovedaProvider│ credenciales: [{ password: "myPassword123" }]
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ BovedaPage   │ revealedPasswords.has(id) ? password : "••••••"
│   (React)    │
└──────────────┘
```

**Problema:** Las contraseñas siempre están en memoria del cliente. Un atacante con DevTools puede acceder a ellas.

### ¿Por qué es Inseguro?

1. **Network Tab**: Las contraseñas viajan sin encriptar en las respuestas de Supabase
2. **React DevTools**: Inspeccionar el estado de `BovedaProvider` revela todas las contraseñas
3. **Console Access**: `window.__REACT_DEVTOOLS_GLOBAL_HOOK__` puede exponer estado
4. **XSS Vulnerability**: Cualquier script inyectado puede leer el estado de React

---

## Roadmap de Seguridad para Producción

### Fase 1: Autenticación con Supabase Auth

#### Implementación

```typescript
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
);
```

#### Flujo de Registro/Login

```typescript
// Registro
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'securePassword123',
});

// Login
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'securePassword123',
});

// Logout
await supabase.auth.signOut();
```

#### Auth Context

```typescript
// src/contexts/auth-context.tsx
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Obtener sesión actual
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Escuchar cambios de autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
```

#### Protected Routes

```typescript
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
```

---

### Fase 2: Row Level Security (RLS)

#### Habilitar RLS en Todas las Tablas

```sql
-- Habilitar RLS
ALTER TABLE sistemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE boveda ENABLE ROW LEVEL SECURITY;
ALTER TABLE tareas ENABLE ROW LEVEL SECURITY;
```

#### Agregar Columna user_id

```sql
-- Agregar FK a auth.users
ALTER TABLE sistemas ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE boveda ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE tareas ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Índices para performance
CREATE INDEX idx_sistemas_user_id ON sistemas(user_id);
CREATE INDEX idx_boveda_user_id ON boveda(user_id);
CREATE INDEX idx_tareas_user_id ON tareas(user_id);
```

#### Políticas RLS

```sql
-- Sistemas: Los usuarios solo ven sus propios sistemas
CREATE POLICY "Users can view own sistemas"
  ON sistemas FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sistemas"
  ON sistemas FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sistemas"
  ON sistemas FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own sistemas"
  ON sistemas FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Replicar para boveda y tareas
-- ...
```

#### Función Automática para user_id

```sql
-- Trigger para auto-asignar user_id en INSERT
CREATE OR REPLACE FUNCTION set_user_id()
RETURNS TRIGGER AS $$
BEGIN
  NEW.user_id = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER set_sistemas_user_id
  BEFORE INSERT ON sistemas
  FOR EACH ROW
  EXECUTE FUNCTION set_user_id();
```

---

### Fase 3: Encriptación AES-256 para Contraseñas

#### Arquitectura de Encriptación

```
┌──────────────┐
│   Frontend   │
│   (React)    │
└──────┬───────┘
       │ Contraseña en texto plano
       │ "myPassword123"
       │
       ▼
┌──────────────┐
│  Encrypt     │ AES-256-GCM con clave derivada de usuario
│  (Web Crypto)│ Cifrada: "8f7a3d..."
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Supabase   │ INSERT INTO boveda (password_encrypted)
│ (PostgreSQL) │ Almacenada: "8f7a3d..."
└──────────────┘
```

#### Implementación con Web Crypto API

```typescript
// src/lib/crypto.ts
async function deriveKey(userPassword: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(userPassword),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptPassword(
  plaintext: string,
  masterKey: string
): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(masterKey, salt);

  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(plaintext)
  );

  // Formato: salt (16) + iv (12) + ciphertext
  const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(new Uint8Array(encrypted), salt.length + iv.length);

  return btoa(String.fromCharCode(...combined));
}

export async function decryptPassword(
  ciphertext: string,
  masterKey: string
): Promise<string> {
  const combined = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
  const salt = combined.slice(0, 16);
  const iv = combined.slice(16, 28);
  const encrypted = combined.slice(28);

  const key = await deriveKey(masterKey, salt);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    encrypted
  );

  return new TextDecoder().decode(decrypted);
}
```

#### Uso en la Aplicación

```typescript
// Al crear credencial
const onSubmit = async (data: CredencialFormData) => {
  const masterKey = await getMasterKeyFromUser(); // Modal de confirmación

  const encryptedPassword = await encryptPassword(
    data.password,
    masterKey
  );

  await createCredencial({
    ...data,
    password: encryptedPassword,
  });
};

// Al visualizar contraseña
const handleRevealPassword = async (credencial: Credencial) => {
  const masterKey = await getMasterKeyFromUser();

  const decrypted = await decryptPassword(
    credencial.password,
    masterKey
  );

  setRevealedPasswords(prev => new Map(prev).set(credencial.id, decrypted));
};
```

#### Gestión de Master Key

**Opción 1: Password-based (más segura)**

```typescript
// El usuario ingresa su contraseña de cuenta cada vez que quiere ver/editar
const masterKey = userAccountPassword;
```

**Ventajas:**
- Máxima seguridad: sin la contraseña, no hay acceso
- Zero-knowledge: servidor nunca ve la clave de encriptación

**Desventajas:**
- UX más pesado (pedir contraseña frecuentemente)
- Si olvida contraseña, pierde todas las credenciales

**Opción 2: Session-based**

```typescript
// Derivar clave de la sesión de Supabase
const session = await supabase.auth.getSession();
const masterKey = session.access_token.slice(0, 32);
```

**Ventajas:**
- UX más fluido (solo login una vez)
- Recuperación posible vía reset password

**Desventajas:**
- Menos seguro (servidor tiene acceso a tokens)
- Si token se compromete, todas las contraseñas están expuestas

---

### Fase 4: Auditoría y Logging

#### Tabla de Audit Logs

```sql
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
```

#### Trigger de Auditoría

```sql
CREATE OR REPLACE FUNCTION log_audit()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (
    user_id,
    table_name,
    record_id,
    action,
    old_data,
    new_data
  ) VALUES (
    auth.uid(),
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Aplicar a boveda (especialmente crítico)
CREATE TRIGGER audit_boveda
  AFTER INSERT OR UPDATE OR DELETE ON boveda
  FOR EACH ROW
  EXECUTE FUNCTION log_audit();
```

---

## Gestión de Variables de Entorno

### Desarrollo (.env.local)

```env
# Nunca commitear este archivo
VITE_SUPABASE_URL=https://xyzcompany.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Producción (Vercel/Netlify)

Variables de entorno configuradas en el dashboard:

```
VITE_SUPABASE_URL → Production URL
VITE_SUPABASE_ANON_KEY → Production Anon Key
```

### Validación de Variables

```typescript
// src/lib/env.ts
function getEnvVar(key: string): string {
  const value = import.meta.env[key];
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

export const env = {
  supabaseUrl: getEnvVar('VITE_SUPABASE_URL'),
  supabaseAnonKey: getEnvVar('VITE_SUPABASE_ANON_KEY'),
} as const;
```

---

## Protección de Rutas

### Implementación con React Router

```typescript
// src/App.tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/auth-context';

function PrivateRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return user ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route path="/" element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        } />

        <Route path="/sistemas" element={
          <PrivateRoute>
            <SistemasPage />
          </PrivateRoute>
        } />

        {/* ... */}
      </Routes>
    </BrowserRouter>
  );
}
```

---

## Checklist de Seguridad para Producción

### Autenticación
- [ ] Implementar Supabase Auth (email/password)
- [ ] Configurar confirmación de email
- [ ] Implementar reset password flow
- [ ] Agregar MFA (Multi-Factor Authentication)
- [ ] Session timeout después de inactividad

### Autorización
- [ ] Habilitar RLS en todas las tablas
- [ ] Agregar columna `user_id` a todas las entidades
- [ ] Crear políticas RLS restrictivas
- [ ] Testear políticas con usuarios diferentes
- [ ] Auditar acceso a datos sensibles

### Encriptación
- [ ] Implementar AES-256-GCM para contraseñas en boveda
- [ ] Derivar claves con PBKDF2 (100k+ iteraciones)
- [ ] Rotar sales (salts) para cada contraseña
- [ ] Implementar gestión de master key
- [ ] Considerar hardware security module (HSM) para keys

### Networking
- [ ] Forzar HTTPS en producción
- [ ] Configurar CORS correctamente
- [ ] Implementar rate limiting en API
- [ ] Agregar CSP headers
- [ ] Habilitar HSTS

### Frontend
- [ ] Sanitizar inputs (prevenir XSS)
- [ ] Validar en cliente y servidor
- [ ] No exponer datos sensibles en console.log
- [ ] Remover React DevTools en build de producción
- [ ] Implementar Content Security Policy

### Auditoría
- [ ] Logging de acciones críticas (CRUD en boveda)
- [ ] Monitoreo de intentos de login fallidos
- [ ] Alertas para actividad sospechosa
- [ ] Backups automáticos de base de datos
- [ ] Plan de recuperación ante desastres

---

## Recursos Adicionales

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)
- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [NIST Password Guidelines](https://pages.nist.gov/800-63-3/)

---

**DevStack Security** - La seguridad no es un feature, es un requisito fundamental.
