import { HttpApiError, apiClient } from '../../lib/axios';
import { LocationSuggestion } from '../../types/api';

export function normalizeLocationName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function isLocationSuggestion(value: unknown): value is LocationSuggestion {
  if (typeof value !== 'object' || value === null) return false;
  const location = value as Record<string, unknown>;
  return (
    typeof location.name === 'string' &&
    (typeof location.region === 'string' || location.region === null) &&
    typeof location.latitude === 'number' &&
    Number.isFinite(location.latitude) &&
    typeof location.longitude === 'number' &&
    Number.isFinite(location.longitude) &&
    typeof location.sourceId === 'string'
  );
}

export const LocationService = {
  async search(query: string, signal?: AbortSignal): Promise<LocationSuggestion[]> {
    const normalizedQuery = normalizeLocationName(query);
    if (normalizedQuery.length < 3) return [];

    const { data } = await apiClient.get<unknown>('/locations/search', {
      params: { q: normalizedQuery },
      signal,
    });
    if (data == null) return [];
    if (!Array.isArray(data) || !data.every(isLocationSuggestion)) {
      throw new HttpApiError(502, 'Le serveur a renvoyé des lieux dans un format inattendu.');
    }
    return data;
  },
};
