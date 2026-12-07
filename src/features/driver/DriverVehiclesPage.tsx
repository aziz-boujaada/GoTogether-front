import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Car, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Skeleton } from '../../components/ui/skeleton';
import { normalizeApiError } from '../../lib/axios';
import { Vehicle } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import {
  useCreateVehicle,
  useDeleteVehicle,
  useUpdateVehicle,
  useVehicles,
} from '../vehicles/useVehicles';
import { VehicleFormValues, vehicleSchema } from '../vehicles/vehicleSchemas';

export function DriverVehiclesPage() {
  const { user } = useAuth();
  const vehiclesQuery = useVehicles(user?.id, Boolean(user?.id));
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const deleteVehicle = useDeleteVehicle();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<Vehicle | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: { brand: '', model: '', registrationNumber: '', color: '', capacity: 4 },
  });

  function openCreateDialog() {
    setEditingVehicle(null);
    reset({ brand: '', model: '', registrationNumber: '', color: '', capacity: 4 });
    setDialogOpen(true);
  }

  function openEditDialog(vehicle: Vehicle) {
    setEditingVehicle(vehicle);
    reset({
      brand: vehicle.brand,
      model: vehicle.model,
      registrationNumber: vehicle.registrationNumber,
      color: vehicle.color ?? '',
      capacity: vehicle.capacity,
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: VehicleFormValues) {
    if (!user) {
      toast.error('Votre session a expiré. Veuillez vous reconnecter.');
      return;
    }

    const payload = { ...values, driverId: user.id };
    try {
      if (editingVehicle) {
        await updateVehicle.mutateAsync({ id: editingVehicle.id, payload });
        toast.success('Véhicule mis à jour.');
      } else {
        await createVehicle.mutateAsync(payload);
        toast.success('Véhicule ajouté avec succès.');
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingVehicle) return;
    try {
      await deleteVehicle.mutateAsync(deletingVehicle.id);
      toast.success('Véhicule supprimé.');
      setDeletingVehicle(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
      setDeletingVehicle(null);
    }
  }

  const vehicles = vehiclesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Mes véhicules</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Enregistrez vos véhicules et leur capacité maximale en places passagers.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Ajouter un véhicule
        </Button>
      </div>

      {vehiclesQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : vehiclesQuery.isError ? (
        <ErrorState
          message={vehiclesQuery.error.message}
          onRetry={() => void vehiclesQuery.refetch()}
        />
      ) : vehicles.length === 0 ? (
        <EmptyState
          icon={Car}
          title="Aucun véhicule enregistré"
          description="Ajoutez votre premier véhicule afin de pouvoir publier des trajets multi-étapes."
          action={<Button onClick={openCreateDialog}>Ajouter un véhicule</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {vehicles.map((vehicle) => (
            <Card key={vehicle.id}>
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <Car className="h-5 w-5 text-[#059669]" aria-hidden="true" />
                    <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                      {vehicle.brand} {vehicle.model}
                    </h2>
                  </div>
                  <p className="font-mono-tabular text-sm text-[#64748B]">
                    Immatriculation : {vehicle.registrationNumber}
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-sm text-[#0F172A] tabular-nums">
                    <Users className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    Capacité : {vehicle.capacity} places
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Modifier ${vehicle.brand} ${vehicle.model}`}
                    onClick={() => openEditDialog(vehicle)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Supprimer ${vehicle.brand} ${vehicle.model}`}
                    className="text-[#EF4444] hover:bg-red-50 hover:text-red-700"
                    onClick={() => setDeletingVehicle(vehicle)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingVehicle ? 'Modifier le véhicule' : 'Ajouter un véhicule'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-2 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="veh-brand">Marque</Label>
                <Input id="veh-brand" placeholder="Ex. Dacia" className="mt-1.5" {...register('brand')} />
                {errors.brand ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.brand.message}</p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="veh-model">Modèle</Label>
                <Input id="veh-model" placeholder="Ex. Logan" className="mt-1.5" {...register('model')} />
                {errors.model ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.model.message}</p>
                ) : null}
              </div>
            </div>

            <div>
              <Label htmlFor="veh-color">Couleur</Label>
              <Input
                id="veh-color"
                placeholder="Ex. blanc"
                className="mt-1.5"
                {...register('color')}
              />
              {errors.color ? (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.color.message}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="veh-reg">Immatriculation</Label>
                <Input
                  id="veh-reg"
                  placeholder="12345-A-26"
                  className="mt-1.5 font-mono-tabular"
                  {...register('registrationNumber')}
                />
                {errors.registrationNumber ? (
                  <p className="mt-1 text-xs text-[#EF4444]">
                    {errors.registrationNumber.message}
                  </p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="veh-cap">Capacité (places)</Label>
                <Input
                  id="veh-cap"
                  type="number"
                  min={1}
                  max={8}
                  className="mt-1.5"
                  {...register('capacity', { valueAsNumber: true })}
                />
                {errors.capacity ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.capacity.message}</p>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || createVehicle.isPending || updateVehicle.isPending}
              >
                {isSubmitting || createVehicle.isPending || updateVehicle.isPending
                  ? 'Enregistrement...'
                  : editingVehicle
                    ? 'Mettre à jour'
                    : 'Ajouter'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingVehicle)}
        onOpenChange={(open) => !open && setDeletingVehicle(null)}
        title="Supprimer ce véhicule ?"
        description={
          deletingVehicle
            ? `Voulez-vous vraiment supprimer le véhicule ${deletingVehicle.brand} ${deletingVehicle.model} (${deletingVehicle.registrationNumber}) ?`
            : ''
        }
        confirmLabel="Supprimer"
        destructive
        isLoading={deleteVehicle.isPending}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
