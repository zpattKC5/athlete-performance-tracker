import test from 'node:test';
import assert from 'node:assert/strict';
import { validateUsername, validatePassword, validateProfile, validateSession } from '../src/core/validation.js';
import { summarizeSessions, sortSessions, durationLabel } from '../src/core/workouts.js';

test('username validation normalizes and rejects invalid usernames', () => {
  assert.equal(validateUsername('  Runner_5 '), 'runner_5');
  assert.throws(() => validateUsername('a!'), /valid email/);
  assert.equal(validateUsername(' Athlete@Example.com '), 'athlete@example.com');
});
test('password validation rejects short values', () => {
  assert.equal(validatePassword('a-long-password'), 'a-long-password');
  assert.throws(() => validatePassword('short'), /at least 12/);
});
test('profile validation rejects blank names and preserves valid details', () => {
  assert.deepEqual(validateProfile({displayName:'Taylor',sport:'Track',level:'College'}), {
    displayName:'Taylor',sport:'Track',level:'College',preferredUnits:'metric'
  });
  assert.throws(() => validateProfile({displayName:'',sport:'Track'}), /Display name/);
  assert.throws(() => validateProfile({displayName:'Taylor',sport:'Track',preferredUnits:'invalid'}), /units/);
});
test('training validation covers happy and error cases', () => {
  const item = { date:'2026-01-10', activity:'Running', duration:45, intensity:7, notes:'Intervals' };
  assert.deepEqual(validateSession(item,'2026-01-11'), item);
  assert.throws(() => validateSession({...item,duration:0},'2026-01-11'), /Duration/);
  assert.throws(() => validateSession({...item,date:'2026-01-12'},'2026-01-11'), /date/);
  assert.throws(() => validateSession({...item,date:'2026-02-30'},'2026-12-31'), /date/);
});
test('stats handle empty sessions and aggregate workouts', () => {
  assert.deepEqual(summarizeSessions([]),{workouts:0,totalMinutes:0,averageIntensity:0});
  assert.deepEqual(summarizeSessions([{duration:30,intensity:6},{duration:45,intensity:8}]),
    {workouts:2,totalMinutes:75,averageIntensity:7});
});
test('sessions sort newest first without mutating input', () => {
  const input=[{date:'2026-01-01',createdAt:'a'},{date:'2026-02-01',createdAt:'b'}];
  assert.equal(sortSessions(input)[0].date,'2026-02-01');
  assert.equal(input[0].date,'2026-01-01');
  assert.equal(durationLabel(135),'2h 15m');
});
