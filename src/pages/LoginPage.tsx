import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useAuth } from '../features/auth/AuthContext';
import { LoginFormValues, loginSchema } from '../features/auth/authSchemas';
import { HttpApiError } from '../lib/axios';

export function LoginPage() {
  const { login, getDashboardPathForRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const returnPath = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      const loggedUser = await login(values);
      toast.success(`Bienvenue, ${loggedUser.name}`);
      if (returnPath && returnPath !== '/login' && returnPath !== '/register') {
        navigate(returnPath, { replace: true });
      } else {
        navigate(getDashboardPathForRole(loggedUser.role), { replace: true });
      }
    } catch (err) {
      const apiErr = err as HttpApiError;
      setServerError(apiErr.message);
      toast.error(apiErr.message);
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl grid-cols-1 lg:grid-cols-12">
      {/* Form Side */}
      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-6 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Connexion à GoTogether
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Accédez à vos trajets, réservations et véhicules enregistrés.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
            <div>
              <Label htmlFor="login-email">Adresse email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="ahmed@example.com"
                className="mt-1.5"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
              {errors.email ? (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.email.message}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="login-password">Mot de passe</Label>
              <div className="relative mt-1.5">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pr-11"
                  aria-invalid={Boolean(errors.password)}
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

            {serverError ? (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                {serverError}
              </div>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Connexion en cours...' : 'Se connecter'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#64748B]">
            Pas encore de compte ?{' '}
            <Link to="/register" className="font-semibold text-[#059669] hover:underline">
              Créer un compte
            </Link>
          </p>
        </div>
      </div>

      {/* Editorial Visual Side */}
      <div className="hidden lg:block lg:col-span-6 p-6">
        <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-100">
          <img
            src="/src/assets/images/auth_split_morocco_1796591482571.jpg"
            alt="Avenue ensoleillée au Maroc"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <p className="font-display text-2xl font-bold leading-snug">
              Des trajets interurbains flexibles partout au Maroc.
            </p>
            <p className="mt-2 text-sm text-slate-200">
              Réservez votre segment exact ou publiez votre véhicule avec des arrêts personnalisés.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
