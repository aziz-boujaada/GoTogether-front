import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { Button } from '../ui/button';

export function PublicNavbar() {
  const { user, isAuthenticated, logout, getDashboardPathForRole } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const publishTarget =
    isAuthenticated && user?.role === 'DRIVER'
      ? '/driver/trips/create'
      : '/register?role=DRIVER';

  const navLinks = [
    { label: 'Rechercher un trajet', to: '/search' },
    { label: 'Publier un trajet', to: publishTarget },
    { label: 'Comment ça marche', to: '/#comment-ca-marche' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded-md"
        >
          Go<span className="text-[#059669]">Together</span>
        </Link>

        {/* Zone 2: Navigation Links */}
        <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-7">
          {navLinks.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:text-[#059669] ${
                  isActive ? 'text-[#059669]' : 'text-[#64748B]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isAuthenticated && user ? (
            <>
              <Link
                to={getDashboardPathForRole(user.role)}
                className="text-sm font-medium text-[#0F172A] hover:text-[#059669] whitespace-nowrap shrink-0"
              >
                Mon espace
              </Link>
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                Déconnexion
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-[#0F172A] hover:text-[#059669] whitespace-nowrap shrink-0 px-2 py-1"
              >
                Connexion
              </Link>
              <Button asChild size="sm">
                <Link to="/register">Inscription</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] text-[#0F172A] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-1 border-t border-[#E2E8F0]" />
            {isAuthenticated && user ? (
              <>
                <Link
                  to={getDashboardPathForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#059669] hover:bg-emerald-50"
                >
                  Mon espace ({user.name})
                </Link>
                <Button
                  variant="outline"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout();
                  }}
                >
                  Déconnexion
                </Button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Button asChild variant="outline" className="w-full">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    Connexion
                  </Link>
                </Button>
                <Button asChild className="w-full">
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    Inscription
                  </Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
