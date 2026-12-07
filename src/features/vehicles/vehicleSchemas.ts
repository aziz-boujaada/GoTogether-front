import { z } from 'zod';

export const vehicleSchema = z.object({
  brand: z.string().trim().min(2, 'La marque est requise'),
  model: z.string().trim().min(1, 'Le modèle est requis'),
  registrationNumber: z
    .string()
    .trim()
    .min(4, 'L’immatriculation est requise')
    .max(20, 'Immatriculation trop longue'),
  color: z.string().trim().min(1, 'La couleur est requise'),
  capacity: z
    .number()
    .int('Capacité entière requise')
    .min(1, 'Capacité minimale de 1 place')
    .max(8, 'Capacité maximale de 8 places'),
});

export type VehicleFormValues = z.infer<typeof vehicleSchema>;
