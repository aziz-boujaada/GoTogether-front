import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Adresse email invalide'),
  password: z.string().min(1, 'Le mot de passe est requis'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Le nom complet doit contenir au moins 2 caractères'),
    email: z.string().trim().email('Adresse email invalide'),
    phone: z
      .string()
      .trim()
      .min(8, 'Numéro de téléphone invalide')
      .max(20, 'Numéro de téléphone trop long'),
    password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
    confirmPassword: z.string().min(1, 'Veuillez confirmer le mot de passe'),
    role: z.enum(['PASSENGER', 'DRIVER']),
    permisNumber: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Les mots de passe ne correspondent pas',
      });
    }
    if (data.role === 'DRIVER' && (!data.permisNumber || data.permisNumber.trim().length < 4)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['permisNumber'],
        message: 'Le numéro de permis est obligatoire pour un conducteur',
      });
    }
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
