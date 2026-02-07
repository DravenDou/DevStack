/*
  # DevStack Database Schema
  
  ## Description
  Initial database setup for DevStack - Developer Operations Center.
  This migration creates all core tables for managing systems, credentials, and tasks.
  
  ## New Tables
  
  1. `sistemas` - Developer systems/projects registry
     - `id` (uuid) - Primary key
     - `nombre` (text) - Project name (required)
     - `url_proyecto` (text) - Project URL
     - `ip_servidor` (text) - Server IP address
     - `estado` (text) - Status: Activo, Mantenimiento, Caido
     - `descripcion` (text) - Optional description
     - `created_at` (timestamptz) - Creation timestamp
     - `updated_at` (timestamptz) - Last update timestamp
  
  2. `boveda` - Credentials vault linked to systems
     - `id` (uuid) - Primary key
     - `sistema_id` (uuid) - Foreign key to sistemas
     - `nombre_credencial` (text) - Credential name (required)
     - `usuario` (text) - Username
     - `password` (text) - Password (visually masked in frontend)
     - `notas` (text) - Additional notes
     - `created_at` (timestamptz) - Creation timestamp
     - `updated_at` (timestamptz) - Last update timestamp
  
  3. `tareas` - Technical tasks/todos
     - `id` (uuid) - Primary key
     - `sistema_id` (uuid) - Optional foreign key to sistemas
     - `titulo` (text) - Task title (required)
     - `descripcion` (text) - Task description
     - `prioridad` (text) - Priority: Baja, Media, Alta, Critica
     - `tipo` (text) - Type: Bug, Tarea, Deploy
     - `estado` (text) - Status: Pendiente, En Progreso, Completado
     - `fecha_vencimiento` (date) - Due date
     - `created_at` (timestamptz) - Creation timestamp
     - `updated_at` (timestamptz) - Last update timestamp
  
  ## Security
  - RLS disabled (open-source app without authentication)
  
  ## Notes
  - In production, implement AES-256 client-side encryption for vault passwords
  - All timestamps use timezone-aware timestamptz type
*/

-- Create sistemas table
CREATE TABLE IF NOT EXISTS sistemas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  url_proyecto text,
  ip_servidor text,
  estado text NOT NULL DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Mantenimiento', 'Caido')),
  descripcion text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create boveda table
CREATE TABLE IF NOT EXISTS boveda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sistema_id uuid NOT NULL REFERENCES sistemas(id) ON DELETE CASCADE,
  nombre_credencial text NOT NULL,
  usuario text,
  password text,
  notas text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create tareas table
CREATE TABLE IF NOT EXISTS tareas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sistema_id uuid REFERENCES sistemas(id) ON DELETE SET NULL,
  titulo text NOT NULL,
  descripcion text,
  prioridad text NOT NULL DEFAULT 'Media' CHECK (prioridad IN ('Baja', 'Media', 'Alta', 'Critica')),
  tipo text NOT NULL DEFAULT 'Tarea' CHECK (tipo IN ('Bug', 'Tarea', 'Deploy')),
  estado text NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'En Progreso', 'Completado')),
  fecha_vencimiento date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_sistemas_estado ON sistemas(estado);
CREATE INDEX IF NOT EXISTS idx_boveda_sistema_id ON boveda(sistema_id);
CREATE INDEX IF NOT EXISTS idx_tareas_sistema_id ON tareas(sistema_id);
CREATE INDEX IF NOT EXISTS idx_tareas_estado ON tareas(estado);
CREATE INDEX IF NOT EXISTS idx_tareas_prioridad ON tareas(prioridad);
CREATE INDEX IF NOT EXISTS idx_tareas_tipo ON tareas(tipo);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_sistemas_updated_at ON sistemas;
CREATE TRIGGER update_sistemas_updated_at
  BEFORE UPDATE ON sistemas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_boveda_updated_at ON boveda;
CREATE TRIGGER update_boveda_updated_at
  BEFORE UPDATE ON boveda
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tareas_updated_at ON tareas;
CREATE TRIGGER update_tareas_updated_at
  BEFORE UPDATE ON tareas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();