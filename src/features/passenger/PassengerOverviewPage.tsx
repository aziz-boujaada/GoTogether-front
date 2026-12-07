import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search, Ticket } from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { ReservationStatusBadge } from '../../components/common/StatusLabel';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Skeleton } from '../../components/ui/skeleton';
import { formatFullDateTime, formatMad } from '../../lib/formatters';
import { useAuth } from '../auth/AuthContext';
import { useReservations } from '../reservations/useReservations';

export function PassengerOverviewPage() {
  const { user } = useAuth();
  const reservationsQuery = useReservations({ passengerId: user?.id }, Boolean(user?.id));
  const reservations = reservationsQuery.data ?? [];

  const stats = useMemo(() => {
    const confirmed = reservations.filter((r) => r.status === 'CONFIRMEE');
    const cancelled = reservations.filter((r) => r.status === 'ANNULEE');
    const history = confirmed.filter((r) => r.tripStatus === 'TERMINE');
    const totalAmount = confirmed.reduce((sum, r) => sum + r.totalPrice, 0);

    const upcoming = confirmed
      .filter((r) => r.tripStatus !== 'TERMINE' && r.tripStatus !== 'ANNULE')
      .sort((a, b) => {
        const da = new Date(a.departurePoint.passageTime || a.tripDepartureDate || '').getTime();
        const db = new Date(b.departurePoint.passageTime || b.tripDepartureDate || '').getTime();
        return da - db;
      });

    return {
      confirmedCount: confirmed.length,
      cancelledCount: cancelled.length,
      historyCount: history.length,
      totalAmount,
      nextTrip: upcoming[0] ?? null,
    };
  }, [reservations]);

  if (reservationsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  if (reservationsQuery.isError) {
    return (
      <ErrorState
        message={reservationsQuery.error.message}
        onRetry={() => void reservationsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            Espace passager
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Retrouvez votre prochain départ, vos réservations actives et votre historique.
          </p>
        </div>
        <Button asChild>
          <Link to="/search">
            <Search className="h-4 w-4" aria-hidden="true" />
            Rechercher un trajet
          </Link>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Réservations confirmées</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#059669]">
              {stats.confirmedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Réservations annulées</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
              {stats.cancelledCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Voyages effectués</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
              {stats.historyCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Montant des réservations</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
              {formatMad(stats.totalAmount)}
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">Total des réservations confirmées</p>
          </CardContent>
        </Card>
      </div>

      {/* Next Trip */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Prochain voyage</CardTitle>
          <Link
            to="/passenger/reservations"
            className="text-xs font-medium text-[#059669] hover:underline"
          >
            Gérer mes réservations
          </Link>
        </CardHeader>
        <CardContent>
          {stats.nextTrip ? (
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono-tabular text-xs font-semibold text-[#64748B]">
                    Réf. #{stats.nextTrip.id}
                  </span>
                  <ReservationStatusBadge status={stats.nextTrip.status} />
                </div>
                <p className="font-display text-lg font-semibold text-[#0F172A]">
                  {stats.nextTrip.departurePoint.city} → {stats.nextTrip.arrivalPoint.city}
                </p>
                <p className="flex items-center gap-2 text-sm text-[#64748B]">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {formatFullDateTime(
                      stats.nextTrip.departurePoint.passageTime ||
                        stats.nextTrip.tripDepartureDate ||
                        '',
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.nextTrip.driverName ?? 'Conducteur'}</span>
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-mono-tabular text-lg font-bold text-[#0F172A]">
                    {formatMad(stats.nextTrip.totalPrice)}
                  </p>
                  <p className="text-xs text-[#64748B]">{stats.nextTrip.numberOfSeats} place(s)</p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/trips/${stats.nextTrip.tripId}`}>Détails</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center py-8 text-center">
              <Ticket className="mb-2 h-8 w-8 text-[#64748B]" aria-hidden="true" />
              <p className="text-sm text-[#64748B]">Aucun voyage à venir pour le moment.</p>
              <Button asChild size="sm" className="mt-3">
                <Link to="/search">Trouver un trajet</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
