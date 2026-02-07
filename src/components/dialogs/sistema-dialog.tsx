import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useSistemas } from '@/hooks/useSistemas';
import { toast } from 'sonner';
import type { Sistema } from '@/types/database';

const sistemaSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  url_proyecto: z.string().optional(),
  ip_servidor: z.string().optional(),
  estado: z.enum(['Activo', 'Mantenimiento', 'Caido']),
  descripcion: z.string().optional(),
});

type SistemaFormData = z.infer<typeof sistemaSchema>;

interface SistemaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sistema?: Sistema | null;
}

export function SistemaDialog({ open, onOpenChange, sistema }: SistemaDialogProps) {
  const [loading, setLoading] = useState(false);
  const { createSistema, updateSistema } = useSistemas();
  const isEditing = !!sistema;

  const form = useForm<SistemaFormData>({
    resolver: zodResolver(sistemaSchema),
    defaultValues: {
      nombre: '',
      url_proyecto: '',
      ip_servidor: '',
      estado: 'Activo',
      descripcion: '',
    },
  });

  useEffect(() => {
    if (sistema) {
      form.reset({
        nombre: sistema.nombre,
        url_proyecto: sistema.url_proyecto || '',
        ip_servidor: sistema.ip_servidor || '',
        estado: sistema.estado,
        descripcion: sistema.descripcion || '',
      });
    } else {
      form.reset({
        nombre: '',
        url_proyecto: '',
        ip_servidor: '',
        estado: 'Activo',
        descripcion: '',
      });
    }
  }, [sistema, form]);

  const onSubmit = async (data: SistemaFormData) => {
    setLoading(true);
    try {
      if (isEditing && sistema) {
        await updateSistema(sistema.id, data);
        toast.success('Sistema actualizado correctamente');
      } else {
        await createSistema(data);
        toast.success('Sistema creado correctamente');
      }
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {isEditing ? 'Editar Sistema' : 'Nuevo Sistema'}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre del Proyecto</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Mi Proyecto"
                      className="rounded-2xl"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="url_proyecto"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL del Proyecto</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="https://mi-proyecto.com"
                      className="rounded-2xl"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ip_servidor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>IP del Servidor</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="192.168.1.1"
                      className="rounded-2xl"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="estado"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Estado</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="rounded-2xl">
                        <SelectValue placeholder="Seleccionar estado" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Activo">Activo</SelectItem>
                      <SelectItem value="Mantenimiento">Mantenimiento</SelectItem>
                      <SelectItem value="Caido">Caido</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="descripcion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripcion</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Descripcion opcional del sistema..."
                      className="rounded-2xl resize-none"
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-2xl"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="flex-1 rounded-2xl"
                disabled={loading}
              >
                {loading ? 'Guardando...' : isEditing ? 'Guardar' : 'Crear'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
