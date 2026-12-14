/**
 * Strategy pattern: a named metric selects the appropriate aggregation strategy.
 * Pure functions avoid coupling reporting rules to React or browser storage.
 */
export const METRIC_STRATEGIES = Object.freeze({
  sessions: entries => entries.length,
  minutes: entries => entries.reduce((total, s) => total + Number(s.duration || 0), 0),
  intensity: entries => entries.length
    ? Math.round(entries.reduce((total, s) => total + Number(s.intensity || 0), 0) / entries.length * 10) / 10
    : 0,
});
export function metricValue(sessions, metric = 'sessions') {
  const strategy = METRIC_STRATEGIES[metric];
  if (!strategy) throw new Error('Unsupported goal metric.');
  return strategy(sessions || []);
}
export function filterByDate(sessions, from = '', to = '', activity = '') {
  if (from && to && from > to) throw new Error('Start date must be before end date.');
  const needle = String(activity).trim().toLowerCase();
  return (sessions || []).filter(s => (!from || s.date >= from) &&
    (!to || s.date <= to) && (!needle || s.activity.toLowerCase().includes(needle)));
}
export function validateGoal(input) {
  const title = String(input?.title ?? '').trim();
  const metric = String(input?.metric ?? 'sessions');
  const target = Number(input?.target);
  const dueDate = String(input?.dueDate ?? '');
  if (title.length < 2 || title.length > 80) throw new Error('Goal title must be 2–80 characters.');
  if (!Object.hasOwn(METRIC_STRATEGIES, metric)) throw new Error('Unsupported goal metric.');
  if (!Number.isFinite(target) || target <= 0 || target > 100000 || (metric === 'sessions' && !Number.isInteger(target)))
    throw new Error('Set a valid positive target value.');
  if (dueDate && (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(Date.parse(dueDate)) ||
      new Date(dueDate + 'T12:00:00Z').toISOString().slice(0,10) !== dueDate))
    throw new Error('Enter a valid goal target date.');
  return {title, metric, target, dueDate};
}
export function validateMeasurement(input, today = new Date().toISOString().slice(0,10)) {
  const metric = String(input?.metric ?? '').trim();
  const value = Number(input?.value);
  const unit = String(input?.unit ?? '').trim();
  const date = String(input?.date ?? '');
  if (metric.length < 2 || metric.length > 60) throw new Error('Measurement name must be 2–60 characters.');
  if (!Number.isFinite(value) || value < 0 || value > 1000000) throw new Error('Measurement must be a valid non-negative number.');
  if (!unit || unit.length > 16) throw new Error('Unit is required (up to 16 characters).');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) ||
     new Date(date+'T12:00:00Z').toISOString().slice(0,10) !== date || date > today)
    throw new Error('Measurement date must be valid and not in the future.');
  return {metric,value,unit,date};
}
export function goalProgress(goal, sessions) {
  const current = metricValue(sessions, goal.metric);
  return {current,percent:Math.min(100,Math.round(current / goal.target * 100))};
}
export function orderedMeasurements(measurements, metric = '') {
  return (measurements || []).filter(item => !metric || item.metric.toLowerCase() === metric.toLowerCase())
    .slice().sort((a,b) => a.date.localeCompare(b.date));
}
export function csvEscape(value) {
  // Protect against spreadsheet formula injection in user-controlled values.
  let result = String(value ?? '');
  if (/^[\s]*[=+@\-]/.test(result) && !/^-?\d+(\.\d+)?$/.test(result)) result = "'" + result;
  return '"' + result.replaceAll('"','""') + '"';
}
export function exportSessionsCSV(sessions, from = '', to = '') {
  const filtered = filterByDate(sessions,from,to);
  if (!filtered.length) throw new Error('No sessions found for the selected date range.');
  const rows = [['Date','Activity','Duration (minutes)','Intensity (1-10)','Notes']];
  for(const s of filtered) rows.push([s.date,s.activity,s.duration,s.intensity,s.notes]);
  return rows.map(row=>row.map(csvEscape).join(',')).join('\r\n') + '\r\n';
}
export function exportAccountJSON(data) {
  // Export only decrypted data for the authenticated browser session.
  if (!data?.username || !Array.isArray(data.sessions)) throw new Error('Sign in to export your data.');
  return JSON.stringify({format:'stride-user-export-v1',exportedAt:new Date().toISOString(),account:data},null,2);
}
