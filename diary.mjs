import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { demoRoutines, exercises } from './public/js/data.js';

function validName(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 160;
}

function validId(value) {
  return typeof value === 'string' && /^[a-z0-9-]{1,80}$/i.test(value);
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validSet(set) {
  return set && Object.hasOwn(exercises, set.exercise) &&
    Number.isFinite(set.kg) && set.kg >= 0 && set.kg <= 999 &&
    Number.isInteger(set.reps) && set.reps >= 1 && set.reps <= 100;
}

function validSession(session) {
  return session && validId(session.id) && validName(session.title) && validDate(session.date) &&
    Number.isInteger(session.minutes) && session.minutes >= 0 &&
    Array.isArray(session.sets) && session.sets.length > 0 && session.sets.every(validSet);
}

function validSessions(sessions) {
  return Array.isArray(sessions) && sessions.every(validSession) &&
    new Set(sessions.map(session => session.id)).size === sessions.length;
}

function validDiary(diary) {
  if (!diary || !Array.isArray(diary.routines) || !validSessions(diary.sessions)) return false;
  if (diary.hiddenActivities !== undefined && (!Array.isArray(diary.hiddenActivities) ||
    !diary.hiddenActivities.every(id => typeof id === 'string' && /^garmin-\d+$/.test(id)))) return false;
  return diary.routines.every(routine =>
    routine && validId(routine.id) && validName(routine.name) &&
    (routine.days === undefined || validName(routine.days)) &&
    Array.isArray(routine.exercises) && routine.exercises.length > 0 &&
    routine.exercises.every(id => Object.hasOwn(exercises, id))) &&
    new Set(diary.routines.map(routine => routine.id)).size === diary.routines.length;
}

export function openDiary(filename) {
  mkdirSync(dirname(filename), { recursive: true });
  const database = new DatabaseSync(filename);
  database.exec(`
    CREATE TABLE IF NOT EXISTS diary (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      revision INTEGER NOT NULL,
      content TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS synced_sessions (
      id TEXT PRIMARY KEY NOT NULL
    );
  `);
  database.prepare('INSERT OR IGNORE INTO diary VALUES (1, 0, ?)').run(JSON.stringify({
    routines: demoRoutines, sessions: [],
  }));
  const select = database.prepare('SELECT revision, content FROM diary WHERE id = 1');
  const update = database.prepare('UPDATE diary SET revision = revision + 1, content = ? WHERE id = 1 AND revision = ?');
  const acknowledge = database.prepare('INSERT OR IGNORE INTO synced_sessions VALUES (?)');

  function read() {
    const row = select.get();
    return { revision: row.revision, diary: JSON.parse(row.content) };
  }

  return {
    read,
    write(revision, diary) {
      if (!Number.isSafeInteger(revision) || revision < 0 || !validDiary(diary)) return 'invalid';
      const { routines, sessions, hiddenActivities } = diary;
      const content = JSON.stringify({ routines, sessions, ...(hiddenActivities?.length ? { hiddenActivities } : {}) });
      return update.run(content, revision).changes === 1 ? 'saved' : 'conflict';
    },
    appendSessions(sessions) {
      if (!validSessions(sessions) || !sessions.length) return null;
      database.exec('BEGIN IMMEDIATE');
      try {
        const snapshot = read();
        const existing = new Set(snapshot.diary.sessions.map(session => session.id));
        // Keep the receipt even if the workout is later deleted from the diary.
        const added = sessions.filter(session => acknowledge.run(session.id).changes && !existing.has(session.id));
        if (added.length) {
          snapshot.diary.sessions = [...added, ...snapshot.diary.sessions];
          update.run(JSON.stringify(snapshot.diary), snapshot.revision);
          snapshot.revision++;
        }
        database.exec('COMMIT');
        return snapshot;
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

export async function readJson(request, maximum = 25 * 1024 * 1024) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length <= maximum) chunks.push(chunk);
  }
  if (length > maximum) return { error: 413 };
  try {
    return { value: JSON.parse(Buffer.concat(chunks).toString('utf8')) };
  } catch {
    return { error: 400 };
  }
}
