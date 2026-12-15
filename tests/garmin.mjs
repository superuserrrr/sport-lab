import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { openGarmin } from '../garmin.mjs';

test('Garmin: acepta el token en texto plano y reutiliza su autorización', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'sportlab-garmin-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  const apiKey = 'clave-personal-ficticia';
  const bearer = 'token-devuelto-en-texto-plano';
  let concurrent = 0;
  let peak = 0;
  const calls = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.pathname.endsWith('/personal-api-key/token')) {
      assert.equal(options.method, 'POST');
      assert.equal(options.headers.Authorization, `ApiKey ${apiKey}`);
      if (options.headers.Accept !== '*/*') return new Response(null, { status: 406 });
      return new Response(bearer, { headers: { 'Content-Type': 'text/plain' } });
    }
    assert.equal(options.headers.Authorization, `Bearer ${bearer}`);
    concurrent++;
    peak = Math.max(peak, concurrent);
    await Promise.resolve();
    concurrent--;
    return Response.json([]);
  });
  const path = join(directory, 'garmin.key');
  const garmin = await openGarmin(path);
  await garmin.connect(apiKey);
  assert.equal(garmin.configured(), true);
  assert.equal(await readFile(path, 'utf8'), apiKey);
  const [snapshot, concurrentRead] = await Promise.all([garmin.read(), garmin.read()]);
  assert.equal(snapshot.partial, false);
  assert.equal(peak, 3);
  assert.equal(calls.mock.calls.length, 10);
  assert.strictEqual(snapshot, concurrentRead);
  assert.equal((await garmin.read()).lastSyncAt, snapshot.lastSyncAt);
  assert.ok(Number.isFinite(Date.parse(snapshot.lastSyncAt)));
  assert.equal(calls.mock.calls.filter(call => call.arguments[0].pathname.endsWith('/token')).length, 1);
});

test('Garmin: convierte los pesajes diarios de gramos a kilogramos', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'sportlab-garmin-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('/personal-api-key/token')) return new Response('token-de-prueba');
    if (url.pathname.startsWith('/weight-service/weight/range/')) {
      return Response.json({ dailyWeightSummaries: [
        { summaryDate: '2026-12-05', latestWeight: { weight: 70_023 } },
        { summaryDate: '2026-11-13', latestWeight: { weight: 69_600 } },
        { summaryDate: '2026-12-06', latestWeight: { weight: 0 } },
        { summaryDate: '2026-12-07', latestWeight: { weight: '70023' } },
        { summaryDate: '2026-12-08' },
      ] });
    }
    return Response.json([]);
  });
  const garmin = await openGarmin(join(directory, 'garmin.key'));
  await garmin.connect('clave-personal-ficticia');

  const { wellness } = await garmin.read();
  assert.deepEqual(wellness.filter(row => Number.isFinite(row.weight)), [
    { date: '2026-11-13', weight: 69.6 },
    { date: '2026-12-05', weight: 70.023 },
  ]);
});

test('Garmin: consulta las lecturas de bienestar separadas del diario de fuerza', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'sportlab-garmin-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  const date = '2026-12-06';
  const calls = t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('/personal-api-key/token')) return new Response('token-de-prueba');
    if (url.pathname.endsWith('/dailysummaries')) {
      return Response.json({ data: [{ calendarDate: date, bodyBattery: { latestValue: 75 } }] });
    }
    if (url.pathname.includes('/hrv-service/')) {
      return Response.json({ hrvSummaries: [{ calendarDate: date, lastNightAvg: 48 }] });
    }
    if (url.pathname.includes('/sleep-service/')) {
      return Response.json([{ calendarDate: date, sleepTimeSeconds: 27_000 }]);
    }
    return Response.json([]);
  });
  const garmin = await openGarmin(join(directory, 'garmin.key'));
  await garmin.connect('clave-personal-ficticia');
  const snapshot = await garmin.read();
  assert.equal(snapshot.wellness[0].battery, 75);
  assert.equal(snapshot.wellness[0].hrv, 48);
  assert.equal(snapshot.wellness[0].minutes, 450);
  assert.equal(snapshot.partial, false);
  assert.equal(Object.hasOwn(snapshot, 'activities'), false);
  assert.equal(calls.mock.calls.some(call => /activitylist-service|\/maxmet\//.test(call.arguments[0].pathname)), false);
});

test('Garmin: conserva la conexión previa al rechazar una clave y muestra el estado HTTP', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'sportlab-garmin-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  const path = join(directory, 'garmin.key');
  const retainedKey = 'clave-personal-de-prueba';
  const rejectedKey = 'otra-clave-de-prueba';
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    if (options.headers.Authorization === `ApiKey ${retainedKey}`) {
      return Response.json({ access_token: 'token-de-prueba', expires_in: 3600 });
    }
    return new Response('detalle interno que no debe mostrarse', { status: 429 });
  });
  const garmin = await openGarmin(path);
  await garmin.connect(retainedKey);
  await assert.rejects(garmin.connect(rejectedKey), error => {
    assert.match(error.message, /HTTP 429/);
    assert.doesNotMatch(error.message, /detalle interno|otra-clave-de-prueba/);
    return true;
  });
  assert.equal(garmin.configured(), true);
  assert.equal(await readFile(path, 'utf8'), retainedKey);
});

test('Garmin: migra la clave guardada al cifrado opcional y conserva el fichero si falta la clave de cifrado', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'sportlab-garmin-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  const path = join(directory, 'garmin.key');
  const apiKey = 'clave-personal-ficticia';
  const encryptionKey = Buffer.alloc(32, 7).toString('base64');
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.pathname.endsWith('/personal-api-key/token')) {
      assert.equal(options.headers.Authorization, `ApiKey ${apiKey}`);
      return new Response('token-de-prueba');
    }
    return Response.json([]);
  });
  await writeFile(path, apiKey, { mode: 0o600 });
  const garmin = await openGarmin(path, encryptionKey);
  assert.equal(garmin.configured(), true);
  const encrypted = await readFile(path, 'utf8');
  assert.match(encrypted, /^sportlab-encrypted-v1:/);
  assert.equal(encrypted.includes(apiKey), false);
  assert.equal((await stat(path)).mode & 0o777, 0o600);
  const reopened = await openGarmin(path, encryptionKey);
  assert.equal((await reopened.read()).partial, false);
  const missingKey = await openGarmin(path);
  await assert.rejects(missingKey.read(), /SPORTLAB_GARMIN_ENCRYPTION_KEY/);
  await assert.rejects(missingKey.connect(apiKey), /SPORTLAB_GARMIN_ENCRYPTION_KEY/);
  assert.equal(await readFile(path, 'utf8'), encrypted);
});
