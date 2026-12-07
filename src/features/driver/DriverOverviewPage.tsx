import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Car, Plus, Route, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ErrorState } from '../../components/common/ErrorState';
import { ReservationStatusBadge, TripStatusBadge } from '../../components/common/StatusLabel';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Skeleton } from '../../components/ui/skeleton';
import { formatMad, formatShortDate } from '../../lib/formatters';
import { useAuth } from '../auth/AuthContext';
import { useReservations } from '../reservations/useReservations';
import { useTripsList } from '../trips/useTrips';
import { useVehicles } from '../vehicles/useVehicles';
import type { Reservation, Trip } from '../../types/api';

function getRemainingSeats(trip: Trip, reservations: Reservation[]) {
  const stops = [...(trip.stopPoints ?? [])].sort((a, b) => a.stopOrder - b.stopOrder);
  const occupiedSeatsBySegment = Array(Math.max(0, stops.length - 1)).fill(0) as number[];

  reservations.forEach((reservation) => {
    if (reservation.tripId !== trip.id || reservation.status !== 'CONFIRMEE') return;

    const departureIndex = stops.findIndex((stop) => stop.id === reservation.departurePoint.id);
    const arrivalIndex = stops.findIndex((stop) => stop.id === reservation.arrivalPoint.id);
    if (departureIndex < 0 || arrivalIndex <= departureIndex) return;

    for (let segment = departureIndex; segment < arrivalIndex; segment += 1) {
      occupiedSeatsBySegment[segment] += reservation.numberOfSeats;
    }
  });

  const maxOccupiedSeats = Math.max(0, ...occupiedSeatsBySegment);
  return Math.max(0, trip.availableSeats - maxOccupiedSeats);
}

export function DriverOverviewPage() {
  const { user } = useAuth();
  const tripsQuery = useTripsList({ driverId: user?.id, page: 0, size: 50 }, Boolean(user?.id));
  const reservationsQuery = useReservations({ driverId: user?.id }, Boolean(user?.id));
  const vehiclesQuery = useVehicles(user?.id, Boolean(user?.id));

  const trips = tripsQuery.data?.content ?? [];
  const reservations = reservationsQuery.data ?? [];

  const vehicles = vehiclesQuery.data ?? [];

  const kpis = useMemo(() => {
    const publishedCount = trips.length;
    const activeCount = trips.filter((t) => t.status === 'PUBLIE' || t.status === 'COMPLET').length;
    const completedCount = trips.filter((t) => t.status === 'TERMINE').length;
    const confirmedReservations = reservations.filter((r) => r.status === 'CONFIRMEE');
    const totalAmount = reservations.reduce((sum, r) => sum + r.totalPrice, 0);
    const cancelledAmount = reservations
      .filter((r) => r.status === 'ANNULEE')
      .reduce((sum, r) => sum + r.totalPrice, 0);

    return {
      publishedCount,
      activeCount,
      completedCount,
      confirmedCount: confirmedReservations.length,
      totalAmount,
      netAmount: totalAmount - cancelledAmount,
    };
  }, [trips, reservations]);

  const monthlyStats = useMemo(() => {
    const buckets = new Map<string, { month: string; trajets: number; reservations: number }>();
    const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit' });

    trips.forEach((t) => {
      const d = new Date(t.departureDate);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const existing = buckets.get(key) ?? {
        month: monthFmt.format(d),
        trajets: 0,
        reservations: 0,
      };
      existing.trajets += 1;
      buckets.set(key, existing);
    });

    reservations
      .filter((r) => r.status === 'CONFIRMEE')
      .forEach((r) => {
        const trip = trips.find((t) => t.id === r.tripId);
        const d = new Date(r.tripDepartureDate || trip?.departureDate || r.createdAt || '');
        if (Number.isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const existing = buckets.get(key) ?? {
          month: monthFmt.format(d),
          trajets: 0,
          reservations: 0,
        };
        existing.reservations += r.numberOfSeats;
        buckets.set(key, existing);
      });

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);
  }, [trips, reservations]);

  const upcomingTrips = useMemo(
    () => trips.filter((t) => t.status === 'PUBLIE' || t.status === 'COMPLET').slice(0, 4),
    [trips],
  );

  const latestReservations = useMemo(() => reservations.slice(0, 5), [reservations]);

  if (tripsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (tripsQuery.isError) {
    return (
      <ErrorState
        message={tripsQuery.error.message}
        onRetry={() => void tripsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            Tableau de bord conducteur
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Suivez vos trajets publiés, vos véhicules ({vehicles.length}) et les réservations reçues.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link to="/driver/vehicles">
              <Car className="h-4 w-4" aria-hidden="true" />
              Mes véhicules
            </Link>
          </Button>
          <Button asChild>
            <Link to="/driver/trips/create">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Publier un trajet
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Trajets publiés</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
              {kpis.publishedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Trajets actifs</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#059669]">
              {kpis.activeCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Trajets terminés</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
              {kpis.completedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Réservations confirmées</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
              {kpis.confirmedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Montant total réservé</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
              {formatMad(kpis.totalAmount)}
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">Annulations incluses</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Montant net</p>
            <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#047857]">
              {formatMad(kpis.netAmount)}
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">Après déduction des annulations</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Statistiques mensuelles</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyStats.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#64748B]">
                Publiez votre premier trajet pour afficher vos statistiques mensuelles.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="trajets" name="Trajets" fill="#059669" radius={[6, 6, 0, 0]} />
                    <Bar
                      dataKey="reservations"
                      name="Places réservées"
                      fill="#064E3B"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Prochains trajets</CardTitle>
            <Link to="/driver/trips" className="text-xs font-medium text-[#059669] hover:underline">
              Tout voir
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingTrips.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#64748B]">
                Aucun trajet actif à venir.
              </p>
            ) : (
              upcomingTrips.map((trip) => {
                const stops = trip.stopPoints ?? [];
                const first = stops[0];
                const last = stops[stops.length - 1];
                const remainingSeats = getRemainingSeats(trip, reservations);
                return (
                  <Link
                    key={trip.id}
                    to={`/trips/${trip.id}`}
                    className="flex items-center justify-between rounded-xl border border-[#E2E8F0] p-3.5 transition-colors hover:border-[#059669]"
                  >
                    <div>
                      <p className="font-display text-sm font-semibold text-[#0F172A]">
                        {first && last ? `${first.city} → ${last.city}` : `Trajet #${trip.id}`}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#64748B]">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatShortDate(trip.departureDate)}
                        <span className="ml-2 inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {remainingSeats} place{remainingSeats === 1 ? '' : 's'} restante
                          {remainingSeats === 1 ? '' : 's'}
                        </span>
                      </p>
                    </div>
                    <TripStatusBadge status={trip.status} />
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Dernières réservations reçues</CardTitle>
          <Link
            to="/driver/reservations"
            className="text-xs font-medium text-[#059669] hover:underline"
          >
            Voir tout
          </Link>
        </CardHeader>
        <CardContent>
          {reservationsQuery.isError ? (
            <p className="py-6 text-center text-sm text-[#64748B]">
              Impossible de charger les réservations reçues. Réessayez ou reconnectez-vous avec un
              compte conducteur.
            </p>
          ) : latestReservations.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#64748B]">
              Aucune réservation reçue pour le moment.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <th className="py-2.5 pr-4 font-medium">Passager</th>
                    <th className="py-2.5 pr-4 font-medium">Segment</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Places</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Montant</th>
                    <th className="py-2.5 font-medium text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {latestReservations.map((res) => (
                    <tr key={res.id}>
                      <td className="py-3 pr-4 font-medium text-[#0F172A]">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                          {res.passengerName ?? `Passager #${res.passengerId}`}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-[#64748B]">
                        <span className="inline-flex items-center gap-1.5">
                          <Route className="h-3.5 w-3.5" aria-hidden="true" />
                          {res.departurePoint.city} → {res.arrivalPoint.city}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono-tabular">{res.numberOfSeats}</td>
                      <td className="py-3 pr-4 text-right font-mono-tabular font-semibold text-[#0F172A]">
                        {formatMad(res.totalPrice)}
                      </td>
                      <td className="py-3 text-right">
                        <ReservationStatusBadge status={res.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
