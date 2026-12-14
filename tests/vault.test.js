import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;
if (!globalThis.atob) globalThis.atob = value => Buffer.from(value, 'base64').toString('binary');
if (!globalThis.btoa) globalThis.btoa = value => Buffer.from(value, 'binary').toString('base64');
const { createVaultRepository } = await import('../src/data/vaultRepository.js');

function fakeStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
  };
}
test('create account, authenticate, persist encrypted training data', async () => {
  const storage = fakeStorage();
  const vault = createVaultRepository(storage);
  assert.equal(vault.hasAccount(), false);
  const { data, key } = await vault.register('runner@example.com','correct horse battery staple');
  assert.equal(vault.hasAccount(), true);
  data.sessions.push({ id: 'sample-1', date: '2026-01-10', activity: 'Running', duration: 35, intensity: 5, notes: '' });
  await vault.save(data,key);
  const raw = storage.getItem('stride.vault.v1');
  assert.doesNotMatch(raw,/correct horse battery staple|Running|sample-1/);
  const freshSession = await vault.login('runner@example.com','correct horse battery staple');
  assert.equal(freshSession.data.sessions.length,1);
  assert.equal(freshSession.data.sessions[0].duration,35);
});
test('rejects repeated registration, incorrect passwords, and bad usernames', async () => {
  const vault = createVaultRepository(fakeStorage());
  await vault.register('runner@example.com','correct horse battery staple');
  await assert.rejects(vault.register('runner2@example.com','correct horse battery staple'),/already exists/);
  await assert.rejects(vault.login('runner@example.com','wrong password'),/Invalid username or password/);
  await assert.rejects(vault.login('unknown@example.com','correct horse battery staple'),/Invalid username or password/);
  await assert.rejects(vault.register('newuser','correct horse battery staple'),/valid email/);
});
