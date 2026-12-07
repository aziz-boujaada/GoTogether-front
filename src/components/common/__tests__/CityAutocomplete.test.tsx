import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocationService } from '../../../features/locations/locationService';
import { HttpApiError } from '../../../lib/axios';
import { CityAutocomplete } from '../CityAutocomplete';

const casablanca = {
  name: 'Casablanca',
  region: 'Casablanca-Settat',
  latitude: 33.5945,
  longitude: -7.62,
  sourceId: 'R:4072985',
};

function ControlledCityAutocomplete({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('Casa');
  return (
    <CityAutocomplete
      value={value}
      onChange={(nextValue) => {
        setValue(nextValue);
        onChange(nextValue);
      }}
    />
  );
}

describe('CityAutocomplete', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('debounces location search and selects suggestions with the keyboard', async () => {
    vi.useFakeTimers();
    const search = vi.spyOn(LocationService, 'search').mockResolvedValue([casablanca]);
    const onChange = vi.fn();
    render(<ControlledCityAutocomplete onChange={onChange} />);
    const input = screen.getByRole('combobox');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(399);
    });
    expect(search).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(search).toHaveBeenCalledWith('Casa', expect.any(AbortSignal));
    expect(screen.getByRole('option', { name: /Casablanca, Casablanca-Settat/ })).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('Casablanca');
  });

  it('cancels the previous request when the query changes', async () => {
    vi.useFakeTimers();
    let firstSignal: AbortSignal | undefined;
    vi.spyOn(LocationService, 'search').mockImplementation((_query, signal) => {
      firstSignal = signal;
      return new Promise(() => {});
    });
    const onChange = vi.fn();
    render(<ControlledCityAutocomplete onChange={onChange} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(firstSignal?.aborted).toBe(false);

    await act(async () => {
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Casab' } });
    });
    expect(firstSignal?.aborted).toBe(true);
  });

  it('shows empty and error responses instead of silently hiding them', async () => {
    vi.useFakeTimers();
    const search = vi.spyOn(LocationService, 'search').mockResolvedValueOnce([]);
    const onChange = vi.fn();
    const { rerender } = render(<CityAutocomplete value="Unknown" onChange={onChange} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(search).toHaveBeenCalled();
    expect(screen.getByText('Aucun lieu trouvé.')).toBeInTheDocument();

    search.mockRejectedValueOnce(new HttpApiError(503, 'Le service de recherche est indisponible.'));
    rerender(<CityAutocomplete value="Unknown place" onChange={onChange} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le service de recherche est indisponible.',
    );
    expect(screen.getByText('© OpenStreetMap contributors')).toBeInTheDocument();
  });
});
