import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const base = 'https://personal.connectapi.garmin.com';
const tokenPath = '/personalapitoken-service/personal-api/personal-api-key/token';
const encryptedPrefix = 'sportlab-encrypted-v1:';
const dayMs = 86_400_000;
const dateInMadrid = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });
const shiftDate = (date, offset) => new Date(Date.parse(date) + offset * dayMs).toISOString().slice(0, 10);
const values = input => Array.isArray(input) ? input : [];
const isDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date));
const measurement = (value, min = 0) => Number.isFinite(value) && value >= min ? value : undefined;
const minutes = (value, min = 0) => Number.isFinite(value) && value >= min ? Math.round(value / 60) : undefined;

function kilograms(grams) {
  const weight = measurement(grams, 1);
  return weight === undefined ? undefined : weight / 1_000;
}

async function request(path, authorization, method = 'GET', query = {}) {
  const url = new URL(path, base);
  url.search = new URLSearchParams(query);
  const isToken = path === tokenPath;
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { Authorization: authorization, Accept: isToken ? '*/*' : 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error('Garmin Connect no responde. Vuelve a intentarlo.');
  }
  if ([401, 403].includes(response.status)) throw new Error(`Garmin Connect rechazó la credencial (HTTP ${response.status}). Comprueba que la clave personal siga activa.`);
  if (response.status === 429) throw new Error('Garmin Connect ha limitado temporalmente las consultas (HTTP 429). Espera unos minutos antes de volver a intentarlo.');
  if (!response.ok) {
    const operation = isToken ? 'emitir el token de acceso' : 'consultar los datos';
    throw new Error(`Garmin Connect no pudo ${operation} (HTTP ${response.status}).`);
  }
  try {
    const body = (await response.text()).trim();
    if (!body) return null;
    if (isToken && !/^[{"]/.test(body)) return body;
    return JSON.parse(body);
  } catch {
    throw new Error('Garmin Connect devolvió una respuesta inesperada.');
  }
}

async function issueToken(key) {
  const result = await request(tokenPath, `ApiKey ${key}`, 'POST');
  const bearer = typeof result === 'string' ? result : result?.access_token ?? result?.accessToken ?? result?.token;
  if (typeof bearer !== 'string' || bearer.length > 16_000 || !/^[A-Za-z0-9._~+/-]+=*$/.test(bearer)) {
    throw new Error('Garmin no devolvió un token de acceso válido.');
  }
  return { bearer, expires: tokenExpires(bearer, result?.expires_in) };
}

function tokenExpires(bearer, seconds) {
  const now = Date.now();
  let expires = now + 23 * 60 * 60_000;
  if (Number.isFinite(seconds) && seconds > 0) expires = Math.min(expires, now + seconds * 1_000 - 60_000);
  const payload = bearer.split('.')[1];
  if (payload) {
    try {
      const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (Number.isFinite(exp)) expires = Math.min(expires, exp * 1_000 - 60_000);
    } catch {
      // Opaque tokens do not carry a readable expiry.
    }
  }
  return expires;
}

async function pull(token) {
  const get = (path, query) => request(path, `Bearer ${token.bearer}`, 'GET', query);
  const endDate = dateInMadrid.format(new Date());
  const startDate = shiftDate(endDate, -179);
  const sleepQueries = Array.from({ length: 6 }, (_, index) => {
    const end = shiftDate(endDate, -index * 30);
    return ['/sleep-service/sleep/dailySleepSummariesByDate', { startDate: shiftDate(end, -29), endDate: end }];
  });
  const queries = [
    ['/usersummary-service/v2/dailysummaries', { startDate, endDate }],
    [`/weight-service/weight/range/${startDate}/${endDate}`],
    [`/hrv-service/hrv/daily/${startDate}/${endDate}`],
    ...sleepQueries,
  ];
  const results = [];
  for (let offset = 0; offset < queries.length; offset += 3) {
    if (offset > 0) await delay(250);
    const batch = queries.slice(offset, offset + 3);
    results.push(...await Promise.allSettled(batch.map(([path, query]) => get(path, query))));
  }
  if (results.every(result => result.status === 'rejected')) throw results[0].reason;
  const [daily, weight, hrv, ...sleep] = results.map(result => result.value);
  const nights = new Map();
  const include = (entries, dateOf, fields) => {
    for (const entry of values(entries)) {
      const date = dateOf(entry);
      if (isDate(date)) nights.set(date, { ...nights.get(date), date, ...fields(entry) });
    }
  };
  include(daily?.data, row => row.calendarDate, row => ({ heart: measurement(row.heartRate?.restingValue, 1), stress: measurement(row.stress?.avgLevel), battery: measurement(row.bodyBattery?.latestValue) }));
  include(weight?.dailyWeightSummaries, row => row.summaryDate, row => ({ weight: kilograms(row.latestWeight?.weight) }));
  include(hrv?.hrvSummaries, row => row.calendarDate, row => ({ hrv: measurement(row.lastNightAvg, 1) }));
  include(sleep.flatMap(values), row => row.calendarDate, row => ({ minutes: minutes(row.sleepTimeSeconds, 1), rem: minutes(row.remSleepSeconds), deep: minutes(row.deepSleepSeconds), light: minutes(row.lightSleepSeconds), awake: minutes(row.awakeSleepSeconds), score: measurement(row.sleepScores?.overall?.value) }));
  return { wellness: [...nights.values()].sort((a, b) => a.date.localeCompare(b.date)), partial: results.some(result => result.status === 'rejected') };
}

function decodeEncryptionKey(secret) {
  if (!secret) return null;
  const key = Buffer.from(secret, 'base64');
  if (key.length !== 32 || key.toString('base64') !== secret) {
    throw new Error('SPORTLAB_GARMIN_ENCRYPTION_KEY debe contener 32 bytes en base64.');
  }
  return key;
}

function encryptCredential(credential, key) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  const ciphertext = Buffer.concat([cipher.update(credential, 'utf8'), cipher.final()]);
  return encryptedPrefix + Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString('base64');
}

function decryptCredential(content, key) {
  if (!key) throw new Error('Configura SPORTLAB_GARMIN_ENCRYPTION_KEY para leer la clave cifrada de Garmin.');
  try {
    const bytes = Buffer.from(content.slice(encryptedPrefix.length), 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    throw new Error('No se pudo descifrar la clave guardada de Garmin. Comprueba SPORTLAB_GARMIN_ENCRYPTION_KEY.');
  }
}

async function storeCredential(filename, content) {
  const temp = `${filename}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, content, { mode: 0o600, flag: 'wx' });
    await rename(temp, filename);
  } finally {
    await rm(temp, { force: true });
  }
}

export async function openGarmin(filename, encryptionSecret) {
  let encryptionKey;
  let configurationError;
  try {
    encryptionKey = decodeEncryptionKey(encryptionSecret?.trim());
  } catch (error) {
    configurationError = error;
  }
  let state;
  let stored = false;
  let encrypted = false;
  let storageError;
  try {
    const content = (await readFile(filename, 'utf8')).trim();
    stored = true;
    encrypted = content.startsWith(encryptedPrefix);
    if (!configurationError) {
      const key = encrypted ? decryptCredential(content, encryptionKey) : content;
      if (encryptionKey && !encrypted) {
        await storeCredential(filename, encryptCredential(key, encryptionKey));
        encrypted = true;
      }
      state = { key };
    }
  } catch (error) {
    if (stored || error.code !== 'ENOENT') storageError = error;
  }
  let configuring = false;
  return {
    configured: () => stored,
    async connect(key) {
      if (typeof key !== 'string' || !/^[\x21-\x7e]{8,4096}$/.test(key)) throw new Error('Introduce la clave personal de Garmin Connect.');
      if (configurationError) throw configurationError;
      if (encrypted && !encryptionKey) throw storageError;
      if (configuring) throw new Error('Hay un cambio de conexión en curso.');
      configuring = true;
      try {
        const token = await issueToken(key);
        await storeCredential(filename, encryptionKey ? encryptCredential(key, encryptionKey) : key);
        state = { key, token };
        stored = true;
        encrypted = Boolean(encryptionKey);
        storageError = undefined;
      } finally {
        configuring = false;
      }
    },
    async disconnect() {
      if (configuring) throw new Error('Hay un cambio de conexión en curso.');
      configuring = true;
      try {
        await rm(filename, { force: true });
        state = undefined;
        stored = false;
        encrypted = false;
        storageError = undefined;
      } finally {
        configuring = false;
      }
    },
    async read() {
      if (configurationError) throw configurationError;
      if (storageError) throw storageError;
      const connection = state;
      if (!connection) return null;
      if (connection.cache?.expires > Date.now()) return connection.cache.snapshot;
      connection.pending ??= (async () => {
        if (!(connection.token?.expires > Date.now())) connection.token = await issueToken(connection.key);
        const snapshot = { ...await pull(connection.token), lastSyncAt: new Date().toISOString() };
        connection.cache = { snapshot, expires: Date.now() + 5 * 60_000 };
        return snapshot;
      })();
      try {
        const snapshot = await connection.pending;
        return state === connection ? snapshot : null;
      } finally {
        connection.pending = undefined;
      }
    },
  };
}
