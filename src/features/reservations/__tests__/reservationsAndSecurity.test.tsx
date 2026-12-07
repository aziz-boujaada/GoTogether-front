import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { AuthProvider, useAuth } from '../../auth/AuthContext';
import { ProtectedRoute } from '../../../routes/ProtectedRoute';
import { RoleRoute } from '../../../routes/RoleRoute';
import { canCancelReservation24h } from '../../../lib/formatters';
import { normalizeApiError } from '../../../lib/axios';
import { PassengerReservationsPage } from '../../passenger/PassengerReservationsPage';
import { ReservationService } from '../../reservations/reservationService';
import { AuthService } from '../../auth/authService';

describe('Annulation 24h, protection des routes et gestion des erreurs API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('applique correctement la regle des 24 heures avant le depart', () => {
    const in48Hours = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const in10Hours = new Date(Date.now() + 10 * 3600 * 1000).toISOString();

    expect(canCancelReservation24h(in48Hours)).toBe(true);
    expect(canCancelReservation24h(in10Hours)).toBe(false);
  });

  it('affiche le dialogue de confirmation et annule la reservation via API', async () => {
    const in72Hours = new Date(Date.now() + 72 * 3600 * 1000).toISOString();

    vi.spyOn(ReservationService, 'list').mockResolvedValue([
      {
        id: 30,
        tripId: 20,
        passengerId: 2,
        departurePoint: { id: 102, city: 'Youssoufia', passageTime: in72Hours },
        arrivalPoint: { id: 104, city: 'Essaouira' },
        numberOfSeats: 2,
        totalPrice: 100,
        status: 'CONFIRMEE',
        tripStatus: 'PUBLIE',
      },
    ]);

    const cancelSpy = vi.spyOn(ReservationService, 'cancel').mockResolvedValue({
      id: 30,
      tripId: 20,
      passengerId: 2,
      departurePoint: { id: 102, city: 'Youssoufia' },
      arrivalPoint: { id: 104, city: 'Essaouira' },
      numberOfSeats: 2,
      totalPrice: 100,
      status: 'ANNULEE',
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.spyOn(AuthService, 'login').mockResolvedValue({
      accessToken: 'jwt',
      tokenType: 'Bearer',
      user: { id: 2, name: 'Sara', role: 'PASSENGER' },
    });
    vi.spyOn(AuthService, 'me').mockResolvedValue({
      id: 2,
      name: 'Sara',
      email: 'sara@gotogether.ma',
      phone: '0623456789',
      role: 'PASSENGER',
      active: true,
    });

    function Harness() {
      const { login, isAuthenticated } = useAuth();
      return isAuthenticated ? (
        <PassengerReservationsPage />
      ) : (
        <button onClick={() => void login({ email: 'sara@gotogether.ma', password: 'Password123!' })}>
          Connecter
        </button>
      );
    }

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AuthProvider>
            <Harness />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /connecter/i }));
    const cancelBtn = await screen.findByRole('button', { name: /^annuler$/i });
    fireEvent.click(cancelBtn);

    expect(screen.getByText(/annuler cette réservation \?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /oui, annuler/i }));

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith(30);
    });
  });

  it('redirige un utilisateur non connecte vers /login via ProtectedRoute', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/driver/dashboard']}>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<div>Page Login</div>} />
              <Route element={<ProtectedRoute />}>
                <Route element={<RoleRoute allowedRoles={['DRIVER']} />}>
                  <Route path="/driver/dashboard" element={<div>Driver Space</div>} />
                </Route>
              </Route>
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText('Page Login')).toBeInTheDocument();
  });

  it('normalise les erreurs HTTP 400, 403, 404, 409, 500 et timeout', () => {
    const makeAxiosError = (status: number, message: string) =>
      new AxiosError(
        message,
        String(status),
        undefined,
        undefined,
        {
          status,
          statusText: 'Error',
          headers: new AxiosHeaders(),
          config: { headers: new AxiosHeaders() },
          data: { status, message },
        },
      );

    expect(normalizeApiError(makeAxiosError(400, 'Validation failed')).status).toBe(400);
    expect(normalizeApiError(makeAxiosError(403, 'Access denied')).status).toBe(403);
    expect(normalizeApiError(makeAxiosError(404, 'Not found')).status).toBe(404);
    expect(normalizeApiError(makeAxiosError(409, 'Conflict')).status).toBe(409);
    expect(normalizeApiError(makeAxiosError(500, 'Server error')).status).toBe(500);

    const timeoutErr = new AxiosError('timeout', 'ECONNABORTED');
    expect(normalizeApiError(timeoutErr).status).toBe(408);
  });
});
