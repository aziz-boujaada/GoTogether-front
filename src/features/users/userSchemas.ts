import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Le nom complet est requis'),
  email: z.string().trim().email('Adresse email invalide'),
  phone: z.string().trim().min(8, 'Numéro de téléphone invalide'),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;
