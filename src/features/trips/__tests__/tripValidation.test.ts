import { describe, expect, it } from 'vitest';
import { buildCreateTripSchema } from '../tripSchemas';

describe('Validation de publication multi-etapes (CreateTripSchema)', () => {
  const schema = buildCreateTripSchema(4);
  const departure = new Date();
  departure.setDate(departure.getDate() + 2);
  departure.setHours(8, 0, 0, 0);
  const middleStop = new Date(departure);
  middleStop.setMinutes(middleStop.getMinutes() + 90);
  const destination = new Date(middleStop);
  destination.setHours(destination.getHours() + 1);
  const localDateTime = (date: Date) =>
    new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

  const validPayload = {
    vehicleId: 10,
    departureDate: localDateTime(departure),
    availableSeats: 3,
    stopPoints: [
      { city: 'Marrakech', stopOrder: 1, passageTime: localDateTime(departure), cumulativePrice: 0 },
      { city: 'Youssoufia', stopOrder: 2, passageTime: localDateTime(middleStop), cumulativePrice: 30 },
      { city: 'Safi', stopOrder: 3, passageTime: localDateTime(destination), cumulativePrice: 50 },
    ],
  };

  it('accepte un trajet multi-etapes valide', () => {
    const result = schema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it('refuse moins de deux points d arret', () => {
    const result = schema.safeParse({
      ...validPayload,
      stopPoints: [validPayload.stopPoints[0]],
    });
    expect(result.success).toBe(false);
  });

  it('refuse des villes dupliquees', () => {
    const result = schema.safeParse({
      ...validPayload,
      stopPoints: [
        validPayload.stopPoints[0],
        { city: 'marrakech', stopOrder: 2, passageTime: localDateTime(middleStop), cumulativePrice: 30 },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('refuse un premier prix different de zero et des prix non croissants', () => {
    const badFirst = schema.safeParse({
      ...validPayload,
      stopPoints: [
        { city: 'Marrakech', stopOrder: 1, passageTime: localDateTime(departure), cumulativePrice: 10 },
        { city: 'Safi', stopOrder: 2, passageTime: localDateTime(destination), cumulativePrice: 50 },
      ],
    });
    expect(badFirst.success).toBe(false);

    const nonIncreasingPrice = schema.safeParse({
      ...validPayload,
      stopPoints: [
        validPayload.stopPoints[0],
        { city: 'Youssoufia', stopOrder: 2, passageTime: localDateTime(middleStop), cumulativePrice: 50 },
        { city: 'Safi', stopOrder: 3, passageTime: localDateTime(destination), cumulativePrice: 40 },
      ],
    });
    expect(nonIncreasingPrice.success).toBe(false);
  });

  it('refuse un nombre de places superieur a la capacite du vehicule', () => {
    const result = schema.safeParse({
      ...validPayload,
      availableSeats: 5,
    });
    expect(result.success).toBe(false);
  });

  it('refuse des heures de passage non croissantes', () => {
    const result = schema.safeParse({
      ...validPayload,
      stopPoints: [
        validPayload.stopPoints[0],
        { city: 'Safi', stopOrder: 2, passageTime: localDateTime(new Date(departure.getTime() - 30 * 60_000)), cumulativePrice: 40 },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('refuse un point de départ avant la date du trajet', () => {
    const invalidDeparture = new Date(departure.getTime() - 60_000);
    const result = schema.safeParse({
      ...validPayload,
      stopPoints: [
        {
          ...validPayload.stopPoints[0],
          passageTime: localDateTime(invalidDeparture),
        },
        ...validPayload.stopPoints.slice(1),
      ],
    });
    expect(result.success).toBe(false);
  });
});
