import { validatePassword, validateUsername } from '../core/validation.js';

/**
 * Repository pattern: the UI never manipulates persistent storage or crypto.
 * Only a local encrypted vault is stored; the user's passphrase is not persisted.
 * This is device-local protection, NOT network-based authentication.
 */
const KEY = 'stride.vault.v1';
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const cryptoApi = globalThis.crypto;
const toB64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromB64 = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));

async function deriveKey(password, salt) {
  const source = await cryptoApi.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return cryptoApi.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
    source, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

async function encryptData(data, key) {
  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const encoded = encoder.encode(JSON.stringify(data));
  const encrypted = await cryptoApi.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return { iv: toB64(iv), data: toB64(encrypted) };
}

async function decryptData(record, key) {
  const decrypted = await cryptoApi.subtle.decrypt(
    { name: 'AES-GCM', iv: fromB64(record.iv) }, key, fromB64(record.data)
  );
  return JSON.parse(decoder.decode(decrypted));
}

export function createVaultRepository(storage = globalThis.localStorage) {
  const loadRecord = () => {
    try { return JSON.parse(storage.getItem(KEY) || 'null'); }
    catch { throw new Error('Saved data is corrupted or unavailable.'); }
  };
  return {
    hasAccount() { return Boolean(loadRecord()); },
    deleteAccount() { if (!loadRecord()) throw new Error('No local account to delete.'); storage.removeItem(KEY); return true; },
    async register(usernameInput, passwordInput) {
      const username = validateUsername(usernameInput);
      if (!username.includes('@')) throw new Error('Enter a valid email address.');
      const password = validatePassword(passwordInput);
      if (loadRecord()) throw new Error('An account already exists in this browser.');
      const salt = cryptoApi.getRandomValues(new Uint8Array(16));
      const key = await deriveKey(password, salt);
      const data = { username, profile: null, sessions: [] };
      const encrypted = await encryptData(data, key);
      storage.setItem(KEY, JSON.stringify({ version: 1, username, salt: toB64(salt), ...encrypted }));
      return { data, key };
    },
    async login(usernameInput, password) {
      const username = validateUsername(usernameInput);
      const record = loadRecord();
      if (!record || record.username !== username || record.version !== 1) {
        throw new Error('Invalid username or password.');
      }
      try {
        const key = await deriveKey(password, fromB64(record.salt));
        const data = await decryptData(record, key);
        if (data.username !== username || !Array.isArray(data.sessions)) throw new Error('Invalid vault.');
        return { data, key };
      } catch {
        throw new Error('Invalid username or password, or saved data is corrupted.');
      }
    },
    async save(data, key) {
      const record = loadRecord();
      if (!record) throw new Error('The account could not be found.');
      if (!key) throw new Error('Sign in again before saving.');
      const encrypted = await encryptData(data, key);
      storage.setItem(KEY, JSON.stringify({ ...record, ...encrypted }));
      return data;
    },
  };
}
