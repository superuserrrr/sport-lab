import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { chromium } from 'playwright-core';

const base = process.env.SPORTLAB_NAS_URL ?? 'http://127.0.0.1:3180';
const executablePath = process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);

async function snapshot() {
  const response = await fetch(base + '/api/diary');
  assert.equal(response.status, 200);
  return response.json();
}

test('NAS: diario compartido, guardado en HTTP, conflictos y copia de seguridad', async () => {
  const initial = await snapshot();
  const browser = await chromium.launch({ executablePath });
  const errors = [];
  try {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'es-ES' });
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
    const gymSummary = phone.getByRole('article', { name: 'Progresión en el gimnasio', exact: true });
    for (const page of [desktop, phone]) page.on('pageerror', error => errors.push(error.message));
    await desktop.addInitScript(() => Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined }));

    if (!initial.diary.sessions.length) {
      await phone.goto(base + '/#resumen');
      await phone.getByText('Modo local', { exact: true }).waitFor();
      await gymSummary.getByText('No hay sesiones de gimnasio en este periodo.', { exact: true }).waitFor();
      await phone.goto(base + '/#progresion/pr');
      await phone.getByRole('heading', { name: 'Aún no tienes récords', exact: true }).waitFor();
    }

    await desktop.goto(base + '/#ejercicios/peso-muerto-barra');
    await desktop.getByText('Modo local', { exact: true }).waitFor();
    await desktop.getByRole('button', { name: 'Registrar series', exact: true }).click();
    const workout = desktop.getByRole('dialog');
    await workout.getByRole('spinbutton', { name: 'Kg, serie 1, Peso muerto convencional con barra', exact: true }).fill('67.5');
    await workout.getByRole('spinbutton', { name: 'Repeticiones, serie 1, Peso muerto convencional con barra', exact: true }).fill('5');
    await workout.getByRole('checkbox', { name: 'Completar serie 1, Peso muerto convencional con barra', exact: true }).check();
    await workout.getByRole('button', { name: 'Guardar sesión', exact: true }).click();
    await desktop.waitForURL('**/#gimnasio/historial');

    const updated = await snapshot();
    const entry = updated.diary.sessions[0];
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    assert.equal(entry.date, today);
    assert.deepEqual(entry.sets, [{ exercise: 'peso-muerto-barra', kg: 67.5, reps: 5 }]);
    assert.equal(updated.diary.sessions.length, initial.diary.sessions.length + 1);
    assert.match(entry.id, /^[a-f0-9]{32}$/);

    await phone.goto(base + '/#gimnasio/historial');
    await phone.reload();
    const activity = phone.getByRole('button', { name: /Peso muerto convencional con barra.*337,5 kg/ }).first();
    await activity.tap();
    assert.match(await phone.getByRole('dialog').textContent(), /67,5 kg × 5 reps/);
    await phone.keyboard.press('Escape');
    await phone.goto(base + '/#progresion/pr');
    const records = phone.getByRole('list', { name: 'Récords por ejercicio' });
    await records.getByRole('link', { name: 'Peso muerto convencional con barra 67,5 kg', exact: true }).waitFor();
    if (!initial.diary.sessions.length) {
      await phone.goto(base + '/#resumen');
      assert.match(await gymSummary.locator('dl').textContent(), /337,5 kg.*1/s);
      await gymSummary.getByRole('button', { name: 'Músculos', exact: true }).tap();
      const legs = gymSummary.getByRole('listitem').filter({ hasText: 'Pierna' });
      assert.equal(await legs.locator('.muscle-sets').textContent(), '100 % · 1 serie');
    }
    for (const route of ['resumen', 'sueno', 'recuperacion/pulso', 'composicion', 'gimnasio/historial', 'calendario', 'progresion/pr']) {
      await phone.goto(base + '/#' + route);
      await phone.locator('#page-title').waitFor();
      assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, route);
    }
    await phone.goto(base + '/#sueno');
    await phone.getByRole('heading', { name: 'Datos de Garmin', exact: true }).waitFor();

    const stale = await fetch(base + '/api/diary', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: initial.revision, diary: initial.diary }),
    });
    assert.equal(stale.status, 409);
    assert.equal((await snapshot()).diary.sessions[0].id, entry.id);

    await desktop.goto(base + '/#ajustes');
    const filePromise = desktop.waitForEvent('download');
    await desktop.getByRole('link', { name: 'Descargar copia', exact: true }).click();
    const file = await filePromise;
    const backup = JSON.parse(await readFile(await file.path(), 'utf8'));
    assert.equal(backup.schema, 1);
    assert.deepEqual(backup.diary, updated.diary);

    // Adds a test routine after the backup, then restores using the same browser interface as DSM users.
    const extra = { id: randomUUID(), name: 'Rutina temporal de verificación', exercises: ['press'] };
    const external = await fetch(base + '/api/diary', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: updated.revision, diary: { ...updated.diary, routines: [...updated.diary.routines, extra] } }),
    });
    assert.equal(external.status, 200);
    await desktop.reload();
    await desktop.getByRole('button', { name: 'Restaurar una copia', exact: true }).click();
    await desktop.getByLabel('Copia de Sport Lab').setInputFiles({
      name: 'sportlab-copia.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
    });
    await desktop.getByRole('button', { name: 'Restaurar diario', exact: true }).click();
    await desktop.getByText('Diario restaurado.', { exact: true }).waitFor();
    assert.deepEqual((await snapshot()).diary, backup.diary);
    await desktop.goto(base + '/#gimnasio');
    await desktop.getByRole('button', { name: 'Nueva rutina', exact: true }).click();
    await desktop.getByRole('textbox', { name: 'Nombre de la rutina', exact: true }).fill('Rutina temporal de verificación');
    await desktop.getByRole('checkbox', { name: /^Press de pecho en máquina\s*Pecho$/ }).check();
    await desktop.getByRole('checkbox', { name: /^Jalón en máquina Pull Down\s*Espalda$/ }).check();
    await desktop.getByRole('button', { name: 'Subir Jalón en máquina Pull Down', exact: true }).press('Enter');
    await desktop.getByRole('button', { name: 'Guardar rutina', exact: true }).click();
    const removeRoutine = desktop.getByRole('button', { name: 'Eliminar rutina Rutina temporal de verificación', exact: true });
    await removeRoutine.waitFor();
    const reordered = await snapshot();
    assert.deepEqual(reordered.diary.routines.find(routine => routine.name === extra.name).exercises, ['jalon-maquina-pull-down', 'press']);
    assert.deepEqual(reordered.diary.sessions, backup.diary.sessions);
    await removeRoutine.click();
    await desktop.getByRole('dialog', { name: 'Eliminar rutina', exact: true }).getByRole('button', { name: 'Eliminar rutina', exact: true }).click();
    await desktop.getByText('Rutina eliminada.', { exact: true }).waitFor();
    assert.deepEqual((await snapshot()).diary, backup.diary);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('Móvil: registra dos sesiones sin conexión y las sincroniza al recuperar el NAS', async () => {
  const initial = await snapshot();
  const browser = await chromium.launch({ executablePath });
  try {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    let page = await phone.newPage();
    await page.goto(base + '/#ajustes');
    await page.getByRole('heading', { name: 'Configuración', exact: true }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Entrenar sin conexión' }).count(), 0);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await phone.setOffline(true);
    await page.reload();
    for (const weight of ['63', '64']) {
      await page.goto(base + '/#ejercicios/peso-muerto-barra');
      await page.getByRole('button', { name: 'Registrar series', exact: true }).click();
      const form = page.getByRole('dialog');
      await form.getByRole('spinbutton', { name: /Kg, serie 1/ }).fill(weight);
      await form.getByRole('checkbox', { name: /Completar serie 1/ }).press('Space');
      await form.getByRole('button', { name: 'Guardar sesión', exact: true }).press('Enter');
      await page.waitForURL('**/#gimnasio/historial');
    }
    await page.getByText('2 pendientes', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Sincronizar ahora', exact: true }).waitFor();
    assert.equal((await snapshot()).revision, initial.revision);
    await page.close();
    page = await phone.newPage();
    await page.goto(base + '/#gimnasio/historial');
    await page.getByText('2 pendientes', { exact: true }).waitFor();
    const batch = page.waitForRequest(request => request.url().endsWith('/api/diary/sessions') && request.method() === 'POST');
    await phone.setOffline(false);
    const sessions = (await batch).postDataJSON().sessions;
    assert.deepEqual(sessions.map(session => session.sets[0].kg).sort(), [63, 64]);
    await page.getByText('Modo local', { exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Sincronizar ahora', exact: true }).count(), 0);
    const updated = await snapshot();
    assert.equal(updated.diary.sessions.length, initial.diary.sessions.length + 2);
    const replay = await fetch(base + '/api/diary/sessions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessions }),
    });
    assert.equal(replay.status, 200);
    assert.deepEqual(await replay.json(), updated);
  } finally {
    await browser.close();
  }
});

test('Móvil: vuelve a entrar por el túnel si la sesión caduca mientras el diario está en caché', async () => {
  const browser = await chromium.launch({ executablePath });
  try {
    const phone = await browser.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
    let authorized = true;
    const login = { status: 302, headers: { Location: '/tunnel-login' } };
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short' }).format(new Date());
    await phone.route('**/api/diary', route => authorized ? route.continue() : route.fulfill(login));
    await phone.route('**/api/garmin', route => authorized ? route.fulfill({ json: {
      configured: true, canConfigure: true, data: { wellness: [{ date, battery: 85 }] },
    } }) : route.fulfill(login));
    await phone.route('**/reconectar', route => authorized ? route.continue() : route.fulfill({
      contentType: 'text/html; charset=utf-8', body: '<h1>Sesión del túnel caducada</h1><a href="/tunnel-return">Entrar en el túnel</a>',
    }));
    await phone.route('**/tunnel-return', route => {
      authorized = true;
      return route.fulfill({ status: 303, headers: { Location: '/reconectar' } });
    });

    const page = await phone.newPage();
    await page.goto(base + '/#resumen');
    await page.getByText('Modo local', { exact: true }).waitFor();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    authorized = false;
    await page.reload();
    await page.getByText('Diario sin actualizar', { exact: true }).waitFor();
    const reconnect = page.getByRole('link', { name: 'Volver a conectar', exact: true });
    await reconnect.waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await reconnect.tap();
    await page.getByRole('heading', { name: 'Sesión del túnel caducada', exact: true }).waitFor();
    await page.getByRole('link', { name: 'Entrar en el túnel', exact: true }).tap();
    await page.waitForURL('**/#resumen');
    await page.getByText('Modo local', { exact: true }).waitFor();
    const recovery = page.getByRole('link').filter({ has: page.getByText('Recuperación', { exact: true }) });
    await recovery.getByText('85 %', { exact: true }).waitFor();
    assert.equal(await reconnect.count(), 0);
  } finally {
    await browser.close();
  }
});

test('Móvil: carga Garmin aunque el diario no responda y reintenta al volver a la app', async () => {
  const browser = await chromium.launch({ executablePath });
  try {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await phone.newPage();
    await page.goto(base + '/#sueno');
    await page.getByText('Modo local', { exact: true }).waitFor();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

    await phone.route('**/api/diary', route => route.fulfill({ status: 504, json: { error: 'Diario temporalmente inaccesible' } }));
    let restored = false;
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short' }).format(new Date());
    const lastSyncAt = date + 'T12:34:00.000Z';
    const dateAgo = days => new Date(Date.parse(date) - days * 86_400_000).toISOString().slice(0, 10);
    await phone.route('**/api/garmin', route => restored ?
      route.fulfill({ json: { configured: true, canConfigure: true, data: {
        wellness: [
          { date: dateAgo(60), weight: 71.235 },
          { date: dateAgo(25), weight: 69.6 },
          { date: dateAgo(10), weight: 69.8 },
          { date, weight: 70.023, minutes: 435, rem: 100, deep: 72, light: 263, awake: 18, score: 84 },
        ],
        partial: false,
        lastSyncAt,
      } } }) :
      route.fulfill({ status: 502, contentType: 'text/html', body: '<p>Respuesta temporal del túnel</p>' }));

    await page.reload();
    await page.getByText('No se pudo consultar la conexión con Garmin.', { exact: true }).waitFor({ timeout: 5000 });
    restored = true;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    const night = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Última noche', exact: true }) });
    await night.getByText('7 h 15 min', { exact: true }).waitFor({ timeout: 5000 });
    await page.getByText('Diario sin actualizar', { exact: true }).waitFor();

    await page.goto(base + '/#composicion');
    const metric = label => page.getByRole('article').filter({ has: page.getByText(label, { exact: true }) });
    const metricValue = label => metric(label).locator('.metric-value').textContent();
    assert.equal(await metricValue('Peso actual'), '70,02 kg');
    assert.equal(await metricValue('Cambio del periodo'), '+0,42 kg');
    assert.equal(await metricValue('Peso medio'), '69,81 kg');
    await metric('Peso medio').getByText('3 pesajes', { exact: true }).waitFor();
    assert.match(await page.locator('.plot-readout').textContent(), /· 70,02 kg$/);

    const periods = page.getByRole('group', { name: 'Periodo de peso', exact: true });
    await periods.getByRole('button', { name: '7 días', exact: true }).tap();
    assert.equal(await metricValue('Cambio del periodo'), '—');
    await metric('Peso medio').getByText('1 pesaje', { exact: true }).waitFor();
    await periods.getByRole('button', { name: '6 meses', exact: true }).tap();
    assert.equal(await metricValue('Cambio del periodo'), '-1,21 kg');
    assert.equal(await metricValue('Peso medio'), '70,16 kg');

    await page.goto(base + '/#resumen');
    const weight = page.getByRole('link').filter({ has: page.getByText('Peso corporal', { exact: true }) });
    assert.equal(await weight.locator('.metric-value').textContent(), '70,02 kg');
    await page.goto(base + '/#ajustes');
    const lastSync = page.getByText('Última consulta a Garmin', { exact: false });
    await lastSync.waitFor();
    assert.equal(await lastSync.locator('time').getAttribute('datetime'), lastSyncAt);
  } finally {
    await browser.close();
  }
});
