import type { Sistema, Credencial } from '@/types/database';

interface ExportData {
  sistema: Sistema;
  credenciales: Credencial[];
}

export function exportAsEnv(data: ExportData): string {
  const lines: string[] = [];
  const { sistema, credenciales } = data;
  const prefix = sistema.nombre
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_')
    .replace(/_+/g, '_');

  lines.push(`# ${sistema.nombre}`);
  lines.push(`# Exportado el ${new Date().toLocaleDateString('es-ES')}`);
  lines.push('');

  if (sistema.url_proyecto) {
    lines.push(`${prefix}_URL="${sistema.url_proyecto}"`);
  }

  if (sistema.ip_servidor) {
    lines.push(`${prefix}_IP="${sistema.ip_servidor}"`);
  }

  if (sistema.descripcion) {
    lines.push(`# ${sistema.descripcion}`);
  }

  if (credenciales.length > 0) {
    lines.push('');
    lines.push('# Credenciales');

    credenciales.forEach((cred, index) => {
      const credPrefix = credenciales.length > 1
        ? `${prefix}_${cred.nombre_credencial.toUpperCase().replace(/[^A-Z0-9]/g, '_').replace(/_+/g, '_')}`
        : prefix;

      if (cred.usuario) {
        lines.push(`${credPrefix}_USER="${cred.usuario}"`);
      }
      if (cred.password) {
        lines.push(`${credPrefix}_PASSWORD="${cred.password}"`);
      }
      if (cred.notas) {
        lines.push(`# ${cred.notas}`);
      }
      if (index < credenciales.length - 1) {
        lines.push('');
      }
    });
  }

  return lines.join('\n');
}

export function exportAsJson(data: ExportData): string {
  const { sistema, credenciales } = data;

  const exportObj = {
    name: sistema.nombre,
    url: sistema.url_proyecto || null,
    ip: sistema.ip_servidor || null,
    status: sistema.estado,
    description: sistema.descripcion || null,
    credentials: credenciales.map((cred) => ({
      name: cred.nombre_credencial,
      username: cred.usuario || null,
      password: cred.password || null,
      notes: cred.notas || null,
    })),
    exportedAt: new Date().toISOString(),
  };

  return JSON.stringify(exportObj, null, 2);
}

export function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
