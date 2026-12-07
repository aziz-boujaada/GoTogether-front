import { apiClient, HttpApiError } from '../../lib/axios';
import {
  CreateTripRequest,
  DriverProfile,
  SpringPage,
  Trip,
  TripSearchParams,
  TripSearchResult,
  TripStatus,
} from '../../types/api';
import { normalizeLocationName } from '../locations/locationService';

interface TripResponseDto {
  id: number;
  departureDate: string;
  proposedSeats: number;
  status: TripStatus;
  driverId: number;
  vehicleId: number;
  stopPoints?: Array<{
    id: number;
    city: string;
    stopOrder: number;
    passageTime: string;
    priceFromDeparture: number;
  }> | null;
}

interface CreateTripRequestDto {
  departureDate: string;
  proposedSeats: number;
  vehicleId: number;
  pointsRequests: Array<{
    city: string;
    passageTime: string;
    priceFromDeparture: number;
  }>;
}

interface SearchTripRequestDto {
  departureCity: string;
  arrivalCity: string;
  departureDate?: string;
  requiredSeats?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isTripResponseDto(value: unknown): value is TripResponseDto {
  if (!isRecord(value)) return false;
  const validStatus = ['PUBLIE', 'COMPLET', 'TERMINE', 'ANNULE'].includes(String(value.status));
  const validStopPoints =
    value.stopPoints == null ||
    (Array.isArray(value.stopPoints) &&
      value.stopPoints.every(
        (point) =>
          isRecord(point) &&
          typeof point.id === 'number' &&
          typeof point.city === 'string' &&
          typeof point.stopOrder === 'number' &&
          typeof point.passageTime === 'string' &&
          typeof point.priceFromDeparture === 'number',
      ));

  return (
    typeof value.id === 'number' &&
    typeof value.departureDate === 'string' &&
    typeof value.proposedSeats === 'number' &&
    validStatus &&
    typeof value.driverId === 'number' &&
    typeof value.vehicleId === 'number' &&
    validStopPoints
  );
}

function readTripResponse(data: unknown): TripResponseDto {
  if (!isTripResponseDto(data)) {
    throw new HttpApiError(502, 'Le serveur a renvoyé un trajet dans un format inattendu.');
  }
  return data;
}

function readTripList(data: unknown): TripResponseDto[] {
  if (data == null) return [];
  if (!Array.isArray(data) || !data.every(isTripResponseDto)) {
    throw new HttpApiError(502, 'Le serveur a renvoyé une liste de trajets dans un format inattendu.');
  }
  return data;
}

export interface ListTripsParams {
  driverId?: number;
  status?: TripStatus;
  page?: number;
  size?: number;
}

export function toCreateTripRequestDto(payload: CreateTripRequest): CreateTripRequestDto {
  return {
    departureDate: payload.departureDate,
    proposedSeats: payload.availableSeats,
    vehicleId: payload.vehicleId,
    pointsRequests: payload.stopPoints.map(({ city, passageTime, cumulativePrice }) => ({
      city: normalizeLocationName(city),
      passageTime,
      priceFromDeparture: cumulativePrice,
    })),
  };
}

export function toSearchTripRequestDto(params: TripSearchParams): SearchTripRequestDto {
  return {
    departureCity: normalizeLocationName(params.from),
    arrivalCity: normalizeLocationName(params.to),
    ...(params.date ? { departureDate: `${params.date}T00:00:00` } : {}),
    ...(params.seats ? { requiredSeats: params.seats } : {}),
  };
}

function fromTripResponseDto(dto: TripResponseDto): Trip {
  return {
    id: dto.id,
    driverId: dto.driverId,
    vehicleId: dto.vehicleId,
    availableSeats: dto.proposedSeats,
    departureDate: dto.departureDate,
    status: dto.status,
    stopPoints: (dto.stopPoints ?? []).map((point) => ({
      id: point.id,
      city: point.city,
      stopOrder: point.stopOrder,
      passageTime: point.passageTime,
      cumulativePrice: point.priceFromDeparture,
    })),
  };
}

export function toTripSearchResults(
  trips: TripResponseDto[],
  params: TripSearchParams,
): TripSearchResult[] {
  const normalizeCity = (city: string) => normalizeLocationName(city).toLowerCase();
  const departureCity = normalizeCity(params.from);
  const arrivalCity = normalizeCity(params.to);

  return trips.flatMap((trip) => {
    const stopPoints = trip.stopPoints ?? [];
    const departurePoint = stopPoints.find((point) => normalizeCity(point.city) === departureCity);
    const arrivalPoint = stopPoints.find(
      (point) =>
        normalizeCity(point.city) === arrivalCity &&
        departurePoint !== undefined &&
        point.stopOrder > departurePoint.stopOrder,
    );

    if (!departurePoint || !arrivalPoint) return [];

    return [
      {
        tripId: trip.id,
        driver: { id: trip.driverId },
        vehicle: { id: trip.vehicleId },
        departurePoint: {
          id: departurePoint.id,
          city: departurePoint.city,
          passageTime: departurePoint.passageTime,
        },
        arrivalPoint: {
          id: arrivalPoint.id,
          city: arrivalPoint.city,
          passageTime: arrivalPoint.passageTime,
        },
        pricePerSeat: arrivalPoint.priceFromDeparture - departurePoint.priceFromDeparture,
        availableSeats: trip.proposedSeats,
        status: trip.status,
        stopPointsCount: stopPoints.length,
        stopCities: stopPoints.map((point) => point.city),
      },
    ];
  });
}

function toSpringPage<T>(items: T[], page = 0, size = items.length || 1): SpringPage<T> {
  const safePage = Math.max(0, page);
  const safeSize = Math.max(1, size);
  const start = safePage * safeSize;
  return {
    content: items.slice(start, start + safeSize),
    totalElements: items.length,
    totalPages: Math.ceil(items.length / safeSize),
    number: safePage,
    size: safeSize,
  };
}

export const TripService = {
  async getDriverProfile(tripId: number): Promise<DriverProfile> {
    const { data } = await apiClient.get<unknown>(`/trips/${tripId}/driver`);
    if (
      !isRecord(data) ||
      typeof data.id !== 'number' ||
      typeof data.name !== 'string' ||
      typeof data.email !== 'string' ||
      typeof data.phone !== 'string'
    ) {
      throw new HttpApiError(502, 'Le serveur a renvoyé un profil conducteur dans un format inattendu.');
    }
    return {
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
    };
  },

  async search(params: TripSearchParams): Promise<TripSearchResult[]> {
    const { data } = await apiClient.get<unknown>('/trips/search', {
      params: toSearchTripRequestDto(params),
    });
    return toTripSearchResults(readTripList(data), params);
  },

  async list(params: ListTripsParams = {}): Promise<SpringPage<Trip>> {
    const { data } = await apiClient.get<unknown>('/trips', { params });
    const trips = readTripList(data).map(fromTripResponseDto).filter((trip) => {
      if (params.driverId !== undefined && trip.driverId !== params.driverId) return false;
      if (params.status !== undefined && trip.status !== params.status) return false;
      return true;
    });
    return toSpringPage(trips, params.page, params.size);
  },

  async getById(id: number): Promise<Trip> {
    const { data } = await apiClient.get<unknown>(`/trips/${id}`);
    return fromTripResponseDto(readTripResponse(data));
  },

  async create(payload: CreateTripRequest): Promise<Trip> {
    const { data } = await apiClient.post<unknown>(
      '/trips',
      toCreateTripRequestDto(payload),
    );
    return fromTripResponseDto(readTripResponse(data));
  },

  async update(id: number, payload: CreateTripRequest): Promise<Trip> {
    const { data } = await apiClient.put<unknown>(
      `/trips/${id}`,
      toCreateTripRequestDto(payload),
    );
    return fromTripResponseDto(readTripResponse(data));
  },

  async cancel(id: number): Promise<{ id: number; status: TripStatus }> {
    const { data } = await apiClient.patch<{ id: number; status: TripStatus }>(`/trips/${id}/cancel`);
    return data;
  },

  async complete(id: number): Promise<{ id: number; status: TripStatus }> {
    const { data } = await apiClient.patch<{ id: number; status: TripStatus }>(
      `/trips/${id}/complete`,
    );
    return data;
  },
};
