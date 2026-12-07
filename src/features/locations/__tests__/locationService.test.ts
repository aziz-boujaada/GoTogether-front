import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient, HttpApiError } from '../../../lib/axios';
import { LocationService } from '../locationService';

const location = {
  name: 'Casablanca',
  region: 'Casablanca-Settat',
  latitude: 33.5945,
  longitude: -7.62,
  sourceId: 'R:4072985',
};

describe('LocationService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('does not request Photon-backed results until the query has three characters', async () => {
    const get = vi.spyOn(apiClient, 'get');

    await expect(LocationService.search('Ra')).resolves.toEqual([]);

    expect(get).not.toHaveBeenCalled();
  });

  it('normalizes the query and forwards cancellation to the backend request', async () => {
    const controller = new AbortController();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [location] });

    await expect(LocationService.search('  Casa   blanca ', controller.signal)).resolves.toEqual([
      location,
    ]);

    expect(get).toHaveBeenCalledWith('/locations/search', {
      params: { q: 'Casa blanca' },
      signal: controller.signal,
    });
  });

  it('treats an undefined response as empty and rejects malformed response data', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: undefined });
    await expect(LocationService.search('Rabat')).resolves.toEqual([]);

    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: [{ name: 'Rabat' }] });
    await expect(LocationService.search('Rabat')).rejects.toBeInstanceOf(HttpApiError);
  });
});
