import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useTareas } from '@/hooks/useTareas';
import { useSistemas } from '@/hooks/useSistemas';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { Tarea } from '@/types/database';

const tareaSchema = z.object({
  titulo: z.string().min(1, 'El titulo es requerido'),
  descripcion: z.string().optional(),
  prioridad: z.enum(['Baja', 'Media', 'Alta', 'Critica']),
  tipo: z.enum(['Bug', 'Tarea', 'Deploy']),
  estado: z.enum(['Pendiente', 'En Progreso', 'Completado']),
  sistema_id: z.string().optional(),
  fecha_vencimiento: z.date().optional(),
});

type TareaFormData = z.infer<typeof tareaSchema>;

interface TareaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tarea?: Tarea | null;
}

export function TareaDialog({ open, onOpenChange, tarea }: TareaDialogProps) {
  const [loading, setLoading] = useState(false);
  const { createTarea, updateTarea } = useTareas();
  const { sistemas } = useSistemas();
  const isEditing = !!tarea;

  const form = useForm<TareaFormData>({
    resolver: zodResolver(tareaSchema),
    defaultValues: {
      titulo: '',
      descripcion: '',
      prioridad: 'Media',
      tipo: 'Tarea',
      estado: 'Pendiente',
      sistema_id: 'none',
      fecha_vencimiento: undefined,
    },
  });

  useEffect(() => {
    if (open) {
      if (tarea) {
        form.reset({
          titulo: tarea.titulo,
          descripcion: tarea.descripcion || '',
          prioridad: tarea.prioridad,
          tipo: tarea.tipo,
          estado: tarea.estado,
          sistema_id: tarea.sistema_id || 'none',
          fecha_vencimiento: tarea.fecha_vencimiento
            ? new Date(tarea.fecha_vencimiento)
            : undefined,
        });
      } else {
        form.reset({
          titulo: '',
          descripcion: '',
          prioridad: 'Media',
          tipo: 'Tarea',
          estado: 'Pendiente',
          sistema_id: 'none',
          fecha_vencimiento: undefined,
        });
      }
    } else {
      setLoading(false);
    }
  }, [open, tarea, form]);

  const onSubmit = async (data: TareaFormData) => {
    setLoading(true);
    try {
      const tareaData = {
        titulo: data.titulo,
        descripcion: data.descripcion && data.descripcion.trim() !== '' ? data.descripcion : undefined,
        prioridad: data.prioridad,
        tipo: data.tipo,
        estado: data.estado,
        sistema_id: data.sistema_id && data.sistema_id !== 'none' ? data.sistema_id : undefined,
        fecha_vencimiento: data.fecha_vencimiento
          ? format(data.fecha_vencimiento, 'yyyy-MM-dd')
          : undefined,
      };

      if (isEditing && tarea) {
        await updateTarea(tarea.id, tareaData);
        toast.success('Tarea actualizada correctamente');
      } else {
        await createTarea(tareaData);
        toast.success('Tarea creada correctamente');
      }

      form.reset();
      onOpenChange(false);
    } catch (error) {
      console.error('Error al guardar tarea:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error al guardar la tarea';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {isEditing ? 'Editar Tarea' : 'Nueva Tarea'}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="titulo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Titulo</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Descripcion de la tarea..."
                      className="rounded-2xl"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="tipo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="rounded-2xl">
                          <SelectValue placeholder="Seleccionar" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Bug">Bug</SelectItem>
                        <SelectItem value="Tarea">Tarea</SelectItem>
                        <SelectItem value="Deploy">Deploy</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="prioridad"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prioridad</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="rounded-2xl">
                          <SelectValue placeholder="Seleccionar" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Baja">Baja</SelectItem>
                        <SelectItem value="Media">Media</SelectItem>
                        <SelectItem value="Alta">Alta</SelectItem>
                        <SelectItem value="Critica">Critica</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="estado"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Estado</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="rounded-2xl">
                        <SelectValue placeholder="Seleccionar" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Pendiente">Pendiente</SelectItem>
                      <SelectItem value="En Progreso">En Progreso</SelectItem>
                      <SelectItem value="Completado">Completado</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sistema_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sistema (opcional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="rounded-2xl">
                        <SelectValue placeholder="Sin sistema vinculado" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Sin sistema</SelectItem>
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
              name="fecha_vencimiento"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha de Vencimiento (opcional)</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            'w-full justify-start text-left font-normal rounded-2xl',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" strokeWidth={1.5} />
                          {field.value ? (
                            format(field.value, 'PPP', { locale: es })
                          ) : (
                            <span>Seleccionar fecha</span>
                          )}
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 rounded-2xl" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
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
                      placeholder="Detalles adicionales..."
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
