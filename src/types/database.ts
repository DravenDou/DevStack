export type EstadoSistema = 'Activo' | 'Mantenimiento' | 'Caido';
export type Prioridad = 'Baja' | 'Media' | 'Alta' | 'Critica';
export type TipoTarea = 'Bug' | 'Tarea' | 'Deploy';
export type EstadoTarea = 'Pendiente' | 'En Progreso' | 'Completado';

export interface Sistema {
  id: string;
  nombre: string;
  url_proyecto: string | null;
  ip_servidor: string | null;
  estado: EstadoSistema;
  descripcion: string | null;
  created_at: string;
  updated_at: string;
}

export interface Credencial {
  id: string;
  sistema_id: string;
  nombre_credencial: string;
  usuario: string | null;
  password: string | null;
  notas: string | null;
  created_at: string;
  updated_at: string;
  sistema?: Sistema;
}

export interface Tarea {
  id: string;
  sistema_id: string | null;
  titulo: string;
  descripcion: string | null;
  prioridad: Prioridad;
  tipo: TipoTarea;
  estado: EstadoTarea;
  fecha_vencimiento: string | null;
  created_at: string;
  updated_at: string;
  sistema?: Sistema;
}

export interface Database {
  public: {
    Tables: {
      sistemas: {
        Row: Sistema;
        Insert: Omit<Sistema, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Sistema, 'id' | 'created_at' | 'updated_at'>>;
      };
      boveda: {
        Row: Credencial;
        Insert: Omit<Credencial, 'id' | 'created_at' | 'updated_at' | 'sistema'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Credencial, 'id' | 'created_at' | 'updated_at' | 'sistema'>>;
      };
      tareas: {
        Row: Tarea;
        Insert: Omit<Tarea, 'id' | 'created_at' | 'updated_at' | 'sistema'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Tarea, 'id' | 'created_at' | 'updated_at' | 'sistema'>>;
      };
    };
  };
}
