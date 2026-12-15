import { REFERENCE_DAY, day, daysBetween, demoRoutines, demoSessions, exerciseList, exercises, isDemo, receiveGarminData, referenceDay, wellness } from './data.js';
import { openOfflineDiary } from './offline.js';

const storageKey = isDemo ? 'sport-lab-demo-v1' : 'sport-lab-nas-preferences';
const initial = { sessions: [], routines: demoRoutines, hiddenActivities: [], theme: 'dark', accent: 'orange' };
const seed = demoSessions();
const apiHeaders = { Accept: 'application/json' };
if (!isDemo && /\.ngrok-free\.(dev|app)$/.test(location.hostname)) {
  apiHeaders['ngrok-skip-browser-warning'] = '1';
}

function readStorage() {
  try {
    return { ...initial, ...JSON.parse(localStorage.getItem(storageKey)) };
  } catch {
    return { ...initial };
  }
}

export let saved = readStorage();
export let garminStatus = { loaded: isDemo, available: false, configured: false, canConfigure: false };
export const supportsOffline = !isDemo && globalThis.isSecureContext && 'indexedDB' in window && 'serviceWorker' in navigator;
export const diaryStatus = { connected: false, pending: 0, syncError: false, storageError: false };
let remoteDiary;
let offlineDiary;
let pendingSessions = [];
let diaryTask = Promise.resolve();

export function save(changes) {
  saved = { ...saved, ...changes };
  try {
    const stored = isDemo ? saved : { theme: saved.theme, accent: saved.accent };
    localStorage.setItem(storageKey, JSON.stringify(stored));
    return true;
  } catch {
    return false;
  }
}

function sequentially(operation) {
  const task = diaryTask.then(operation);
  diaryTask = task.catch(() => {});
  return task;
}

function showDiary() {
  diaryStatus.pending = pendingSessions.length;
  const diary = remoteDiary?.diary;
  const sessions = diary?.sessions ?? [];
  const ids = new Set(sessions.map(session => session.id));
  const unsynced = pendingSessions.filter(session => !ids.has(session.id));
  saved = { ...saved, hiddenActivities: [], ...diary, sessions: [...unsynced, ...sessions] };
}

async function readOfflineDiary() {
  if (!offlineDiary) return;
  try {
    const stored = await offlineDiary.read();
    if (stored.snapshot && (!remoteDiary || stored.snapshot.revision >= remoteDiary.revision)) remoteDiary = stored.snapshot;
    pendingSessions = stored.pending;
    showDiary();
  } catch {
    diaryStatus.storageError = true;
  }
}

async function requestDiary(path = '/api/diary', method = 'GET', value) {
  if (navigator.onLine === false) return {};
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  let response;
  try {
    response = await fetch(path, {
      method, signal: controller.signal, cache: 'no-store', redirect: 'error',
      headers: value === undefined ? apiHeaders : { ...apiHeaders, 'Content-Type': 'application/json' },
      ...(value === undefined ? {} : { body: JSON.stringify(value) }),
    });
    if (response.status !== 200 && response.status !== 409) return { status: response.status };
    const snapshot = await response.json();
    if (Number.isSafeInteger(snapshot.revision) && Array.isArray(snapshot.diary?.sessions) && Array.isArray(snapshot.diary?.routines)) {
      return { status: response.status, snapshot };
    }
  } catch {
    // Keep the queued workouts when the NAS cannot be reached or the response is interrupted.
  } finally {
    clearTimeout(timeout);
  }
  return { status: response?.status };
}

async function receiveDiary(snapshot, receivedIds = []) {
  if (!remoteDiary || snapshot.revision >= remoteDiary.revision) remoteDiary = snapshot;
  diaryStatus.connected = true;
  diaryStatus.syncError = false;
  if (offlineDiary) {
    try {
      await offlineDiary.remember(snapshot, receivedIds);
      diaryStatus.storageError = false;
      await readOfflineDiary();
    } catch {
      diaryStatus.storageError = true;
    }
  }
  showDiary();
}

async function synchronize() {
  await readOfflineDiary();
  const batch = pendingSessions;
  const ids = batch.map(session => session.id);
  const result = batch.length ? await requestDiary('/api/diary/sessions', 'POST', { sessions: batch }) : await requestDiary();
  if (result.status !== 200 || !result.snapshot) {
    diaryStatus.connected = false;
    diaryStatus.syncError = Boolean(result.status && batch.length);
    return 0;
  }
  await receiveDiary(result.snapshot, ids);
  const remaining = new Set(pendingSessions.map(session => session.id));
  return ids.filter(id => !remaining.has(id)).length;
}

export async function loadDiary() {
  if (isDemo) return;
  if (supportsOffline) {
    try {
      offlineDiary = await openOfflineDiary();
      await readOfflineDiary();
    } catch {
      diaryStatus.storageError = true;
    }
  }
  if (remoteDiary) return;
  await syncDiary();
  if (!remoteDiary) throw new Error('No se pudo cargar el diario del NAS.');
}

export function syncDiary() {
  return sequentially(async () => {
    const previousRevision = remoteDiary?.revision;
    const previousStatus = { ...diaryStatus };
    const sent = await synchronize();
    const changed = remoteDiary?.revision !== previousRevision ||
      Object.keys(previousStatus).some(key => diaryStatus[key] !== previousStatus[key]);
    return { sent, changed };
  });
}

function noConnection() {
  return new Error('Necesitas conexión con el NAS. Puedes reintentar sin cerrar el formulario.');
}

async function writeDiary(changes, { revision, diary } = remoteDiary) {
  const result = await requestDiary('/api/diary', 'PUT', { revision, diary: { ...diary, ...changes } });
  if (result.snapshot) await receiveDiary(result.snapshot);
  if (result.status === 409 && result.snapshot) throw new Error('El diario cambió en otro dispositivo. Revisa el formulario y vuelve a guardar.');
  if (!result.status) {
    diaryStatus.connected = false;
    throw noConnection();
  }
  if (result.status !== 200 || !result.snapshot) throw new Error('No se pudo guardar en el NAS. Revisa los datos y vuelve a intentarlo.');
  return true;
}

export function saveDiary(changes) {
  if (isDemo) return save(changes);
  const baseline = remoteDiary;
  return sequentially(async () => {
    await readOfflineDiary();
    if (changes.sessions && pendingSessions.length) throw new Error('Sincroniza los entrenamientos pendientes antes de restaurar una copia.');
    return writeDiary(changes, baseline);
  });
}

export function recordWorkout(session) {
  if (isDemo) return { persisted: save({ sessions: [session, ...saved.sessions.filter(entry => entry.id !== session.id)] }) };
  return sequentially(async () => {
    if (!offlineDiary) {
      const result = await requestDiary('/api/diary/sessions', 'POST', { sessions: [session] });
      if (!result.status) throw noConnection();
      if (result.status !== 200 || !result.snapshot) throw new Error('No se pudo guardar el entrenamiento en el NAS.');
      await receiveDiary(result.snapshot);
      return { persisted: true };
    }
    try {
      await offlineDiary.stage(session);
    } catch {
      throw new Error('No se pudo guardar en el móvil. Mantén el formulario abierto y vuelve a intentarlo.');
    }
    pendingSessions = [session, ...pendingSessions.filter(entry => entry.id !== session.id)];
    showDiary();
    if (diaryStatus.connected) await synchronize();
    return { persisted: true, pending: pendingSessions.some(entry => entry.id === session.id) };
  });
}

export function removeWorkout(id) {
  if (isDemo) return save({ sessions: saved.sessions.filter(session => session.id !== id) });
  return sequentially(async () => {
    await readOfflineDiary();
    if (pendingSessions.some(session => session.id === id)) {
      await synchronize();
      if (pendingSessions.some(session => session.id === id)) throw new Error('Conecta con el NAS para sincronizar y eliminar este entrenamiento.');
    }
    const sessions = remoteDiary.diary.sessions.filter(session => session.id !== id);
    return sessions.length === remoteDiary.diary.sessions.length || writeDiary({ sessions });
  });
}

export function reset() {
  return save({ ...initial });
}

export async function loadGarmin() {
  if (isDemo) return;
  try {
    const response = await fetch('/api/garmin', { headers: apiHeaders, cache: 'no-store', redirect: 'error' });
    const result = await response.json();
    garminStatus = {
      loaded: true,
      available: response.ok || response.status === 502,
      configured: result.configured === true,
      canConfigure: result.canConfigure === true && globalThis.isSecureContext,
      error: result.error,
      partial: result.data?.partial,
      lastSyncAt: result.data?.lastSyncAt,
    };
    receiveGarminData(result.data);
    sleepWeeks = availableSleepWeeks();
  } catch {
    garminStatus = { ...garminStatus, loaded: true, retry: true, error: 'No se pudo consultar la conexión con Garmin.' };
  }
}

export async function changeGarminConnection(method, key) {
  const response = await fetch('/api/garmin', {
    method,
    ...(key === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  garminStatus = { ...garminStatus, available: true, configured: result.configured, error: undefined, lastSyncAt: undefined };
}

function formatNumber(value, options) {
  return new Intl.NumberFormat('es-ES', options).formatToParts(value)
    .map(part => part.type === 'group' ? '\u202f' : part.value).join('');
}

export const number = (value, digits = 1) => formatNumber(value, { maximumFractionDigits: digits });
export const signed = (value, digits = 1) => formatNumber(value, { maximumFractionDigits: digits, signDisplay: 'exceptZero' });
export const duration = minutes => {
  const total = Math.round(minutes);
  return total >= 60 ? `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')} min` : `${total} min`;
};
export const formatDate = (date, options = { day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
export const sum = values => values.reduce((total, value) => total + value, 0);
export const mean = values => values.length ? sum(values) / values.length : 0;
export const volume = sets => sum(sets.map(set => set.kg * (exercises[set.exercise]?.dumbbells ?? 1) * set.reps));

export function sessions() {
  const pending = new Set(pendingSessions.map(session => session.id));
  return [...saved.sessions, ...seed]
    .map(session => ({ ...session, pending: pending.has(session.id) }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const ranges = {
  week: { start: day(-6), end: REFERENCE_DAY, label: isDemo ? 'Esta semana' : 'Últimos 7 días' },
  previous: { start: day(-13), end: day(-7), label: isDemo ? 'Semana anterior' : '7 días anteriores' },
  month: { start: day(-29), end: REFERENCE_DAY, label: 'Últimos 30 días' },
};

export function inRange(entries, start, end = referenceDay()) {
  return entries.filter(entry => entry.date >= start && entry.date <= end);
}

export const exerciseMetrics = {
  load: { title: 'Peso máximo', unit: 'kg', get: sets => Math.max(...sets.map(set => set.kg)) },
  volume: { title: 'Volumen', unit: 'kg', get: volume },
  reps: { title: 'Repeticiones', unit: 'reps', get: sets => sum(sets.map(set => set.reps)) },
  frequency: { title: 'Frecuencia', unit: 'sesiones' },
};

export function exerciseHistory(id) {
  return sessions().flatMap(session => {
    const sets = session.sets.filter(set => set.exercise === id);
    return sets.length ? [{ ...session, sets }] : [];
  });
}

export function bestExerciseSets() {
  const best = new Map();
  for (const { sets } of sessions()) {
    for (const set of sets) {
      if (!Number.isFinite(set.kg) || set.kg < 0) continue;
      const previous = best.get(set.exercise);
      if (!previous || set.kg > previous.kg || (set.kg === previous.kg && set.reps > previous.reps)) {
        best.set(set.exercise, set);
      }
    }
  }
  return best;
}

export function personalRecords() {
  const best = bestExerciseSets();
  return exerciseList.filter(exercise => best.has(exercise.id))
    .map(exercise => ({ exercise, kg: best.get(exercise.id).kg }))
    .sort((a, b) => a.exercise.name.localeCompare(b.exercise.name, 'es'));
}

export function strengthSeries(id, period, metric = 'load') {
  const start = day(1 - period);
  const history = inRange(exerciseHistory(id), start).reverse();
  if (metric === 'frequency') {
    const size = period <= 30 ? 7 : period <= 90 ? 14 : 30;
    return Array.from({ length: Math.ceil(period / size) }, (_, index) => {
      const first = day(size * index, start);
      const last = day(size - 1, first);
      return { label: formatDate(first), value: inRange(history, first, last).length };
    });
  }
  return history.map(entry => ({ label: formatDate(entry.date), value: exerciseMetrics[metric].get(entry.sets) }));
}

export function wellnessReadings(key, count, end = REFERENCE_DAY, entries = wellness) {
  return inRange(entries, day(1 - count, end), end)
    .filter(entry => Number.isFinite(entry[key]) && (key !== 'heart' || entry.heart > 0));
}

export function wellnessSeries(key, count, end = REFERENCE_DAY, maxPoints = 14) {
  const entries = wellnessReadings(key, count, end);
  const groups = Math.min(maxPoints, entries.length);
  const hourly = key === 'minutes';
  return Array.from({ length: groups }, (_, index) => {
    const from = Math.floor(index * entries.length / groups);
    const to = Math.floor((index + 1) * entries.length / groups);
    const set = entries.slice(from, to);
    return {
      label: formatDate(set.at(-1).date),
      value: mean(set.map(entry => entry[key])) / (hourly ? 60 : 1),
    };
  });
}

export function weightSeries(entries) {
  return entries.map(({ date, weight }) => ({ label: formatDate(date), value: weight }));
}

export function smoothSeries(series, alpha = 0.3) {
  let level;
  return series.map(point => {
    level = level === undefined ? point.value : alpha * point.value + (1 - alpha) * level;
    return { ...point, smooth: level };
  });
}

export function restingHeartRate(entries = wellness, end = REFERENCE_DAY) {
  const readings = wellnessReadings('heart', 7, end, entries);
  const latest = readings.reduce((last, entry) => !last || entry.date > last.date ? entry : last, null);
  return { average: readings.length ? mean(readings.map(entry => entry.heart)) : null, latest };
}

export function weeklyTraining(log, end) {
  const start = day(-6, end);
  return Array.from({ length: 7 }, (_, index) => {
    const date = day(index, start);
    const entries = inRange(log, date, date);
    return {
      label: formatDate(date, { weekday: 'short' }).replace('.', ''),
      value: sum(entries.map(entry => entry.minutes)),
      date,
    };
  });
}

function monday(date) {
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  return day(-((weekday + 6) % 7), date);
}

function trainingTotals(entries) {
  const sets = entries.flatMap(entry => entry.sets);
  return { volume: volume(sets), sets: sets.length, sessions: entries.length };
}

export function trainingProgress(weeks) {
  const start = day((1 - weeks) * 7, monday(REFERENCE_DAY));
  const previousStart = day(-weeks * 7, start);
  const log = sessions();
  const entries = inRange(log, start, REFERENCE_DAY);
  const previous = log.at(-1)?.date <= previousStart ? trainingTotals(inRange(log, previousStart, day(-1, start))) : null;
  const counts = new Map(exerciseList.map(exercise => [exercise.muscle, 0]));
  for (const set of entries.flatMap(entry => entry.sets)) {
    const muscle = exercises[set.exercise]?.muscle;
    if (muscle) counts.set(muscle, counts.get(muscle) + 1);
  }
  const groups = Array.from(counts, ([name, sets]) => ({ name, sets }))
    .sort((a, b) => b.sets - a.sets || a.name.localeCompare(b.name, 'es'));
  const weekly = Array.from({ length: weeks }, (_, index) => {
    const from = day(index * 7, start);
    return { date: from, ...trainingTotals(inRange(entries, from, day(6, from))) };
  });
  return { start, current: trainingTotals(entries), previous, groups, weekly };
}

function bestStrengthEstimates(entries) {
  const best = new Map();
  for (const { sets } of entries) {
    for (const set of sets) {
      const exercise = exercises[set.exercise];
      if (!exercise || exercise.bodyweight || !Number.isFinite(set.kg) || set.kg <= 0 ||
        !Number.isInteger(set.reps)) continue;
      const reps = exercise.alternating ? Math.floor(set.reps / 2) : set.reps;
      if (reps < 1 || reps > 10) continue;
      const estimate = set.kg * (reps === 1 ? 1 : 1 + reps / 30);
      if (!best.has(set.exercise) || estimate > best.get(set.exercise).estimate) {
        best.set(set.exercise, { ...set, estimate });
      }
    }
  }
  return best;
}

export function monthlyStrength(entries, month, today) {
  const previousMonth = adjacentMonth(month, -1);
  const start = month + '-01';
  const previousStart = previousMonth + '-01';
  const inProgress = month === today.slice(0, 7);
  const end = inProgress ? today : day(-1, adjacentMonth(month, 1) + '-01');
  const previousLast = day(-1, start);
  const matchingDay = previousMonth + end.slice(7);
  const previousEnd = inProgress && matchingDay < previousLast ? matchingDay : previousLast;
  const current = inRange(entries, start, end);
  const previous = inRange(entries, previousStart, previousEnd);
  const previousBest = bestStrengthEstimates(previous);
  const exercisesCompared = [];
  for (const [id, after] of bestStrengthEstimates(current)) {
    const before = previousBest.get(id);
    if (before) {
      exercisesCompared.push({ exercise: exercises[id], before, after, change: (after.estimate / before.estimate - 1) * 100 });
    }
  }
  exercisesCompared.sort((a, b) => b.change - a.change || a.exercise.name.localeCompare(b.exercise.name, 'es'));
  const count = exercisesCompared.length;
  const leftMiddle = exercisesCompared[Math.floor((count - 1) / 2)]?.change;
  const rightMiddle = exercisesCompared[Math.floor(count / 2)]?.change;
  return {
    start, end, previousStart, previousEnd, inProgress, exercisesCompared,
    change: count ? (leftMiddle + rightMiddle) / 2 : null,
    currentSessions: current.length, previousSessions: previous.length,
  };
}

function availableSleepWeeks() {
  return [...new Set(wellness.filter(night => Number.isFinite(night.minutes)).map(night => monday(night.date)))].reverse();
}

export let sleepWeeks = availableSleepWeeks();

export function weeklySleep(start) {
  const nights = new Map(inRange(wellness, start, day(6, start)).map(night => [night.date, night.minutes]));
  return Array.from({ length: 7 }, (_, index) => {
    const date = day(index, start);
    return { date, minutes: nights.get(date) ?? null };
  });
}

export function calendarDays(month) {
  const first = month + '-01';
  const date = new Date(first + 'T12:00:00Z');
  const start = monday(first);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const last = day(-1, date.toISOString().slice(0, 10));
  const weeks = Math.ceil((daysBetween(start, last) + 1) / 7);
  return Array.from({ length: weeks * 7 }, (_, index) => day(index, start));
}

export function adjacentMonth(month, offset) {
  const date = new Date(month + '-01T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}
