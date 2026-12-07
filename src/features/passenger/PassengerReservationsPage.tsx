import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Car, Eye, Ticket, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ReservationStatusBadge } from '../../components/common/StatusLabel';
import { Button } from '../../components/ui/button';
import { Skeleton } from '../../components/ui/skeleton';
import { HttpApiError } from '../../lib/axios';
import { canCancelReservation24h, formatFullDateTime, formatMad } from '../../lib/formatters';
import { Reservation } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import { useCancelReservation, useReservations } from '../reservations/useReservations';

interface PassengerReservationsPageProps {
  mode?: 'all' | 'history';
}

export function PassengerReservationsPage({ mode = 'all' }: PassengerReservationsPageProps) {
  const { user } = useAuth();
  const reservationsQuery = useReservations({ passengerId: user?.id }, Boolean(user?.id));
  const cancelReservation = useCancelReservation();
  const [targetToCancel, setTargetToCancel] = useState<Reservation | null>(null);

  const reservations = useMemo(() => {
    const raw = reservationsQuery.data ?? [];
    if (mode === 'history') {
      return raw.filter((r) => r.tripStatus === 'TERMINE' || r.status === 'ANNULEE');
    }
    return raw;
  }, [reservationsQuery.data, mode]);

  async function handleConfirmCancel() {
    if (!targetToCancel) return;
    try {
      await cancelReservation.mutateAsync(targetToCancel.id);
      toast.success('Réservation annulée avec succès.');
      setTargetToCancel(null);
    } catch (err) {
      toast.error((err as HttpApiError).message);
      setTargetToCancel(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          {mode === 'history' ? 'Historique des voyages' : 'Mes réservations'}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {mode === 'history'
            ? 'Consultez vos trajets passés et vos réservations annulées.'
            : 'Annulation possible jusqu’à 24 heures avant l’heure de départ du segment réservé.'}
        </p>
      </div>

      {reservationsQuery.isLoading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : reservationsQuery.isError ? (
        <ErrorState
          message={reservationsQuery.error.message}
          onRetry={() => void reservationsQuery.refetch()}
        />
      ) : reservations.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={
            mode === 'history'
              ? 'Aucun historique disponible'
              : 'Aucune réservation enregistrée'
          }
          description="Recherchez un trajet multi-étapes et réservez votre segment en quelques clics."
          action={
            <Button asChild>
              <Link to="/search">Rechercher un trajet</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {reservations.map((res) => {
            const departureIso = res.departurePoint.passageTime || res.tripDepartureDate;
            const within24h = departureIso ? !canCancelReservation24h(departureIso) : false;
            const cancellable =
              res.status === 'CONFIRMEE' &&
              res.tripStatus !== 'TERMINE' &&
              res.tripStatus !== 'ANNULE' &&
              !within24h;

            return (
              <article
                key={res.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono-tabular text-xs font-semibold text-[#64748B]">
                      Réf. #{res.id}
                    </span>
                    <ReservationStatusBadge status={res.status} />
                  </div>

                  <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                    {res.departurePoint.city} → {res.arrivalPoint.city}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#64748B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4" aria-hidden="true" />
                      {departureIso ? formatFullDateTime(departureIso) : '—'}
                    </span>
                    {res.driverName ? <span>Conducteur : {res.driverName}</span> : null}
                    {res.vehicleLabel ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Car className="h-4 w-4" aria-hidden="true" />
                        {res.vehicleLabel}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-col items-start gap-3 sm:items-end shrink-0">
                  <div className="sm:text-right">
                    <p className="font-mono-tabular text-xl font-bold text-[#0F172A]">
                      {formatMad(res.totalPrice)}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {res.numberOfSeats} place{res.numberOfSeats > 1 ? 's' : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/trips/${res.tripId}`}>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        Détails
                      </Link>
                    </Button>
                    {res.status === 'CONFIRMEE' && res.tripStatus !== 'TERMINE' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!cancellable}
                        title={
                          cancellable
                            ? 'Annuler la réservation'
                            : 'Annulation impossible à moins de 24h du départ'
                        }
                        className={
                          cancellable ? 'text-[#EF4444] hover:bg-red-50 hover:text-red-700' : ''
                        }
                        onClick={() => setTargetToCancel(res)}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        {cancellable ? 'Annuler' : 'Délai < 24h'}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(targetToCancel)}
        onOpenChange={(open) => !open && setTargetToCancel(null)}
        title="Annuler cette réservation ?"
        description={
          targetToCancel
            ? `Confirmez-vous l'annulation du segment ${targetToCancel.departurePoint.city} → ${targetToCancel.arrivalPoint.city} (${targetToCancel.numberOfSeats} place(s)) ?`
            : ''
        }
        confirmLabel="Oui, annuler"
        destructive
        isLoading={cancelReservation.isPending}
        onConfirm={() => void handleConfirmCancel()}
      />
    </div>
  );
}
