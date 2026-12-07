import axios, { AxiosError } from 'axios';
import { API_BASE_URL } from '../config/env';
import { ApiErrorPayload } from '../types/api';

// In-memory JWT storage (never persisted in localStorage to minimize XSS exposure)
let inMemoryAccessToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function registerUnauthorizedHandler(handler: () => void) {
  onUnauthorizedHandler = handler;
}

export class HttpApiError extends Error {
  public readonly status: number;
  public readonly fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'HttpApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function normalizeApiError(error: unknown): HttpApiError {
  if (error instanceof HttpApiError) {
    return error;
  }
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiErrorPayload>;
    if (axiosErr.code === 'ECONNABORTED') {
      return new HttpApiError(408, 'Le serveur met trop de temps à répondre. Veuillez réessayer.');
    }
    if (!axiosErr.response) {
      return new HttpApiError(
        0,
        'Impossible de joindre l’API GoTogether. Vérifiez que le backend est démarré et accessible.',
      );
    }
    const status = axiosErr.response.status;
    const data = axiosErr.response.data;
    const defaultMessages: Record<number, string> = {
      400: 'Les données saisies sont invalides.',
      401: 'Authentification requise ou session expirée.',
      403: 'Vous n’avez pas les droits nécessaires pour cette action.',
      404: 'Ressource introuvable.',
      409: 'Conflit détecté lors du traitement de la demande.',
      422: 'Erreur de validation métier.',
      500: 'Erreur interne du serveur. Veuillez réessayer ultérieurement.',
    };
    const message = data?.message || defaultMessages[status] || 'Une erreur inattendue est survenue.';
    return new HttpApiError(status, message, data?.errors);
  }
  if (error instanceof Error) {
    return new HttpApiError(500, error.message);
  }
  return new HttpApiError(500, 'Une erreur inattendue est survenue.');
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryAccessToken) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);
    if (normalized.status === 401 && inMemoryAccessToken) {
      inMemoryAccessToken = null;
      if (onUnauthorizedHandler) {
        onUnauthorizedHandler();
      }
    }
    return Promise.reject(normalized);
  },
);
