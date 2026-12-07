import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="font-display text-xl font-bold tracking-tight text-[#0F172A]">
              Go<span className="text-[#059669]">Together</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#64748B]">
              Plateforme marocaine de covoiturage multi-étapes. Publiez votre itinéraire, définissez
              vos villes d’arrêt et partagez vos frais de trajet en toute simplicité.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-[#0F172A]">Voyager</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-[#64748B]">
              <li>
                <Link to="/search" className="hover:text-[#059669] transition-colors">
                  Rechercher un trajet
                </Link>
              </li>
              <li>
                <Link
                  to="/search?from=Marrakech&to=Essaouira"
                  className="hover:text-[#059669] transition-colors"
                >
                  Marrakech → Essaouira
                </Link>
              </li>
              <li>
                <Link
                  to="/search?from=Casablanca&to=Tanger"
                  className="hover:text-[#059669] transition-colors"
                >
                  Casablanca → Tanger
                </Link>
              </li>
              <li>
                <Link
                  to="/search?from=Rabat&to=Fes"
                  className="hover:text-[#059669] transition-colors"
                >
                  Rabat → Fès
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-[#0F172A]">Plateforme</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-[#64748B]">
              <li>
                <Link to="/#comment-ca-marche" className="hover:text-[#059669] transition-colors">
                  Comment ça marche
                </Link>
              </li>
              <li>
                <Link to="/register?role=DRIVER" className="hover:text-[#059669] transition-colors">
                  Devenir conducteur
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#059669] transition-colors">
                  Connexion
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#059669] transition-colors">
                  Créer un compte
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#E2E8F0] pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} GoTogether Maroc. Tous droits réservés.</p>
          <p>Tarifs affichés en dirhams marocains (MAD) · Réservation par segment</p>
        </div>
      </div>
    </footer>
  );
}
