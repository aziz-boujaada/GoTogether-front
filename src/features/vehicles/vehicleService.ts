import { apiClient, HttpApiError } from '../../lib/axios';
import { Vehicle, VehicleRequest } from '../../types/api';

interface VehicleResponseDto {
  id: number;
  marque: string;
  modele: string;
  immatriculation: string;
  couleur: string;
  capacite: number;
  driver: { id: number };
}

function isVehicleResponseDto(value: unknown): value is VehicleResponseDto {
  if (typeof value !== 'object' || value === null) return false;
  const dto = value as Record<string, unknown>;
  const driver = dto.driver;
  return (
    typeof dto.id === 'number' &&
    typeof dto.marque === 'string' &&
    typeof dto.modele === 'string' &&
    typeof dto.immatriculation === 'string' &&
    typeof dto.couleur === 'string' &&
    typeof dto.capacite === 'number' &&
    typeof driver === 'object' &&
    driver !== null &&
    'id' in driver &&
    typeof driver.id === 'number'
  );
}

function readVehicleResponse(data: unknown): VehicleResponseDto {
  if (!isVehicleResponseDto(data)) {
    throw new HttpApiError(502, 'Le serveur a renvoyé un véhicule dans un format inattendu.');
  }
  return data;
}

function readVehicleList(data: unknown): VehicleResponseDto[] {
  if (data == null) return [];
  if (!Array.isArray(data) || !data.every(isVehicleResponseDto)) {
    throw new HttpApiError(502, 'Le serveur a renvoyé une liste de véhicules dans un format inattendu.');
  }
  return data;
}

function fromVehicleResponseDto(dto: VehicleResponseDto): Vehicle {
  return {
    id: dto.id,
    brand: dto.marque,
    model: dto.modele,
    registrationNumber: dto.immatriculation,
    color: dto.couleur,
    capacity: dto.capacite,
    driverId: dto.driver.id,
  };
}

function toVehicleRequestDto(payload: VehicleRequest) {
  return {
    driverId: payload.driverId,
    marque: payload.brand,
    modele: payload.model,
    immatriculation: payload.registrationNumber,
    couleur: payload.color,
    capacite: payload.capacity,
  };
}

export const VehicleService = {
  async list(driverId?: number): Promise<Vehicle[]> {
    const { data } = await apiClient.get<unknown>('/vehicles', {
      params: driverId ? { driverId } : undefined,
    });
    return readVehicleList(data)
      .map(fromVehicleResponseDto)
      .filter((vehicle) => driverId === undefined || vehicle.driverId === driverId);
  },

  async getById(id: number): Promise<Vehicle> {
    const { data } = await apiClient.get<unknown>(`/vehicles/${id}`);
    return fromVehicleResponseDto(readVehicleResponse(data));
  },

  async create(payload: VehicleRequest): Promise<Vehicle> {
    const { data } = await apiClient.post<unknown>(
      '/vehicles',
      toVehicleRequestDto(payload),
    );
    return fromVehicleResponseDto(readVehicleResponse(data));
  },

  async update(id: number, payload: VehicleRequest): Promise<Vehicle> {
    const { data } = await apiClient.put<unknown>(
      `/vehicles/${id}`,
      toVehicleRequestDto(payload),
    );
    return fromVehicleResponseDto(readVehicleResponse(data));
  },

  async remove(id: number): Promise<void> {
    await apiClient.delete(`/vehicles/${id}`);
  },
};
