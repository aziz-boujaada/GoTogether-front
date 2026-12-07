import { Link } from 'react-router-dom';
import { AlertTriangle, Lock, SearchX } from 'lucide-react';
import { Button } from '../components/ui/button';

export function ForbiddenPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white text-[#F59E0B]">
        <Lock className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="font-mono-tabular text-sm font-semibold text-[#F59E0B]">Erreur 403</p>
      <h1 className="font-display mt-1 text-2xl font-bold text-[#0F172A] sm:text-3xl">
        Accès non autorisé
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#64748B]">
        Votre rôle utilisateur actuel ne permet pas d’accéder à cette section de la plateforme.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild variant="outline">
          <Link to="/">Retour à l’accueil</Link>
        </Button>
        <Button asChild>
          <Link to="/search">Rechercher un trajet</Link>
        </Button>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white text-[#64748B]">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="font-mono-tabular text-sm font-semibold text-[#059669]">Erreur 404</p>
      <h1 className="font-display mt-1 text-2xl font-bold text-[#0F172A] sm:text-3xl">
        Page introuvable
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#64748B]">
        La page ou le trajet que vous recherchez n’existe pas ou a été déplacé.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link to="/">Retour à l’accueil</Link>
        </Button>
      </div>
    </div>
  );
}

export function ServerErrorPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-[#EF4444]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="font-mono-tabular text-sm font-semibold text-[#EF4444]">Erreur 500</p>
      <h1 className="font-display mt-1 text-2xl font-bold text-[#0F172A] sm:text-3xl">
        Erreur interne du serveur
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#64748B]">
        Un incident technique temporaire est survenu. Veuillez réessayer dans quelques instants.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link to="/">Revenir à l’accueil</Link>
        </Button>
      </div>
    </div>
  );
}
