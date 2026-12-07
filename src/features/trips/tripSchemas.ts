import { z } from 'zod';

function normalizeCity(city: string): string {
  return city
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export const stopPointSchema = z.object({
  city: z.string().trim().min(2, 'Ville requise'),
  stopOrder: z.number().int().min(1),
  passageTime: z.string().min(1, 'Heure de passage requise'),
  cumulativePrice: z.number().min(0, 'Le prix doit être positif ou nul'),
});

export function buildCreateTripSchema(maxVehicleCapacity?: number) {
  return z
    .object({
      vehicleId: z.number().int().positive('Veuillez sélectionner un véhicule'),
      departureDate: z.string().min(1, 'La date de départ est requise'),
      availableSeats: z
        .number()
        .int('Nombre entier requis')
        .min(1, 'Au moins 1 place requise')
        .max(8, 'Maximum 8 places'),
      stopPoints: z.array(stopPointSchema).min(2, 'Un trajet nécessite au moins 2 points d’arrêt'),
    })
    .superRefine((data, ctx) => {
      if (maxVehicleCapacity !== undefined && data.availableSeats > maxVehicleCapacity) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['availableSeats'],
          message: `Le nombre de places ne peut pas dépasser la capacité du véhicule (${maxVehicleCapacity})`,
        });
      }

      const depTime = new Date(data.departureDate).getTime();
      if (Number.isNaN(depTime)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['departureDate'],
          message: 'Date de départ invalide',
        });
      } else if (depTime <= Date.now()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['departureDate'],
          message: 'La date de départ doit être dans le futur',
        });
      }

      const seenCities = new Set<string>();
      data.stopPoints.forEach((sp, index) => {
        const norm = normalizeCity(sp.city);
        if (norm && seenCities.has(norm)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['stopPoints', index, 'city'],
            message: 'Cette ville est déjà présente dans l’itinéraire',
          });
        }
        seenCities.add(norm);

        const passageTime = new Date(sp.passageTime).getTime();
        if (Number.isNaN(passageTime)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['stopPoints', index, 'passageTime'],
            message: 'Heure de passage invalide',
          });
        } else if (!Number.isNaN(depTime) && passageTime < depTime) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['stopPoints', index, 'passageTime'],
            message: 'L’heure de passage ne peut pas précéder le départ',
          });
        }

        if (index === 0 && sp.cumulativePrice !== 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['stopPoints', 0, 'cumulativePrice'],
            message: 'Le prix cumulé du point de départ doit être égal à 0 MAD',
          });
        }

        if (index > 0) {
          const prev = data.stopPoints[index - 1];
          if (sp.stopOrder <= prev.stopOrder) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['stopPoints', index, 'stopOrder'],
              message: 'L’ordre de passage doit être strictement croissant',
            });
          }
          const prevMs = new Date(prev.passageTime).getTime();
          const currMs = new Date(sp.passageTime).getTime();
          if (!Number.isNaN(prevMs) && !Number.isNaN(currMs) && currMs <= prevMs) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['stopPoints', index, 'passageTime'],
              message: 'L’heure de passage doit être postérieure à l’étape précédente',
            });
          }
          if (sp.cumulativePrice <= prev.cumulativePrice) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['stopPoints', index, 'cumulativePrice'],
              message: 'Le prix cumulé doit être supérieur à l’étape précédente',
            });
          }
        }
      });
    });
}

export type CreateTripFormValues = z.infer<ReturnType<typeof buildCreateTripSchema>>;
