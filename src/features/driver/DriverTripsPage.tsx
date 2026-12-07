import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Eye, Plus, Route, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { TripStatusBadge } from '../../components/common/StatusLabel';
import { Button } from '../../components/ui/button';
import { Skeleton } from '../../components/ui/skeleton';
import { HttpApiError } from '../../lib/axios';
import { formatMad, formatShortDate, formatTime } from '../../lib/formatters';
import { Trip } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import { useCancelTrip, useCompleteTrip, useTripsList } from '../trips/useTrips';

export function DriverTripsPage() {
  const { user } = useAuth();
  const tripsQuery = useTripsList({ driverId: user?.id, page: 0, size: 50 }, Boolean(user?.id));
  const cancelTrip = useCancelTrip();
  const completeTrip = useCompleteTrip();

  const [tripToCancel, setTripToCancel] = useState<Trip | null>(null);
  const [tripToComplete, setTripToComplete] = useState<Trip | null>(null);

  async function handleConfirmCancel() {
    if (!tripToCancel) return;
    try {
      await cancelTrip.mutateAsync(tripToCancel.id);
      toast.success('Trajet annulé.');
      setTripToCancel(null);
    } catch (err) {
      toast.error((err as HttpApiError).message);
      setTripToCancel(null);
    }
  }

  async function handleConfirmComplete() {
    if (!tripToComplete) return;
    try {
      await completeTrip.mutateAsync(tripToComplete.id);
      toast.success('Trajet marqué comme terminé.');
      setTripToComplete(null);
    } catch (err) {
      toast.error((err as HttpApiError).message);
      setTripToComplete(null);
    }
  }

  const trips = tripsQuery.data?.content ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Mes trajets</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Gérez l’ensemble de vos trajets publiés, leurs étapes et leur statut.
          </p>
        </div>
        <Button asChild>
          <Link to="/driver/trips/create">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Publier un trajet
          </Link>
        </Button>
      </div>

      {tripsQuery.isLoading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : tripsQuery.isError ? (
        <ErrorState message={tripsQuery.error.message} onRetry={() => void tripsQuery.refetch()} />
      ) : trips.length === 0 ? (
        <EmptyState
          icon={Route}
          title="Aucun trajet publié"
          description="Publiez votre premier trajet multi-étapes pour accueillir des passagers."
          action={
            <Button asChild>
              <Link to="/driver/trips/create">Publier un trajet</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {trips.map((trip) => {
            const stops = trip.stopPoints ?? [];
            const first = stops[0];
            const last = stops[stops.length - 1];
            const canMutate = trip.status === 'PUBLIE' || trip.status === 'COMPLET';

            return (
              <div
                key={trip.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                      {first && last ? `${first.city} → ${last.city}` : `Trajet #${trip.id}`}
                    </h2>
                    <TripStatusBadge status={trip.status} />
                  </div>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#64748B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4" aria-hidden="true" />
                      {formatShortDate(trip.departureDate)}
                    </span>
                    <span className="tabular-nums">{trip.availableSeats} places proposées</span>
                    {last ? (
                      <span className="font-mono-tabular font-semibold text-[#0F172A]">
                        Tarif complet : {formatMad(last.cumulativePrice)}
                      </span>
                    ) : null}
                  </p>
                  {stops.length > 0 ? (
                    <p className="text-xs text-[#64748B]">
                      Étapes :{' '}
                      {stops
                        .map(
                          (s) =>
                            `${s.city} (${formatTime(s.passageTime)} · ${formatMad(s.cumulativePrice)})`,
                        )
                        .join(' → ')}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/trips/${trip.id}`}>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      Détails
                    </Link>
                  </Button>
                  {canMutate ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setTripToComplete(trip)}
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                        Terminer
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-[#EF4444] hover:bg-red-50 hover:text-red-700"
                        onClick={() => setTripToCancel(trip)}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Annuler
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(tripToCancel)}
        onOpenChange={(open) => !open && setTripToCancel(null)}
        title="Annuler ce trajet ?"
        description="Les passagers ne pourront plus réserver sur ce trajet. Cette action est définitive."
        confirmLabel="Confirmer l'annulation"
        destructive
        isLoading={cancelTrip.isPending}
        onConfirm={() => void handleConfirmCancel()}
      />

      <ConfirmDialog
        open={Boolean(tripToComplete)}
        onOpenChange={(open) => !open && setTripToComplete(null)}
        title="Clôturer ce trajet ?"
        description="Le trajet passera au statut Terminé."
        confirmLabel="Marquer comme terminé"
        isLoading={completeTrip.isPending}
        onConfirm={() => void handleConfirmComplete()}
      />
    </div>
  );
}
