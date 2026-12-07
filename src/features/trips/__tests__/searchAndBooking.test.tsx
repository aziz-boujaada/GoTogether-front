import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../../auth/AuthContext';
import { AuthService } from '../../auth/authService';
import { setAccessToken, HttpApiError } from '../../../lib/axios';
import { SearchPage } from '../../../pages/SearchPage';
import { BookingPanel } from '../components/BookingPanel';
import { TripService } from '../tripService';
import { ReservationService } from '../../reservations/reservationService';
import { VehicleService } from '../../vehicles/vehicleService';
import { Trip } from '../../../types/api';

const sampleTrip: Trip = {
  id: 20,
  driverId: 1,
  vehicleId: 10,
  availableSeats: 3,
  departureDate: '2026-12-20T08:00:00',
  status: 'PUBLIE',
  stopPoints: [
    { id: 101, city: 'Marrakech', stopOrder: 1, passageTime: '2026-12-20T08:00:00', cumulativePrice: 0 },
    { id: 102, city: 'Youssoufia', stopOrder: 2, passageTime: '2026-12-20T09:30:00', cumulativePrice: 30 },
    { id: 103, city: 'Safi', stopOrder: 3, passageTime: '2026-12-20T10:30:00', cumulativePrice: 50 },
    { id: 104, city: 'Essaouira', stopOrder: 4, passageTime: '2026-12-20T12:00:00', cumulativePrice: 80 },
  ],
  segmentAvailability: {
    '101-102': 3,
    '101-103': 2,
    '101-104': 2,
    '102-103': 2,
    '102-104': 2,
    '103-104': 3,
  },
};

function renderWithQuery(ui: React.ReactElement, initialEntry = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AuthProvider>{ui}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Recherche multi-etapes et reservation de segment', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setAccessToken(null);
  });

  it('affiche les trajets retournes par TripService.search', async () => {
    vi.spyOn(TripService, 'search').mockResolvedValue([
      {
        tripId: 20,
        driver: { id: 1, name: 'Ahmed Alami' },
        vehicle: { id: 10, brand: 'Dacia', model: 'Logan' },
        departurePoint: { id: 102, city: 'Youssoufia', passageTime: '2026-12-20T09:30:00' },
        arrivalPoint: { id: 104, city: 'Essaouira', passageTime: '2026-12-20T12:00:00' },
        pricePerSeat: 50,
        availableSeats: 2,
        status: 'PUBLIE',
      },
    ]);
    vi.spyOn(TripService, 'getDriverProfile').mockResolvedValue({
      id: 1,
      name: 'Ahmed Alami',
      email: 'ahmed@example.com',
      phone: '0612345678',
    });
    vi.spyOn(VehicleService, 'getById').mockResolvedValue({
      id: 10,
      brand: 'Dacia',
      model: 'Logan',
      registrationNumber: '12345-A-6',
      color: 'Blanc',
      capacity: 4,
      driverId: 1,
    });

    renderWithQuery(<SearchPage />, '/search?from=Youssoufia&to=Essaouira&seats=1');

    expect(await screen.findByText('Ahmed Alami')).toBeInTheDocument();
    expect(await screen.findByText('Téléphone : 0612345678')).toBeInTheDocument();
    expect(screen.getByText('E-mail : ahmed@example.com')).toBeInTheDocument();
    expect(await screen.findByText('Couleur : Blanc')).toBeInTheDocument();
    expect(screen.getByText('Immatriculation : 12345-A-6')).toBeInTheDocument();
    expect(screen.getByText('Capacité : 4 places')).toBeInTheDocument();
    expect(screen.getByText('50 MAD')).toBeInTheDocument();
    expect(screen.getByText(/2 places sur ce segment/i)).toBeInTheDocument();
  });

  it('calcule le prix indicatif du segment et gere le conflit 409 lors d une reservation concurrente', async () => {
    vi.spyOn(AuthService, 'login').mockResolvedValue({
      accessToken: 'jwt',
      tokenType: 'Bearer',
      user: { id: 2, name: 'Sara Alami', role: 'PASSENGER' },
    });
    vi.spyOn(AuthService, 'me').mockResolvedValue({
      id: 2,
      name: 'Sara Alami',
      email: 'sara@gotogether.ma',
      phone: '0623456789',
      role: 'PASSENGER',
      active: true,
    });

    const createResSpy = vi
      .spyOn(ReservationService, 'create')
      .mockRejectedValue(
        new HttpApiError(409, 'Places insuffisantes sur le segment selectionne'),
      );

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function TestBookingHarness() {
      const { login, isAuthenticated } = useAuth();
      return (
        <div>
          {!isAuthenticated ? (
            <button
              onClick={() => void login({ email: 'sara@gotogether.ma', password: 'Password123!' })}
            >
              Simuler connexion passager
            </button>
          ) : null}
          <BookingPanel trip={sampleTrip} initialFromId={102} initialToId={104} initialSeats={2} />
        </div>
      );
    }

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AuthProvider>
            <TestBookingHarness />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText('50 MAD')).toBeInTheDocument();
    expect(screen.getByText('100 MAD')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /simuler connexion passager/i }));
    const bookBtn = await screen.findByRole('button', { name: /réserver \(100 MAD\)/i });
    fireEvent.click(bookBtn);

    await waitFor(() => {
      expect(createResSpy).toHaveBeenCalledWith({
        passengerId: 2,
        tripId: 20,
        departurePointId: 102,
        arrivalPointId: 104,
        numberOfSeats: 2,
      });
    });

    expect(
      await screen.findByText(/places insuffisantes sur le segment selectionne/i),
    ).toBeInTheDocument();
  });
});
