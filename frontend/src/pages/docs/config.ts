/**
 * Shared config for docs section - API base from env
 */
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
export const BACKEND_BASE = API_BASE.replace(/\/api\/v1\/?$/, '');
export const SWAGGER_URL = `${BACKEND_BASE}/api/docs`;
export const HEALTH_URL = `${BACKEND_BASE}/health`;
