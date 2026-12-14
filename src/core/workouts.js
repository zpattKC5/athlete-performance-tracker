import { validateSession } from './validation.js';

/** Pure business logic, independent of React and browser storage. */
export function makeSession(input, id = globalThis.crypto.randomUUID()) {
  return { id, ...validateSession(input), createdAt: new Date().toISOString() };
}

export function summarizeSessions(sessions) {
  const items = Array.isArray(sessions) ? sessions : [];
  const minutes = items.reduce((sum, item) => sum + Number(item.duration || 0), 0);
  const intensityTotal = items.reduce((sum, item) => sum + Number(item.intensity || 0), 0);
  return {
    workouts: items.length,
    totalMinutes: minutes,
    averageIntensity: items.length ? Number((intensityTotal / items.length).toFixed(1)) : 0,
  };
}

export function sortSessions(sessions) {
  return [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export function durationLabel(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h ${rest}m` : `${rest}m`;
}
