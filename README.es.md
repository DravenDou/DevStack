# DevStack

> Centro de Operaciones de Desarrollo - Gestiona tu infraestructura técnica con elegancia y eficiencia

DevStack es una aplicación web moderna diseñada para desarrolladores que necesitan centralizar la gestión de sus sistemas, credenciales y tareas técnicas en un único lugar. Construido con las tecnologías más avanzadas y un enfoque en UX/UI excepcional.

---

## 🎨 Filosofía de Diseño

DevStack implementa un **sistema de diseño Bento** (Bento UI) inspirado en las interfaces modulares y componibles de Apple. Nuestra filosofía se basa en:

### Principios Visuales

- **Radio de 24px**: Todos los elementos interactivos utilizan un border-radius consistente de 24px, creando una estética suave y moderna
- **Espaciado 8px Grid**: Sistema de espaciado basado en múltiplos de 8px para mantener armonía visual
- **Jerarquía Visual Clara**: Tipografía de 150% line-height para cuerpo, 120% para títulos
- **Uso Intencional del Espacio en Blanco**: Cada elemento respira, reduciendo la carga cognitiva
- **Micro-interacciones**: Animaciones sutiles con Framer Motion que mejoran la experiencia

### Sistema de Color

- **Paleta Neutral**: Diseño que prioriza la claridad y legibilidad
- **6 Rampas de Color**: Primary, Secondary, Accent, Success, Warning, Error
- **Contraste Optimizado**: Ratios de contraste que cumplen WCAG 2.1 AA
- **Modo Oscuro Nativo**: Soporte completo para tema oscuro

### Responsive Design

- **Mobile First**: Diseñado desde dispositivos móviles hacia desktop
- **Breakpoints Estratégicos**: sm (640px), md (768px), lg (1024px), xl (1280px)
- **Componentes Adaptables**: Cada elemento se ajusta fluidamente a cualquier viewport

---

## 🚀 Tech Stack

### Frontend Core

```javascript
React 18.3.1                    // Biblioteca UI con Hooks modernos
TypeScript 5.5.3                // Type safety y developer experience
Vite 5.4.8                      // Build tool ultra-rápido
```

### UI Framework & Styling

```javascript
Tailwind CSS 3.4.13             // Utility-first CSS framework
Radix UI                        // Componentes accesibles y sin estilos
shadcn/ui                       // Sistema de componentes reutilizables
Framer Motion 12.33.0           // Animaciones y transiciones fluidas
Lucide React 0.446.0            // Sistema de iconos consistente
```

### State Management

```javascript
Context API (React)             // Estado global sin librerías externas
Zustand 5.0.11                  // State manager ligero (fallback)
Custom Hooks Pattern            // Encapsulación de lógica de negocio
```

### Backend & Database

```javascript
Supabase 2.58.0                 // Backend-as-a-Service
PostgreSQL                      // Base de datos relacional
Realtime Subscriptions          // Actualizaciones en tiempo real
```

### Forms & Validation

```javascript
React Hook Form 7.53.0          // Gestión de formularios performante
Zod 3.23.8                      // Schema validation con TypeScript
```

### Utilities

```javascript
date-fns 3.6.0                  // Manipulación de fechas
clsx & tailwind-merge           // Gestión de clases CSS
sonner 1.5.0                    // Sistema de notificaciones toast
```

---

## ✨ Funcionalidades Clave

### 📊 Dashboard Inteligente

- **Vista de 360 Grados**: Métricas en tiempo real de sistemas, credenciales y tareas
- **Cards Bento Modulares**: Información organizada en bloques visuales intuitivos
- **Estadísticas Contextuales**: KPIs automáticos (sistemas activos, bugs pendientes, deploys)
- **Actividad Reciente**: Timeline de cambios en tu infraestructura
- **Accesos Rápidos**: Botones de acción para flujos de trabajo comunes

### 🔐 Bóveda de Seguridad (Vault)

- **Gestión de Credenciales**: Almacenamiento centralizado de usuarios y contraseñas
- **Enmascaramiento Visual**: Contraseñas ocultas por defecto con toggle de visibilidad
- **Vinculación con Sistemas**: Cada credencial está asociada a un sistema específico
- **Búsqueda Instantánea**: Filtrado en tiempo real de credenciales
- **CRUD Completo**: Crear, leer, actualizar y eliminar con validación

### 🖥️ Gestión de Sistemas

- **Registry de Proyectos**: Catálogo completo de tu infraestructura
- **Estados en Tiempo Real**: Activo, Mantenimiento, Caído con indicadores visuales
- **Información Contextual**: URL de proyecto, IP de servidor, descripción
- **Relaciones CASCADE**: Eliminar un sistema elimina sus credenciales automáticamente
- **Vista de Grid/Tarjetas**: Presentación optimizada para escaneo visual rápido

### ✅ Sistema de Tareas

- **Priorización Inteligente**: Baja, Media, Alta, Crítica con badges coloridos
- **Tipos de Trabajo**: Bug, Tarea, Deploy con iconografía específica
- **Estados de Workflow**: Pendiente, En Progreso, Completado
- **Fechas de Vencimiento**: Seguimiento temporal con formato relativo
- **Vinculación Opcional**: Tareas pueden asociarse a sistemas específicos
- **Filtrado y Ordenamiento**: Múltiples criterios de organización

### ⚡ Real-Time Updates

- **Postgres Changes Subscription**: Escucha activa de eventos INSERT, UPDATE, DELETE
- **UI Reactiva**: Actualizaciones automáticas sin refresh manual
- **Sincronización Multi-Tab**: Cambios reflejados en todas las pestañas abiertas
- **Optimistic Updates**: UI se actualiza instantáneamente, rollback en caso de error

### ⌨️ Command Palette

- **Navegación por Teclado**: `Cmd+K` / `Ctrl+K` para acceso rápido
- **Búsqueda Global**: Encuentra cualquier elemento en la aplicación
- **Acciones Contextuales**: Ejecuta comandos sin usar el mouse

---

## 📦 Instalación y Configuración

### Prerequisitos

```bash
Node.js >= 18.x
npm >= 9.x
```

### Paso 1: Clonar el Repositorio

```bash
git clone https://github.com/tu-usuario/devstack.git
cd devstack
```

### Paso 2: Instalar Dependencias

```bash
npm install
```

### Paso 3: Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
VITE_SUPABASE_URL=tu_supabase_url
VITE_SUPABASE_ANON_KEY=tu_supabase_anon_key
```

Obtén estas credenciales desde tu [Dashboard de Supabase](https://supabase.com/dashboard).

### Paso 4: Configurar Base de Datos

Las migraciones de Supabase están en `supabase/migrations/`. Si usas Supabase CLI:

```bash
supabase db push
```

O ejecuta manualmente el SQL desde el archivo `20260207065428_create_devstack_schema.sql` en tu base de datos.

### Paso 5: Ejecutar en Desarrollo

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

### Paso 6: Build para Producción

```bash
npm run build
npm run preview
```

---

## 📁 Estructura del Proyecto

```
devstack/
├── src/
│   ├── components/          # Componentes React reutilizables
│   │   ├── dialogs/        # Modales (Sistema, Credencial, Tarea)
│   │   ├── layout/         # Header, Sidebar
│   │   └── ui/             # shadcn/ui components
│   ├── hooks/              # Custom hooks (useSistemas, useBoveda, useTareas)
│   ├── lib/                # Utilidades y helpers
│   │   ├── supabase.ts    # Cliente de Supabase
│   │   ├── helpers.ts     # Funciones auxiliares
│   │   └── utils.ts       # Utilidades de Tailwind
│   ├── pages/              # Páginas principales
│   │   ├── dashboard.tsx  # Panel principal
│   │   ├── sistemas.tsx   # Gestión de sistemas
│   │   ├── boveda.tsx     # Bóveda de credenciales
│   │   └── tareas.tsx     # Lista de tareas
│   ├── stores/             # Context API providers
│   │   ├── app-provider.tsx
│   │   ├── sistemas-store.tsx
│   │   ├── boveda-store.tsx
│   │   └── tareas-store.tsx
│   ├── types/              # TypeScript definitions
│   └── App.tsx             # Componente raíz
├── supabase/
│   └── migrations/         # Migraciones de base de datos
├── public/                 # Assets estáticos
└── package.json
```

---

## 🎯 Casos de Uso

### Para Desarrolladores Freelance

- Mantén registro de todos tus proyectos activos
- Acceso rápido a credenciales de clientes
- Seguimiento de bugs y deploys pendientes

### Para Equipos Pequeños

- Base de conocimiento centralizada de infraestructura
- Onboarding simplificado para nuevos miembros
- Visibilidad compartida del estado de sistemas

### Para DevOps Engineers

- Inventario completo de servidores y servicios
- Gestión de credenciales de acceso
- Tracking de tareas de mantenimiento

---

## 🔒 Seguridad

⚠️ **Nota Importante**: Esta versión es un MVP sin autenticación. Para uso en producción:

1. Implementa autenticación con Supabase Auth
2. Habilita Row Level Security (RLS) en todas las tablas
3. Implementa encriptación AES-256 para contraseñas en `boveda`
4. Usa variables de entorno seguras (nunca commitees `.env`)

Ver [SECURITY.md](./SECURITY.md) para detalles completos.

---

## 📚 Documentación Adicional

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Arquitectura técnica detallada
- [SECURITY.md](./SECURITY.md) - Guía de seguridad y mejores prácticas

---

## 🛠️ Scripts Disponibles

```bash
npm run dev          # Servidor de desarrollo
npm run build        # Build de producción
npm run preview      # Preview del build
npm run lint         # Ejecutar ESLint
npm run typecheck    # Verificación de tipos TypeScript
```

---

## 🤝 Contribución

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea tu feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la branch (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

---

## 📄 Licencia

Este proyecto es de código abierto y está disponible bajo la licencia MIT.

---

## 👨‍💻 Autor

Desarrollado con precisión técnica y atención al detalle para la comunidad de desarrolladores.

---

**DevStack** - Donde la gestión de infraestructura se encuentra con el diseño excepcional.
