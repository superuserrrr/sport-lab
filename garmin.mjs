import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';

const base = 'https://personal.connectapi.garmin.com';
const tokenPath = '/personalapitoken-service/personal-api/personal-api-key/token';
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

function activityType(key) {
  if (['running', 'treadmill_running', 'trail_running', 'track_running', 'indoor_running', 'virtual_running', 'ultra_run', 'obstacle_run'].includes(key)) return 'Carrera';
  if (key?.includes('cycling') || key?.includes('biking')) return 'Ciclismo';
  if (key?.includes('walking') || key === 'hiking') return 'Caminata';
  if (key?.includes('padel')) return 'Pádel';
  return 'Otros';
}

function activity(entry) {
  const date = entry?.startTimeLocal?.slice(0, 10);
  if (!isDate(date) || !Number.isSafeInteger(entry.activityId)) return null;
  const type = activityType(entry.activityType?.typeKey);
  const distance = measurement(entry.distance);
  return { id: `garmin-${entry.activityId}`, type, date, title: typeof entry.activityName === 'string' && entry.activityName ? entry.activityName.slice(0, 160) : type,
    minutes: measurement(entry.duration) / 60 || 0, distance: distance === undefined ? undefined : distance / 1000 };
}

async function listActivities(get, startDate, endDate) {
  const entries = [];
  for (let start = 0; start < 3000; start += 99) {
    const page = values(await get('/activitylist-service/activities/search/activities', { startDate, endDate, start, limit: 99 }));
    entries.push(...page.map(activity).filter(Boolean));
    if (page.length < 99) return entries;
  }
  throw new Error('Garmin devolvió demasiadas actividades para el periodo.');
}

async function pull(token) {
  const get = (path, query) => request(path, `Bearer ${token.bearer}`, 'GET', query);
  const endDate = dateInMadrid.format(new Date());
  const startDate = shiftDate(endDate, -179);
  const startYear = Number(endDate.slice(0, 4)) - 1;
  const sleepQueries = Array.from({ length: 6 }, (_, index) => {
    const end = shiftDate(endDate, -index * 30);
    return get('/sleep-service/sleep/dailySleepSummariesByDate', { startDate: shiftDate(end, -29), endDate: end });
  });
  const results = await Promise.allSettled([
    get('/usersummary-service/v2/dailysummaries', { startDate, endDate }),
    get(`/weight-service/weight/range/${startDate}/${endDate}`),
    get(`/hrv-service/hrv/daily/${startDate}/${endDate}`),
    get(`/metrics-service/metrics/maxmet/daily/${startDate}/${endDate}`, { sport: 'RUNNING' }),
    listActivities(get, `${startYear}-01-01`, endDate),
    ...sleepQueries,
  ]);
  if (results.every(result => result.status === 'rejected')) throw results[0].reason;
  const [daily, weight, hrv, vo2, activities, ...sleep] = results.map(result => result.value);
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
  include(values(vo2).map(row => row.generic).filter(Boolean), row => row.calendarDate, row => ({ vo2: measurement(row.vo2MaxPreciseValue ?? row.vo2MaxValue, 1) }));
  include(sleep.flatMap(values), row => row.calendarDate, row => ({ minutes: minutes(row.sleepTimeSeconds, 1), rem: minutes(row.remSleepSeconds), deep: minutes(row.deepSleepSeconds), light: minutes(row.lightSleepSeconds), awake: minutes(row.awakeSleepSeconds), score: measurement(row.sleepScores?.overall?.value) }));
  return { wellness: [...nights.values()].sort((a, b) => a.date.localeCompare(b.date)), activities: activities ?? [], partial: results.some(result => result.status === 'rejected') };
}

export async function openGarmin(filename) {
  let state;
  try {
    state = { key: (await readFile(filename, 'utf8')).trim() };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  let configuring = false;
  return {
    configured: () => Boolean(state),
    async connect(key) {
      if (typeof key !== 'string' || !/^[\x21-\x7e]{8,4096}$/.test(key)) throw new Error('Introduce la clave personal de Garmin Connect.');
      if (configuring) throw new Error('Hay un cambio de conexión en curso.');
      configuring = true;
      const temp = `${filename}.${randomUUID()}.tmp`;
      try {
        const token = await issueToken(key);
        await writeFile(temp, key, { mode: 0o600, flag: 'wx' });
        await rename(temp, filename);
        state = { key, token };
      } finally {
        configuring = false;
        await rm(temp, { force: true });
      }
    },
    async disconnect() {
      if (configuring) throw new Error('Hay un cambio de conexión en curso.');
      configuring = true;
      try {
        await rm(filename, { force: true });
        state = undefined;
      } finally {
        configuring = false;
      }
    },
    async read() {
      const connection = state;
      if (!connection) return null;
      if (connection.cache?.expires > Date.now()) return connection.cache.snapshot;
      connection.pending ??= (async () => {
        if (!(connection.token?.expires > Date.now())) connection.token = await issueToken(connection.key);
        const snapshot = await pull(connection.token);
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
