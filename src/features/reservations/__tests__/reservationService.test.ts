import { AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../../lib/axios';
import { TripService } from '../../trips/tripService';
import {
  ReservationService,
  adminReservationsPath,
  driverReservationsPath,
  passengerReservationsPath,
} from '../reservationService';

describe('Contrat de lecture des réservations passager', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('utilise la route passager et associe les étapes du trajet aux réservations', async () => {
    const response = {
      data: [
        {
          id: 41,
          numberOfSeats: 2,
          totalPrice: 100,
          reservationDate: '2026-12-01T10:00:00',
          status: 'CONFIRMEE',
          passengerId: 7,
          tripId: 14,
          departurePointId: 17,
          arrivalPointId: 19,
        },
      ],
    } as AxiosResponse;
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue(response);
    vi.spyOn(TripService, 'getById').mockResolvedValue({
      id: 14,
      driverId: 9,
      vehicleId: 5,
      availableSeats: 3,
      departureDate: '2026-12-20T08:00:00',
      status: 'PUBLIE',
      stopPoints: [
        {
          id: 17,
          city: 'Marrakech',
          stopOrder: 0,
          passageTime: '2026-12-20T08:00:00',
          cumulativePrice: 0,
        },
        {
          id: 19,
          city: 'Safi',
          stopOrder: 2,
          passageTime: '2026-12-20T10:00:00',
          cumulativePrice: 100,
        },
      ],
    });

    await expect(ReservationService.list({ passengerId: 7 })).resolves.toEqual([
      {
        id: 41,
        tripId: 14,
        passengerId: 7,
        departurePoint: {
          id: 17,
          city: 'Marrakech',
          stopOrder: 0,
          passageTime: '2026-12-20T08:00:00',
          cumulativePrice: 0,
        },
        arrivalPoint: {
          id: 19,
          city: 'Safi',
          stopOrder: 2,
          passageTime: '2026-12-20T10:00:00',
          cumulativePrice: 100,
        },
        numberOfSeats: 2,
        totalPrice: 100,
        status: 'CONFIRMEE',
        createdAt: '2026-12-01T10:00:00',
        tripDepartureDate: '2026-12-20T08:00:00',
        tripStatus: 'PUBLIE',
      },
    ]);

    expect(passengerReservationsPath(7)).toBe('/reservations/passenger/7');
    expect(getSpy).toHaveBeenCalledWith('/reservations/passenger/7');
  });

  it('rejette une requête sans identifiant passager', async () => {
    await expect(ReservationService.list()).rejects.toMatchObject({
      status: 400,
      message: 'Identifiant du passager requis pour charger les réservations.',
    });
  });

  it('utilise la route sécurisée du conducteur connecté', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] } as AxiosResponse);

    await expect(ReservationService.list({ driverId: 9 })).resolves.toEqual([]);

    expect(driverReservationsPath()).toBe('/reservations/driver');
    expect(getSpy).toHaveBeenCalledWith('/reservations/driver');
  });

  it('utilise la route réservée à l’administration', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] } as AxiosResponse);

    await expect(ReservationService.list({ admin: true })).resolves.toEqual([]);

    expect(adminReservationsPath()).toBe('/reservations/admin');
    expect(getSpy).toHaveBeenCalledWith('/reservations/admin');
  });
});
