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
import { useBoveda } from '@/hooks/useBoveda';
import { useSistemas } from '@/hooks/useSistemas';
import { toast } from 'sonner';
import type { Credencial } from '@/types/database';

const credencialSchema = z.object({
  sistema_id: z.string().min(1, 'Selecciona un sistema'),
  nombre_credencial: z.string().min(1, 'El nombre es requerido'),
  usuario: z.string().optional(),
  password: z.string().optional(),
  notas: z.string().optional(),
});

type CredencialFormData = z.infer<typeof credencialSchema>;

interface CredencialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credencial?: Credencial | null;
}

export function CredencialDialog({ open, onOpenChange, credencial }: CredencialDialogProps) {
  const [loading, setLoading] = useState(false);
  const { createCredencial, updateCredencial } = useBoveda();
  const { sistemas } = useSistemas();
  const isEditing = !!credencial;

  const form = useForm<CredencialFormData>({
    resolver: zodResolver(credencialSchema),
    defaultValues: {
      sistema_id: '',
      nombre_credencial: '',
      usuario: '',
      password: '',
      notas: '',
    },
  });

  useEffect(() => {
    if (credencial) {
      form.reset({
        sistema_id: credencial.sistema_id,
        nombre_credencial: credencial.nombre_credencial,
        usuario: credencial.usuario || '',
        password: credencial.password || '',
        notas: credencial.notas || '',
      });
    } else {
      form.reset({
        sistema_id: '',
        nombre_credencial: '',
        usuario: '',
        password: '',
        notas: '',
      });
    }
  }, [credencial, form]);

  const onSubmit = async (data: CredencialFormData) => {
    setLoading(true);
    try {
      if (isEditing && credencial) {
        await updateCredencial(credencial.id, data);
        toast.success('Credencial actualizada correctamente');
      } else {
        await createCredencial(data);
        toast.success('Credencial creada correctamente');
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
            {isEditing ? 'Editar Credencial' : 'Nueva Credencial'}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="sistema_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sistema</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="rounded-2xl">
                        <SelectValue placeholder="Seleccionar sistema" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {sistemas.map((sistema) => (
                        <SelectItem key={sistema.id} value={sistema.id}>
                          {sistema.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nombre_credencial"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de Credencial</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Admin, SSH, API Key..."
                      className="rounded-2xl"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="usuario"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Usuario</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="admin@ejemplo.com"
                      className="rounded-2xl"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contrasena</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      placeholder="********"
                      className="rounded-2xl"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notas"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notas</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Notas adicionales..."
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
