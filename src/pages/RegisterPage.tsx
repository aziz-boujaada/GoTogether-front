import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Car, Eye, EyeOff, User as UserIcon, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useAuth } from '../features/auth/AuthContext';
import { RegisterFormValues, registerSchema } from '../features/auth/authSchemas';
import { HttpApiError } from '../lib/axios';

export function RegisterPage() {
  const { register: registerAccount, login, getDashboardPathForRole } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const initialRole = searchParams.get('role') === 'DRIVER' ? 'DRIVER' : 'PASSENGER';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      role: initialRole,
      permisNumber: '',
    },
  });

  const selectedRole = watch('role');

  useEffect(() => {
    if (selectedRole === 'PASSENGER') {
      setValue('permisNumber', '');
    }
  }, [selectedRole, setValue]);

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      await registerAccount({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        role: values.role,
        ...(values.role === 'DRIVER' ? { permisNumber: values.permisNumber } : {}),
      });
      const loggedUser = await login({ email: values.email, password: values.password });
      toast.success('Compte créé avec succès.');
      navigate(getDashboardPathForRole(loggedUser.role), { replace: true });
    } catch (err) {
      const apiErr = err as HttpApiError;
      setServerError(apiErr.message);
      if (apiErr.fieldErrors) {
        Object.entries(apiErr.fieldErrors).forEach(([field, msg]) => {
          if (
            field === 'name' ||
            field === 'email' ||
            field === 'phone' ||
            field === 'password' ||
            field === 'permisNumber'
          ) {
            setError(field, { message: msg });
          }
        });
      }
      toast.error(apiErr.message);
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl grid-cols-1 lg:grid-cols-12">
      {/* Form Side */}
      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-6 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Créer un compte GoTogether
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Choisissez votre profil pour voyager ou proposer des trajets multi-étapes.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
            {/* Role Selector (PASSENGER or DRIVER only, never ADMIN) */}
            <div>
              <span className="block text-sm font-medium text-[#0F172A]">Je souhaite m’inscrire en tant que</span>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setValue('role', 'PASSENGER', { shouldValidate: true })}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
                    selectedRole === 'PASSENGER'
                      ? 'border-[#059669] bg-emerald-50 text-[#047857]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                  Passager
                </button>
                <button
                  type="button"
                  onClick={() => setValue('role', 'DRIVER', { shouldValidate: true })}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
                    selectedRole === 'DRIVER'
                      ? 'border-[#059669] bg-emerald-50 text-[#047857]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <Car className="h-4 w-4" aria-hidden="true" />
                  Conducteur
                </button>
              </div>
            </div>

            <div>
              <Label htmlFor="reg-name">Nom complet</Label>
              <Input
                id="reg-name"
                placeholder="Ex. Sara Alami"
                className="mt-1.5"
                {...register('name')}
              />
              {errors.name ? (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="reg-email">Adresse email</Label>
                <Input
                  id="reg-email"
                  type="email"
                  placeholder="sara@example.com"
                  className="mt-1.5"
                  {...register('email')}
                />
                {errors.email ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.email.message}</p>
                ) : null}
              </div>

              <div>
                <Label htmlFor="reg-phone">Téléphone</Label>
                <Input
                  id="reg-phone"
                  type="tel"
                  placeholder="0612345678"
                  className="mt-1.5"
                  {...register('phone')}
                />
                {errors.phone ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.phone.message}</p>
                ) : null}
              </div>
            </div>

            {selectedRole === 'DRIVER' ? (
              <div>
                <Label htmlFor="reg-permis">Numéro de permis de conduire</Label>
                <Input
                  id="reg-permis"
                  placeholder="Ex. AB123456"
                  className="mt-1.5"
                  {...register('permisNumber')}
                />
                {errors.permisNumber ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.permisNumber.message}</p>
                ) : null}
              </div>
            ) : null}

            <div>
              <Label htmlFor="reg-password">Mot de passe</Label>
              <div className="relative mt-1.5">
                <Input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 8 caractères"
                  className="pr-11"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password ? (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.password.message}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="reg-confirm">Confirmer le mot de passe</Label>
              <Input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                placeholder="Répétez le mot de passe"
                className="mt-1.5"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword ? (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.confirmPassword.message}</p>
              ) : null}
            </div>

            {serverError ? (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                {serverError}
              </div>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Création du compte...' : 'Créer mon compte'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#64748B]">
            Déjà inscrit ?{' '}
            <Link to="/login" className="font-semibold text-[#059669] hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      </div>

      {/* Editorial Visual Side */}
      <div className="hidden lg:block lg:col-span-6 p-6">
        <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-100">
          <img
            src="/src/assets/images/auth_split_morocco_1796591482571.jpg"
            alt="Architecture et mobilité urbaine au Maroc"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <p className="font-display text-2xl font-bold leading-snug">
              Partagez la route, optimisez chaque kilomètre.
            </p>
            <p className="mt-2 text-sm text-slate-200">
              Inscrivez-vous en moins d’une minute pour réserver ou publier un trajet multi-étapes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
