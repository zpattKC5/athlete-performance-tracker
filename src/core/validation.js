/**
 * Validation is kept outside the UI so it can be tested independently.
 * Service functions throw human-readable Error messages on invalid data.
 */
export function validateUsername(value) {
  const username = String(value ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username) && !/^[a-z0-9_-]{3,24}$/.test(username)) {
    throw new Error('Enter a valid email address or a previously registered local username.');
  }
  return username;
}

export function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 12) {
    throw new Error('Password must contain at least 12 characters.');
  }
  if (value.length > 128) {
    throw new Error('Password is too long (maximum 128 characters).');
  }
  return value;
}

export function validateProfile(input) {
  const displayName = String(input?.displayName ?? '').trim();
  const sport = String(input?.sport ?? '').trim();
  const level = String(input?.level ?? 'Recreational').trim();
  const preferredUnits = String(input?.preferredUnits ?? 'metric').trim();
  if (displayName.length < 2 || displayName.length > 60) {
    throw new Error('Display name must be 2–60 characters.');
  }
  if (!sport || sport.length > 40) {
    throw new Error('Choose a sport (maximum 40 characters).');
  }
  if (!['Recreational', 'High school', 'College', 'Competitive'].includes(level)) {
    throw new Error('Choose a valid experience level.');
  }
  if (!['metric', 'imperial'].includes(preferredUnits)) throw new Error('Choose valid preferred units.');
  return { displayName, sport, level, preferredUnits };
}

export function validateSession(input, today = new Date().toISOString().slice(0, 10)) {
  const date = String(input?.date ?? '');
  const activity = String(input?.activity ?? '').trim();
  const duration = Number(input?.duration);
  const intensity = Number(input?.intensity);
  const notes = String(input?.notes ?? '').trim();
  const parsed = new Date(date + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date || date > today) {
    throw new Error('Enter a valid training date that is not in the future.');
  }
  if (activity.length < 2 || activity.length > 50) {
    throw new Error('Activity must be 2–50 characters.');
  }
  if (!Number.isInteger(duration) || duration < 1 || duration > 600) {
    throw new Error('Duration must be a whole number between 1 and 600 minutes.');
  }
  if (!Number.isInteger(intensity) || intensity < 1 || intensity > 10) {
    throw new Error('Intensity must be a whole number from 1 to 10.');
  }
  if (notes.length > 300) throw new Error('Notes cannot exceed 300 characters.');
  return { date, activity, duration, intensity, notes };
}
