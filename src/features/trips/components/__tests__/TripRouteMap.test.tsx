import { render, waitFor } from '@testing-library/react';
import L from 'leaflet';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocationService } from '../../../locations/locationService';
import { StopPoint } from '../../../../types/api';
import { TripRouteMap } from '../TripRouteMap';

const stopPoints: StopPoint[] = [
  {
    id: 1,
    city: 'Marrakech',
    stopOrder: 1,
    passageTime: '2027-01-15T08:00:00',
    cumulativePrice: 0,
  },
  {
    id: 2,
    city: 'Safi',
    stopOrder: 2,
    passageTime: '2027-01-15T10:00:00',
    cumulativePrice: 50,
  },
];

describe('TripRouteMap', () => {
  afterEach(() => vi.restoreAllMocks());

  it('geocodes existing trip stops dynamically and draws the route', async () => {
    const search = vi.spyOn(LocationService, 'search').mockImplementation(async (query) => [
      {
        name: query,
        region: null,
        latitude: query === 'Marrakech' ? 31.63 : 32.3,
        longitude: query === 'Marrakech' ? -7.98 : -9.24,
        sourceId: query,
      },
    ]);
    const drawRoute = vi.spyOn(L, 'polyline');

    render(<TripRouteMap stopPoints={stopPoints} />);

    await waitFor(() => {
      expect(drawRoute).toHaveBeenCalledWith(
        [
          [31.63, -7.98],
          [32.3, -9.24],
        ],
        expect.objectContaining({ color: '#059669' }),
      );
    });
    expect(search).toHaveBeenCalledTimes(2);
    expect(search).toHaveBeenCalledWith('Marrakech', expect.any(AbortSignal));
    expect(search).toHaveBeenCalledWith('Safi', expect.any(AbortSignal));
  });
});
