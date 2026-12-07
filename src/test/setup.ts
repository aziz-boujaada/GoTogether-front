import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// Mock Leaflet in jsdom where canvas/layout dimensions are unavailable
vi.mock('leaflet', () => ({
  default: {
    map: () => ({
      remove: vi.fn(),
      fitBounds: vi.fn(),
      setView: vi.fn(),
    }),
    tileLayer: () => ({ addTo: vi.fn() }),
    polyline: () => ({ addTo: vi.fn() }),
    circleMarker: () => {
      const marker = { addTo: vi.fn(), bindPopup: vi.fn() };
      marker.addTo.mockReturnValue(marker);
      return marker;
    },
    latLngBounds: () => ({}),
  },
}));
