import { useCallback, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Car, Phone, UserCheck } from 'lucide-react';
import { ErrorState } from '../components/common/ErrorState';
import { TripStatusBadge } from '../components/common/StatusLabel';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { BookingPanel } from '../features/trips/components/BookingPanel';
import { TripRouteMap } from '../features/trips/components/TripRouteMap';
import { useTripDetail, useTripDriverProfile } from '../features/trips/useTrips';
import { useVehicle } from '../features/vehicles/useVehicles';
import { formatMad, formatShortDate, formatTime, getInitials } from '../lib/formatters';

export function TripDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const tripId = Number(id);

  const initialFromId = searchParams.get('fromId') ? Number(searchParams.get('fromId')) : undefined;
  const initialToId = searchParams.get('toId') ? Number(searchParams.get('toId')) : undefined;
  const initialSeats = searchParams.get('seats') ? Number(searchParams.get('seats')) : 1;

  const [selectedSegment, setSelectedSegment] = useState<{ fromId?: number; toId?: number }>({
    fromId: initialFromId,
    toId: initialToId,
  });
  const handleSegmentChange = useCallback((fromId: number, toId: number) => {
    setSelectedSegment((current) =>
      current.fromId === fromId && current.toId === toId ? current : { fromId, toId },
    );
  }, []);

  const tripQuery = useTripDetail(Number.isNaN(tripId) ? undefined : tripId);
  const driverQuery = useTripDriverProfile(tripQuery.data?.id, Boolean(tripQuery.data?.id));
  const vehicleQuery = useVehicle(tripQuery.data?.vehicleId, Boolean(tripQuery.data?.vehicleId));

  if (tripQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (tripQuery.isError || !tripQuery.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Trajet introuvable"
          message={tripQuery.error?.message || 'Impossible de charger les détails de ce trajet.'}
          onRetry={() => void tripQuery.refetch()}
        />
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link to="/search">Retour à la recherche</Link>
          </Button>
        </div>
      </div>
    );
  }

  const trip = tripQuery.data;
  const driver = driverQuery.data;
  const vehicle = vehicleQuery.data;
  const sortedStops = [...(trip.stopPoints ?? [])].sort((a, b) => a.stopOrder - b.stopOrder);
  const firstStop = sortedStops[0];
  const lastStop = sortedStops[sortedStops.length - 1];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          to="/search"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#64748B] hover:text-[#059669]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour aux résultats
        </Link>
      </div>

      {/* Header */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              {firstStop && lastStop ? `${firstStop.city} → ${lastStop.city}` : `Trajet #${trip.id}`}
            </h1>
            <TripStatusBadge status={trip.status} />
          </div>
          <p className="mt-2 flex items-center gap-2 text-sm text-[#64748B]">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>{formatShortDate(trip.departureDate)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{trip.availableSeats} places proposées au départ</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Timeline, Map, Driver & Vehicle */}
        <div className="space-y-6 lg:col-span-8">
          {/* Vertical Itinerary Timeline */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              Itinéraire et tarifs cumulés
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Chaque arrêt indique l’heure estimée de passage et le tarif cumulé depuis {firstStop?.city ?? 'le départ'}.
            </p>

            <ol className="mt-6 space-y-0">
              {sortedStops.map((stop, idx) => {
                const isLast = idx === sortedStops.length - 1;
                const isHighlighted =
                  stop.id === selectedSegment.fromId || stop.id === selectedSegment.toId;
                return (
                  <li key={stop.id} className="relative flex gap-4 pb-6 last:pb-0">
                    {!isLast ? (
                      <div
                        className="absolute left-[11px] top-6 bottom-0 w-[2px] bg-[#E2E8F0]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <div
                      className={`relative z-10 mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold ${
                        isHighlighted
                          ? 'border-[#059669] bg-[#059669] text-white'
                          : 'border-[#059669] bg-white text-[#059669]'
                      }`}
                    >
                      {stop.stopOrder}
                    </div>
                    <div className="flex flex-1 flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4 last:border-b-0 last:pb-0">
                      <div>
                        <p className="font-display text-base font-semibold text-[#0F172A]">
                          {stop.city}
                        </p>
                        <p className="font-mono-tabular text-xs text-[#64748B]">
                          Passage à {formatTime(stop.passageTime)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono-tabular text-base font-bold text-[#0F172A]">
                          {formatMad(stop.cumulativePrice)}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {idx === 0 ? 'Départ' : 'Prix cumulé'}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Interactive Leaflet Map */}
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              Carte du parcours
            </h2>
            <TripRouteMap
              stopPoints={sortedStops}
              selectedDepartureId={selectedSegment.fromId}
              selectedArrivalId={selectedSegment.toId}
            />
          </section>

          {/* Driver & Vehicle Info */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 font-semibold text-[#047857]">
                  {getInitials(driver?.name ?? trip.driver?.name ?? 'Conducteur')}
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Conducteur</p>
                  <p className="font-display text-base font-semibold text-[#0F172A]">
                    {driver?.name ?? trip.driver?.name ?? `Conducteur #${trip.driverId}`}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-[#64748B]">
                {driverQuery.isLoading ? <p>Chargement du profil conducteur…</p> : null}
                {driverQuery.isError ? (
                  <p className="text-amber-700" role="status">
                    Profil conducteur indisponible : {driverQuery.error.message}
                  </p>
                ) : null}
                {driver ? (
                  <>
                    <p className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                      <span>{driver.email}</span>
                    </p>
                    <p className="flex items-center gap-2 font-mono-tabular">
                      <Phone className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                      <span>{driver.phone}</span>
                    </p>
                  </>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A]">
                  <Car className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Véhicule</p>
                  <p className="font-display text-base font-semibold text-[#0F172A]">
                    {vehicle ? `${vehicle.brand} ${vehicle.model}` : `Véhicule #${trip.vehicleId}`}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-[#64748B]">
                {vehicleQuery.isLoading ? <p>Chargement des informations du véhicule…</p> : null}
                {vehicleQuery.isError ? (
                  <p className="text-amber-700" role="status">
                    Informations du véhicule indisponibles : {vehicleQuery.error.message}
                  </p>
                ) : null}
                {vehicle?.color ? <p>Couleur : {vehicle.color}</p> : null}
                {vehicle?.registrationNumber ? (
                  <p className="font-mono-tabular">
                    Immatriculation : {vehicle.registrationNumber}
                  </p>
                ) : null}
                {vehicle?.capacity ? (
                  <p className="tabular-nums">Capacité totale : {vehicle.capacity} places</p>
                ) : null}
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Booking Panel */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <BookingPanel
              trip={trip}
              initialFromId={initialFromId}
              initialToId={initialToId}
              initialSeats={initialSeats}
              onSegmentChange={handleSegmentChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
