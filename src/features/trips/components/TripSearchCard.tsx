import { Link } from 'react-router-dom';
import { ArrowRight, Car, Users } from 'lucide-react';
import {
  computeDurationLabel,
  formatMad,
  formatTime,
  getInitials,
} from '../../../lib/formatters';
import { TripSearchResult } from '../../../types/api';
import { Button } from '../../../components/ui/button';
import { useVehicle } from '../../vehicles/useVehicles';
import { useTripDriverProfile } from '../useTrips';

interface TripSearchCardProps {
  result: TripSearchResult;
  requestedSeats?: number;
}

function getDriverAvatarPath(driverName: string): string | null {
  const lower = driverName.toLowerCase();
  if (lower.includes('ahmed')) return '/src/assets/images/driver_avatar_ahmed_1796591483258.jpg';
  if (lower.includes('nadia')) return '/src/assets/images/driver_avatar_nadia_1796591484004.jpg';
  return null;
}

export function TripSearchCard({ result, requestedSeats = 1 }: TripSearchCardProps) {
  const vehicleQuery = useVehicle(result.vehicle.id);
  const driverQuery = useTripDriverProfile(result.tripId);
  const vehicle = vehicleQuery.data;
  const driverName = driverQuery.data?.name ?? result.driver.name ?? `Conducteur #${result.driver.id}`;
  const vehicleName =
    [vehicle?.brand ?? result.vehicle.brand, vehicle?.model ?? result.vehicle.model]
      .filter(Boolean)
      .join(' ') ||
    `Véhicule #${result.vehicle.id}`;
  const duration = computeDurationLabel(
    result.departurePoint.passageTime,
    result.arrivalPoint.passageTime,
  );
  const avatarSrc = getDriverAvatarPath(driverName);
  const intermediateCount =
    result.stopPointsCount && result.stopPointsCount > 2 ? result.stopPointsCount - 2 : 0;

  const detailUrl = `/trips/${result.tripId}?fromId=${result.departurePoint.id}&toId=${result.arrivalPoint.id}&seats=${requestedSeats}`;

  return (
    <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-emerald-300 sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Route Timeline Summary */}
        <div className="flex-1 space-y-4">
          <div className="flex items-center gap-4">
            <div>
              <p className="font-mono-tabular text-lg font-semibold text-[#0F172A]">
                {formatTime(result.departurePoint.passageTime)}
              </p>
              <p className="font-display text-base font-semibold text-[#0F172A]">
                {result.departurePoint.city}
              </p>
            </div>

            <div className="flex flex-1 flex-col items-center px-2">
              <span className="font-mono-tabular text-xs text-[#64748B]">{duration}</span>
              <div className="my-1.5 flex w-full items-center">
                <div className="h-2 w-2 rounded-full border-2 border-[#059669] bg-white" />
                <div className="h-[2px] flex-1 bg-[#E2E8F0]" />
                <div className="h-2 w-2 rounded-full bg-[#059669]" />
              </div>
              <span className="text-xs text-[#64748B]">
                {intermediateCount > 0
                  ? `${intermediateCount} étape${intermediateCount > 1 ? 's' : ''} intermédiaire${intermediateCount > 1 ? 's' : ''}`
                  : 'Trajet direct'}
              </span>
            </div>

            <div className="text-right">
              <p className="font-mono-tabular text-lg font-semibold text-[#0F172A]">
                {formatTime(result.arrivalPoint.passageTime)}
              </p>
              <p className="font-display text-base font-semibold text-[#0F172A]">
                {result.arrivalPoint.city}
              </p>
            </div>
          </div>

          {result.stopCities && result.stopCities.length > 0 ? (
            <p className="text-xs text-[#64748B]">
              Itinéraire complet : {result.stopCities.join(' · ')}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E2E8F0] pt-3.5 text-sm text-[#64748B]">
            <div className="flex items-center gap-2.5">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={driverName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover border border-[#E2E8F0]"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-[#047857]">
                  {getInitials(driverName)}
                </div>
              )}
              <span className="font-medium text-[#0F172A]">{driverName}</span>
            </div>

            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Car className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              {vehicleName}
            </span>

            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>

            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Users className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              {result.availableSeats} place{result.availableSeats > 1 ? 's' : ''} sur ce segment
            </span>
          </div>
          {vehicleQuery.isLoading ? (
            <p className="text-xs text-[#64748B]">Chargement des informations du véhicule…</p>
          ) : vehicleQuery.isError ? (
            <p className="text-xs text-amber-700" role="status">
              Informations du véhicule indisponibles : {vehicleQuery.error.message}
            </p>
          ) : vehicle ? (
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
              <span>Couleur : {vehicle.color}</span>
              <span>Immatriculation : {vehicle.registrationNumber}</span>
              <span>Capacité : {vehicle.capacity} places</span>
            </p>
          ) : null}
          {driverQuery.isLoading ? (
            <p className="text-xs text-[#64748B]">Chargement du profil conducteur…</p>
          ) : driverQuery.isError ? (
            <p className="text-xs text-amber-700" role="status">
              Profil conducteur indisponible : {driverQuery.error.message}
            </p>
          ) : driverQuery.data ? (
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
              <span>Téléphone : {driverQuery.data.phone}</span>
              <span>E-mail : {driverQuery.data.email}</span>
            </p>
          ) : null}
        </div>

        {/* Price & Action */}
        <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-4 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="lg:text-right">
            <p className="font-mono-tabular text-2xl font-bold text-[#0F172A]">
              {formatMad(result.pricePerSeat)}
            </p>
            <p className="text-xs text-[#64748B]">par personne</p>
          </div>

          <Button asChild>
            <Link to={detailUrl}>
              Voir le trajet
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
