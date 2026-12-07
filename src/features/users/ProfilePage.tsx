import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { formatRoleLabel } from '../../components/common/StatusLabel';
import { useAuth } from '../auth/AuthContext';
import { UpdateProfileFormValues, updateProfileSchema } from './userSchemas';
import { useUpdateUser } from './useUsers';
import { HttpApiError } from '../../lib/axios';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const updateUser = useUpdateUser();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        email: user.email,
        phone: user.phone,
      });
    }
  }, [user, reset]);

  if (!user) return null;

  async function onSubmit(values: UpdateProfileFormValues) {
    if (!user) return;
    try {
      await updateUser.mutateAsync({
        id: user.id,
        payload: {
          name: values.name,
          email: values.email,
          phone: values.phone,
        },
      });
      await refreshUser();
      toast.success('Profil mis à jour avec succès.');
    } catch (err) {
      const apiErr = err as HttpApiError;
      toast.error(apiErr.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Mon profil</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Consultez et modifiez vos coordonnées personnelles ({formatRoleLabel(user.role)}).
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Informations du compte</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="prof-name">Nom complet</Label>
              <Input id="prof-name" className="mt-1.5" {...register('name')} />
              {errors.name ? (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prof-email">Adresse email</Label>
                <Input id="prof-email" type="email" className="mt-1.5" {...register('email')} />
                {errors.email ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.email.message}</p>
                ) : null}
              </div>

              <div>
                <Label htmlFor="prof-phone">Téléphone</Label>
                <Input id="prof-phone" className="mt-1.5" {...register('phone')} />
                {errors.phone ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.phone.message}</p>
                ) : null}
              </div>
            </div>

            {user.role === 'DRIVER' ? (
              <div>
                <Label htmlFor="prof-permis">Numéro de permis</Label>
                <Input
                  id="prof-permis"
                  className="mt-1.5 bg-[#F8FAFC] text-[#64748B]"
                  value={user.permisNumber ?? 'Non renseigné'}
                  disabled
                  readOnly
                />
                <p className="mt-1 text-xs text-[#64748B]">
                  Le numéro de permis est défini à l’inscription et ne peut pas être modifié depuis ce formulaire.
                </p>
              </div>
            ) : null}

            <div className="pt-2">
              <Button type="submit" disabled={isSubmitting || updateUser.isPending}>
                {updateUser.isPending ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
