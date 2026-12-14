import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;
if (!globalThis.atob) globalThis.atob = value => Buffer.from(value,'base64').toString('binary');
if (!globalThis.btoa) globalThis.btoa = value => Buffer.from(value,'binary').toString('base64');
const {createVaultRepository} = await import('../src/data/vaultRepository.js');
const {validateProfile,validateSession} = await import('../src/core/validation.js');
const {validateGoal,validateMeasurement,goalProgress,exportSessionsCSV,exportAccountJSON} = await import('../src/core/progress.js');
const {makeSession,summarizeSessions} = await import('../src/core/workouts.js');
function storage() {
  const data=new Map();
  return {getItem(k){return data.get(k)||null;},setItem(k,v){data.set(k,v);},removeItem(k){data.delete(k);}};
}
test('integrates account -> profile -> session -> goal -> measurement -> reporting -> login',async()=>{
  const repo=createVaultRepository(storage());
  const initial=await repo.register('runner@example.com','a strong password 12345');
  let data=initial.data;
  data={...data,profile:validateProfile({displayName:'Taylor',sport:'Track',level:'College',preferredUnits:'metric'})};
  data={...data,sessions:[makeSession(validateSession({date:'2026-01-15',activity:'Sprints',duration:40,intensity:8,notes:'Intervals'},'2026-01-20'),'integration-workout')]};
  data={...data,goals:[{id:'goal1',...validateGoal({title:'Train every week',metric:'sessions',target:2})}]};
  data={...data,measurements:[{id:'measure1',...validateMeasurement({metric:'40-yard dash',value:4.8,unit:'seconds',date:'2026-01-15'},'2026-01-20')}]};
  await repo.save(data,initial.key);
  const unlocked=await repo.login('runner@example.com','a strong password 12345');
  assert.equal(unlocked.data.profile.displayName,'Taylor');
  assert.equal(summarizeSessions(unlocked.data.sessions).totalMinutes,40);
  assert.equal(goalProgress(unlocked.data.goals[0],unlocked.data.sessions).percent,50);
  assert.equal(unlocked.data.measurements[0].value,4.8);
  assert.match(exportSessionsCSV(unlocked.data.sessions,'2026-01-01','2026-01-31'),/Sprints/);
  assert.equal(JSON.parse(exportAccountJSON(unlocked.data)).account.username,'runner@example.com');
  await assert.rejects(repo.login('runner@example.com','incorrect'),/Invalid/);
});
test('deletion removes the local vault and prevents future sign-in',async()=>{
  const repo=createVaultRepository(storage());
  await repo.register('delete@example.com','a strong password 12345');
  assert.equal(repo.deleteAccount(),true);
  assert.equal(repo.hasAccount(),false);
  await assert.rejects(repo.login('delete@example.com','a strong password 12345'),/Invalid/);
  assert.throws(()=>repo.deleteAccount(),/No local account/);
});
test('integration rejects corrupt sessions before persistence',async()=>{
  const input={date:'2099-01-01',activity:'Bad future workout',duration:30,intensity:8};
  assert.throws(()=>validateSession(input,'2026-01-15'),/date/);
});
