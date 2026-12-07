import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ReservationStatusBadge } from '../../components/common/StatusLabel';
import { Card, CardContent } from '../../components/ui/card';
import { Skeleton } from '../../components/ui/skeleton';
import { HttpApiError } from '../../lib/axios';
import { formatMad, formatShortDate } from '../../lib/formatters';
import { useAuth } from '../auth/AuthContext';
import { useReservations } from '../reservations/useReservations';

export function DriverReservationsPage() {
  const { user } = useAuth();
  const reservationsQuery = useReservations({ driverId: user?.id }, Boolean(user?.id));
  const reservations = reservationsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Réservations reçues</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Consultez les réservations associées à vos trajets selon les données exposées par l’API.
        </p>
      </div>

      {reservationsQuery.isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : reservationsQuery.isError ? (
        <ErrorState
          title="Réservations conducteurs non disponibles"
          message={
            reservationsQuery.error instanceof HttpApiError && reservationsQuery.error.status === 403
              ? 'Cette liste est réservée aux conducteurs connectés. Vérifiez votre compte puis réessayez.'
              : reservationsQuery.error.message
          }
          onRetry={() => void reservationsQuery.refetch()}
        />
      ) : reservations.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucune réservation reçue"
          description="Les réservations effectuées par les passagers sur vos trajets apparaîtront ici."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <th className="px-5 py-3.5 font-medium">Réf.</th>
                    <th className="px-5 py-3.5 font-medium">Trajet</th>
                    <th className="px-5 py-3.5 font-medium">Passager</th>
                    <th className="px-5 py-3.5 font-medium">Segment</th>
                    <th className="px-5 py-3.5 font-medium">Date</th>
                    <th className="px-5 py-3.5 font-medium text-right">Places</th>
                    <th className="px-5 py-3.5 font-medium text-right">Montant</th>
                    <th className="px-5 py-3.5 font-medium text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {reservations.map((res) => (
                    <tr key={res.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5 font-mono-tabular text-xs text-[#64748B]">
                        #{res.id}
                      </td>
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/trips/${res.tripId}`}
                          className="font-medium text-[#059669] hover:underline"
                        >
                          Trajet #{res.tripId}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#0F172A]">
                          {res.passengerName ?? `Passager #${res.passengerId}`}
                        </p>
                        {res.passengerPhone ? (
                          <p className="font-mono-tabular text-xs text-[#64748B]">
                            {res.passengerPhone}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3.5 text-[#0F172A]">
                        {res.departurePoint.city} → {res.arrivalPoint.city}
                      </td>
                      <td className="px-5 py-3.5 text-[#64748B]">
                        {res.tripDepartureDate ? formatShortDate(res.tripDepartureDate) : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular">
                        {res.numberOfSeats}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-semibold text-[#0F172A]">
                        {formatMad(res.totalPrice)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <ReservationStatusBadge status={res.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
