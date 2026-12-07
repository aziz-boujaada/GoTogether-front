import { apiClient, HttpApiError } from '../../lib/axios';
import { TripService } from '../trips/tripService';
import { CreateReservationRequest, Reservation, ReservationStatus } from '../../types/api';

interface ReservationResponseDto {
  id: number;
  numberOfSeats: number;
  totalPrice: number;
  reservationDate: string;
  status: ReservationStatus;
  passengerId: number;
  tripId: number;
  departurePointId: number;
  arrivalPointId: number;
}

export interface ListReservationsParams {
  passengerId?: number;
  driverId?: number;
  admin?: boolean;
  status?: ReservationStatus;
}

export function passengerReservationsPath(passengerId: number): string {
  return `/reservations/passenger/${passengerId}`;
}

export function driverReservationsPath(): string {
  return '/reservations/driver';
}

export function adminReservationsPath(): string {
  return '/reservations/admin';
}

function isReservationResponseDto(value: unknown): value is ReservationResponseDto {
  if (typeof value !== 'object' || value === null) return false;
  const dto = value as Record<string, unknown>;
  return (
    typeof dto.id === 'number' &&
    typeof dto.numberOfSeats === 'number' &&
    typeof dto.totalPrice === 'number' &&
    typeof dto.reservationDate === 'string' &&
    (dto.status === 'CONFIRMEE' || dto.status === 'ANNULEE') &&
    typeof dto.passengerId === 'number' &&
    typeof dto.tripId === 'number' &&
    typeof dto.departurePointId === 'number' &&
    typeof dto.arrivalPointId === 'number'
  );
}

async function toReservation(dto: ReservationResponseDto): Promise<Reservation> {
  const trip = await TripService.getById(dto.tripId);
  const departurePoint = trip.stopPoints?.find((point) => point.id === dto.departurePointId);
  const arrivalPoint = trip.stopPoints?.find((point) => point.id === dto.arrivalPointId);

  if (!departurePoint || !arrivalPoint) {
    throw new HttpApiError(
      502,
      'Le serveur a renvoyé une réservation avec des étapes de trajet introuvables.',
    );
  }

  return {
    id: dto.id,
    tripId: dto.tripId,
    passengerId: dto.passengerId,
    departurePoint,
    arrivalPoint,
    numberOfSeats: dto.numberOfSeats,
    totalPrice: dto.totalPrice,
    status: dto.status,
    createdAt: dto.reservationDate,
    tripDepartureDate: trip.departureDate,
    tripStatus: trip.status,
  };
}

async function mapListResponse(data: unknown): Promise<Reservation[]> {
  if (data == null) return [];
  if (!Array.isArray(data) || !data.every(isReservationResponseDto)) {
    throw new HttpApiError(502, 'Le serveur a renvoyé des réservations dans un format inattendu.');
  }

  return Promise.all(data.map(toReservation));
}

export const ReservationService = {
  async list(params: ListReservationsParams = {}): Promise<Reservation[]> {
    const scopes = [params.passengerId !== undefined, params.driverId !== undefined, params.admin === true]
      .filter(Boolean).length;
    if (scopes === 0) {
      throw new HttpApiError(400, 'Identifiant du passager requis pour charger les réservations.');
    }
    if (scopes > 1) {
      throw new HttpApiError(400, 'Un seul périmètre autorisé est requis pour charger les réservations.');
    }

    if (params.admin) {
      const { data } = await apiClient.get<unknown>(adminReservationsPath());
      return mapListResponse(data);
    }

    if (params.driverId !== undefined) {
      if (!Number.isInteger(params.driverId) || params.driverId <= 0) {
        throw new HttpApiError(400, 'Identifiant du conducteur invalide.');
      }

      const { data } = await apiClient.get<unknown>(driverReservationsPath());
      return mapListResponse(data);
    }

    const passengerId = params.passengerId;
    if (passengerId === undefined || !Number.isInteger(passengerId) || passengerId <= 0) {
      throw new HttpApiError(400, 'Identifiant du passager requis pour charger les réservations.');
    }

    const { data } = await apiClient.get<unknown>(passengerReservationsPath(passengerId));
    return mapListResponse(data);
  },

  async getById(id: number): Promise<Reservation> {
    const { data } = await apiClient.get<Reservation>(`/reservations/${id}`);
    return data;
  },

  async create(payload: CreateReservationRequest): Promise<Reservation> {
    const { data } = await apiClient.post<Reservation>('/reservations', payload);
    return data;
  },

  async cancel(id: number): Promise<Reservation> {
    const { data } = await apiClient.patch<Reservation>(`/reservations/${id}/cancel`);
    return data;
  },
};
