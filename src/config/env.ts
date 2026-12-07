const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8081';
const apiBaseWithoutApiSuffix = configuredApiBaseUrl.replace(/\/+$/, '').replace(/(?:\/api)+$/i, '');

export const API_BASE_URL = `${apiBaseWithoutApiSuffix}/api`;

export const APP_NAME = 'GoTogether';
