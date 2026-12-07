import { describe, expect, it } from 'vitest';
import { CreateTripRequest } from '../../../types/api';
import {
  toCreateTripRequestDto,
  toSearchTripRequestDto,
  toTripSearchResults,
} from '../tripService';

describe('Contrat de création du trajet', () => {
  it('convertit les valeurs du formulaire vers le DTO Spring sans ajouter de champs', () => {
    const request: CreateTripRequest = {
      vehicleId: 12,
      availableSeats: 3,
      departureDate: '2027-01-15T08:00:00',
      stopPoints: [
        {
          city: 'Marrakech',
          stopOrder: 1,
          passageTime: '2027-01-15T08:00:00',
          cumulativePrice: 0,
        },
        {
          city: 'Safi',
          stopOrder: 2,
          passageTime: '2027-01-15T10:00:00',
          cumulativePrice: 70,
        },
      ],
    };

    expect(toCreateTripRequestDto(request)).toEqual({
      departureDate: '2027-01-15T08:00:00',
      proposedSeats: 3,
      vehicleId: 12,
      pointsRequests: [
        {
          city: 'Marrakech',
          passageTime: '2027-01-15T08:00:00',
          priceFromDeparture: 0,
        },
        {
          city: 'Safi',
          passageTime: '2027-01-15T10:00:00',
          priceFromDeparture: 70,
        },
      ],
    });
  });

  it('adapte les paramètres et la réponse de recherche au contrat Spring', () => {
    const params = {
      from: '  Marrakech  ',
      to: 'Safi',
      date: '2027-01-15',
      seats: 2,
    };

    expect(toSearchTripRequestDto(params)).toEqual({
      departureCity: 'Marrakech',
      arrivalCity: 'Safi',
      departureDate: '2027-01-15T00:00:00',
      requiredSeats: 2,
    });

    expect(
      toTripSearchResults(
        [
          {
            id: 8,
            departureDate: '2027-01-15T08:00:00',
            proposedSeats: 3,
            status: 'PUBLIE',
            driverId: 5,
            vehicleId: 12,
            stopPoints: [
              {
                id: 31,
                city: 'Marrakech',
                stopOrder: 0,
                passageTime: '2027-01-15T08:00:00',
                priceFromDeparture: 0,
              },
              {
                id: 32,
                city: 'Youssoufia',
                stopOrder: 1,
                passageTime: '2027-01-15T09:30:00',
                priceFromDeparture: 30,
              },
              {
                id: 33,
                city: 'Safi',
                stopOrder: 2,
                passageTime: '2027-01-15T10:30:00',
                priceFromDeparture: 70,
              },
            ],
          },
        ],
        params,
      ),
    ).toEqual([
      {
        tripId: 8,
        driver: { id: 5 },
        vehicle: { id: 12 },
        departurePoint: {
          id: 31,
          city: 'Marrakech',
          passageTime: '2027-01-15T08:00:00',
        },
        arrivalPoint: {
          id: 33,
          city: 'Safi',
          passageTime: '2027-01-15T10:30:00',
        },
        pricePerSeat: 70,
        availableSeats: 3,
        status: 'PUBLIE',
        stopPointsCount: 3,
        stopCities: ['Marrakech', 'Youssoufia', 'Safi'],
      },
    ]);
  });

  it('normalise les espaces des villes sans modifier le DTO Spring', () => {
    const request: CreateTripRequest = {
      vehicleId: 12,
      availableSeats: 2,
      departureDate: '2027-01-15T08:00:00',
      stopPoints: [
        {
          city: '  Beni   Mellal ',
          stopOrder: 1,
          passageTime: '2027-01-15T08:00:00',
          cumulativePrice: 0,
        },
        {
          city: 'Safi',
          stopOrder: 2,
          passageTime: '2027-01-15T10:00:00',
          cumulativePrice: 40,
        },
      ],
    };

    expect(toCreateTripRequestDto(request).pointsRequests[0].city).toBe('Beni Mellal');
    expect(toSearchTripRequestDto({ from: '  Beni   Mellal ', to: ' Safi ' })).toEqual({
      departureCity: 'Beni Mellal',
      arrivalCity: 'Safi',
    });
  });
});
