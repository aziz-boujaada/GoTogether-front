import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../auth/AuthContext';
import { useCreateReservation } from '../../reservations/useReservations';
import { HttpApiError } from '../../../lib/axios';
import { formatMad, formatTime } from '../../../lib/formatters';
import { StopPoint, Trip } from '../../../types/api';
import { Button } from '../../../components/ui/button';
import { Label } from '../../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';

interface BookingPanelProps {
  trip: Trip;
  initialFromId?: number;
  initialToId?: number;
  initialSeats?: number;
  onSegmentChange?: (fromId: number, toId: number) => void;
}

export function BookingPanel({
  trip,
  initialFromId,
  initialToId,
  initialSeats = 1,
  onSegmentChange,
}: BookingPanelProps) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const createReservation = useCreateReservation();

  const sortedStops = useMemo<StopPoint[]>(
    () => [...(trip.stopPoints ?? [])].sort((a, b) => a.stopOrder - b.stopOrder),
    [trip.stopPoints],
  );

  const defaultDeparture = useMemo(() => {
    if (initialFromId) {
      const found = sortedStops.find((s) => s.id === initialFromId);
      if (found && found.stopOrder < sortedStops[sortedStops.length - 1]?.stopOrder) return found.id;
    }
    return sortedStops[0]?.id ?? 0;
  }, [initialFromId, sortedStops]);

  const [departureId, setDepartureId] = useState<number>(defaultDeparture);

  const validArrivals = useMemo(() => {
    const dep = sortedStops.find((s) => s.id === departureId);
    if (!dep) return [];
    return sortedStops.filter((s) => s.stopOrder > dep.stopOrder);
  }, [departureId, sortedStops]);

  const [arrivalId, setArrivalId] = useState<number>(() => {
    if (initialToId) {
      const dep = sortedStops.find((s) => s.id === defaultDeparture);
      const arr = sortedStops.find((s) => s.id === initialToId);
      if (dep && arr && arr.stopOrder > dep.stopOrder) return arr.id;
    }
    return sortedStops[sortedStops.length - 1]?.id ?? 0;
  });

  const [seats, setSeats] = useState<number>(Math.max(1, initialSeats));
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [confirmedReservationId, setConfirmedReservationId] = useState<number | null>(null);

  useEffect(() => {
    if (!validArrivals.some((s) => s.id === arrivalId)) {
      const fallback = validArrivals[validArrivals.length - 1]?.id ?? 0;
      setArrivalId(fallback);
    }
  }, [validArrivals, arrivalId]);

  useEffect(() => {
    if (departureId && arrivalId && onSegmentChange) {
      onSegmentChange(departureId, arrivalId);
    }
  }, [departureId, arrivalId, onSegmentChange]);

  const departureStop = sortedStops.find((s) => s.id === departureId);
  const arrivalStop = sortedStops.find((s) => s.id === arrivalId);

  const segmentKey = `${departureId}-${arrivalId}`;
  const segmentSeatsAvailable = trip.segmentAvailability?.[segmentKey];
  const maxSelectableSeats = segmentSeatsAvailable ?? trip.availableSeats;

  const pricePerPerson =
    departureStop && arrivalStop
      ? Math.max(0, arrivalStop.cumulativePrice - departureStop.cumulativePrice)
      : 0;
  const totalPriceIndicative = pricePerPerson * seats;

  const isTripOpen = trip.status === 'PUBLIE';
  const hasEnoughSeats =
    segmentSeatsAvailable === undefined ? seats <= trip.availableSeats : seats <= segmentSeatsAvailable;

  async function handleBook() {
    setConflictMessage(null);
    if (!isAuthenticated) {
      navigate('/login', {
        state: { from: location.pathname + location.search },
      });
      return;
    }
    if (user?.role !== 'PASSENGER') {
      toast.error('Seuls les comptes passagers peuvent effectuer une réservation.');
      return;
    }
    if (!departureStop || !arrivalStop || departureStop.stopOrder >= arrivalStop.stopOrder) {
      toast.error('Veuillez sélectionner un segment valide.');
      return;
    }

    try {
      const created = await createReservation.mutateAsync({
        passengerId: user.id,
        tripId: trip.id,
        departurePointId: departureStop.id,
        arrivalPointId: arrivalStop.id,
        numberOfSeats: seats,
      });
      setConfirmedReservationId(created.id);
      toast.success('Réservation confirmée avec succès.');
    } catch (err) {
      const apiErr = err as HttpApiError;
      const fieldErrors = Object.values(apiErr.fieldErrors ?? {}).filter(Boolean);
      const message = [apiErr.message, ...fieldErrors].join(' ');
      setConflictMessage(message);
      toast.error(message);
    }
  }

  return (
    <aside className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
      <div className="flex items-baseline justify-between border-b border-[#E2E8F0] pb-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">Tarif du segment</p>
          <p className="font-mono-tabular mt-0.5 text-2xl font-bold text-[#0F172A]">
            {formatMad(pricePerPerson)}
          </p>
        </div>
        <span className="text-xs text-[#64748B]">par personne</span>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <Label htmlFor="booking-departure">Point de départ</Label>
          <div className="mt-1.5">
            <Select
              value={String(departureId)}
              onValueChange={(val) => {
                setDepartureId(Number(val));
                setConflictMessage(null);
                setConfirmedReservationId(null);
              }}
            >
              <SelectTrigger id="booking-departure">
                <SelectValue placeholder="Choisir le départ" />
              </SelectTrigger>
              <SelectContent>
                {sortedStops.slice(0, -1).map((stop) => (
                  <SelectItem key={stop.id} value={String(stop.id)}>
                    {stop.city} — {formatTime(stop.passageTime)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="booking-arrival">Point d’arrivée</Label>
          <div className="mt-1.5">
            <Select
              value={String(arrivalId)}
              onValueChange={(val) => {
                setArrivalId(Number(val));
                setConflictMessage(null);
                setConfirmedReservationId(null);
              }}
            >
              <SelectTrigger id="booking-arrival">
                <SelectValue placeholder="Choisir l'arrivée" />
              </SelectTrigger>
              <SelectContent>
                {validArrivals.map((stop) => (
                  <SelectItem key={stop.id} value={String(stop.id)}>
                    {stop.city} — {formatTime(stop.passageTime)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="booking-seats">Nombre de places</Label>
          <div className="mt-1.5">
            <Select
              value={String(seats)}
              onValueChange={(val) => {
                setSeats(Number(val));
                setConflictMessage(null);
              }}
            >
              <SelectTrigger id="booking-seats">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4].map((num) => (
                  <SelectItem
                    key={num}
                    value={String(num)}
                    disabled={segmentSeatsAvailable !== undefined && num > segmentSeatsAvailable}
                  >
                    {num} passager{num > 1 ? 's' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Segment Summary */}
        <div className="rounded-xl bg-[#F8FAFC] p-4 space-y-2 text-sm">
          <div className="flex items-center justify-between text-[#64748B]">
            <span>Segment</span>
            <span className="font-medium text-[#0F172A]">
              {departureStop?.city} → {arrivalStop?.city}
            </span>
          </div>
          {segmentSeatsAvailable !== undefined ? (
            <div className="flex items-center justify-between text-[#64748B]">
              <span>Disponibilité</span>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular font-medium text-[#047857]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {segmentSeatsAvailable} place{segmentSeatsAvailable > 1 ? 's' : ''}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2.5">
            <span className="font-medium text-[#0F172A]">Total estimé</span>
            <span className="font-mono-tabular text-lg font-bold text-[#059669]">
              {formatMad(totalPriceIndicative)}
            </span>
          </div>
          <p className="text-[11px] text-[#64748B]">
            Le montant définitif et la disponibilité sont confirmés par le serveur lors de la validation.
          </p>
        </div>

        {conflictMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{conflictMessage}</span>
          </div>
        ) : null}

        {confirmedReservationId ? (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-[#064E3B]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              <span>Réservation #{confirmedReservationId} confirmée</span>
            </div>
            <Button asChild variant="outline" size="sm" className="w-full bg-white">
              <Link to="/passenger/reservations">Voir mes réservations</Link>
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={() => void handleBook()}
            disabled={
              !isTripOpen ||
              !hasEnoughSeats ||
              maxSelectableSeats === 0 ||
              createReservation.isPending
            }
          >
            {!isTripOpen
              ? 'Trajet non disponible'
              : maxSelectableSeats === 0
                ? 'Segment complet'
                : createReservation.isPending
                  ? 'Réservation en cours...'
                  : isAuthenticated
                    ? `Réserver (${formatMad(totalPriceIndicative)})`
                    : 'Se connecter pour réserver'}
          </Button>
        )}
      </div>
    </aside>
  );
}
