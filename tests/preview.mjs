import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright-core';

const base = process.env.SPORTLAB_URL ?? 'http://127.0.0.1:3000';
const executablePath = process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
let browser;

before(async () => {
  browser = await chromium.launch({ executablePath });
});
after(async () => {
  await browser?.close();
});

async function snapshot(page, name) {
  const directory = process.env.SPORTLAB_SCREENSHOTS;
  if (!directory) return;
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: resolve(directory, name) });
}

async function open(page, hash = '') {
  const response = await page.goto(base + '/' + hash);
  assert.equal(response.status(), 200);
  await page.locator('#page-title').waitFor();
}

test('Gimnasio de escritorio: guardar series, persistencia y progresión', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'es-ES' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await open(page);
    assert.equal(await page.locator('#page-title').textContent(), 'Resumen');
    const training = page.getByRole('region', { name: 'Entrenar' });
    assert.equal(await training.evaluate(panel => getComputedStyle(panel).backgroundImage), 'none');
    const start = training.getByRole('button', { name: 'Iniciar entrenamiento' });
    const routine = training.getByLabel('Rutina de entrenamiento');
    assert.equal(await routine.inputValue(), '');
    assert.equal(await start.isDisabled(), true);
    await routine.focus();
    await routine.selectOption({ label: 'Dorsal y tríceps' });
    assert.equal(await routine.evaluate(control => control === document.activeElement), true);
    assert.match(await training.textContent(), /2 ejercicios/);
    await start.press('Enter');
    await page.getByRole('dialog', { name: 'Dorsal y tríceps' }).waitFor();
    await page.keyboard.press('Escape');
    const gymSummary = page.getByRole('article', { name: 'Progresión en el gimnasio', exact: true });
    const gymPeriod = gymSummary.getByRole('group', { name: 'Periodo de gimnasio' });
    const gymView = gymSummary.getByRole('group', { name: 'Vista del gimnasio' });
    assert.match(await gymSummary.locator('dl').textContent(), /71[.\s]?175 kg.*21/s);
    assert.match(await gymSummary.locator('output').textContent(), /15[.\s]?156 kg/);
    await gymView.getByRole('button', { name: 'Sesiones', exact: true }).press('Enter');
    assert.match(await gymSummary.locator('output').textContent(), /4 sesiones/);
    await gymPeriod.getByRole('button', { name: '4 sem.', exact: true }).press('Enter');
    assert.equal(await gymSummary.locator('[data-point]').count(), 4);
    assert.match(await gymSummary.locator('dl').textContent(), /45[.\s]?475 kg.*13/s);
    await gymPeriod.getByRole('button', { name: '12 sem.', exact: true }).press('Enter');
    await gymView.getByRole('button', { name: 'Volumen', exact: true }).press('Enter');
    await page.evaluate(() => document.fonts.ready);
    await snapshot(page, 'resumen.png');
    const pulse = page.getByRole('link', { name: /Pulso en reposo/ });
    const pulseText = await pulse.textContent();
    assert.match(pulseText, /60 lpm.*Media de 7 días · Última: 57 lpm/s);
    await page.getByLabel('Periodo del resumen').selectOption('previous');
    assert.match(await page.getByRole('heading', { name: 'Actividad semanal' }).locator('..').textContent(), /23 nov.*29 nov/);
    assert.equal(await pulse.textContent(), pulseText);
    await pulse.press('Enter');
    await page.waitForURL('**/#recuperacion/pulso');
    await page.getByRole('heading', { name: 'Pulso en reposo', exact: true }).waitFor();
    assert.match(await page.locator('.plot-readout').textContent(), /6 dic · 57 lpm/);
    await page.goBack();
    await pulse.waitFor();
    await page.getByRole('link', { name: 'Progresión', exact: true }).click();
    const trainingChart = page.getByRole('article', { name: 'Evolución semanal' });
    await trainingChart.waitFor();
    assert.equal(await trainingChart.locator('[data-point]').count(), 12);
    const period = page.getByRole('group', { name: 'Periodo global' });
    await period.getByRole('button', { name: '4 sem.', exact: true }).click();
    assert.equal(await trainingChart.locator('[data-point]').count(), 4);
    await trainingChart.getByRole('button', { name: 'Series', exact: true }).click();
    assert.match(await trainingChart.locator('output').textContent(), /27 series/);
    await period.getByRole('button', { name: '24 sem.', exact: true }).click();
    assert.equal(await page.getByText('Historial anterior insuficiente', { exact: true }).count(), 3);
    await page.getByRole('link', { name: 'Por ejercicio', exact: true }).click();
    await page.getByRole('combobox', { name: 'Ejercicio', exact: true }).waitFor();
    const recordsTab = page.getByRole('link', { name: 'PR · Récords personales', exact: true });
    await recordsTab.press('Enter');
    const records = page.getByRole('list', { name: 'Récords por ejercicio' });
    const bench = records.getByRole('link', { name: /^Press de pecho en máquina/ });
    const earlierRecord = await bench.locator('.record-load').textContent();
    assert.equal(await recordsTab.getAttribute('aria-current'), 'page');
    assert.equal(await records.getByRole('link', { name: /Peso muerto convencional/ }).count(), 0);
    await bench.locator('img').evaluate(image => image.decode());
    await page.getByRole('link', { name: 'Gimnasio', exact: true }).click();
    await page.getByRole('button', { name: 'Nueva rutina' }).click();
    await page.getByRole('textbox', { name: 'Nombre de la rutina' }).fill('Rutina de prueba');
    await page.getByRole('checkbox', { name: /^Press de pecho en máquina\s*Pecho$/ }).check();
    await page.getByRole('button', { name: 'Guardar rutina' }).click();
    await page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Rutina de prueba' }) })
      .getByRole('button', { name: 'Iniciar', exact: true }).click();
    await page.getByRole('button', { name: 'Guardar sesión' }).click();
    assert.match(await page.locator('#workout-form .form-error').textContent(), /Marca al menos una serie/);
    await page.getByRole('spinbutton', { name: 'Kg, serie 1, Press de pecho en máquina', exact: true }).fill('82.5');
    await page.getByRole('spinbutton', { name: 'Repeticiones, serie 1, Press de pecho en máquina', exact: true }).fill('8');
    await page.getByRole('checkbox', { name: 'Completar serie 1, Press de pecho en máquina', exact: true }).check();
    await page.getByRole('button', { name: 'Añadir serie' }).click();
    await page.getByRole('spinbutton', { name: 'Kg, serie 4, Press de pecho en máquina', exact: true }).fill('80');
    await page.getByRole('spinbutton', { name: 'Repeticiones, serie 4, Press de pecho en máquina', exact: true }).fill('10');
    await page.getByRole('checkbox', { name: 'Completar serie 4, Press de pecho en máquina', exact: true }).check();
    assert.match(await page.locator('.workout-summary').textContent(), /2 series.*1[.\s]?460 kg de volumen/);
    await page.getByRole('button', { name: 'Guardar sesión' }).click();
    await page.waitForURL('**/#gimnasio/historial');
    await page.getByRole('navigation', { name: 'Gimnasio', exact: true }).getByRole('link', { name: 'Rutinas' }).click();
    const removeRoutine = page.getByRole('button', { name: 'Eliminar rutina Rutina de prueba', exact: true });
    await removeRoutine.press('Enter');
    const deletion = page.getByRole('dialog', { name: 'Eliminar rutina', exact: true });
    await deletion.getByRole('button', { name: 'Cancelar', exact: true }).press('Enter');
    await removeRoutine.waitFor();
    await removeRoutine.click();
    await deletion.getByRole('button', { name: 'Eliminar rutina', exact: true }).click();
    await page.reload();
    await page.getByRole('heading', { name: 'Gimnasio', exact: true }).waitFor();
    assert.equal(await removeRoutine.count(), 0);
    await page.getByRole('link', { name: 'Historial de fuerza', exact: true }).click();
    await page.goto(base + '/#progresion/pr');
    assert.equal(await bench.locator('.record-load').textContent(), '82,5 kg');
    await page.goto(base + '/#gimnasio/historial');
    await page.getByRole('button', { name: /Rutina de prueba.*2 series/ }).click();
    assert.match(await page.getByRole('dialog').textContent(), /82,5 kg × 8 reps/);
    assert.match(await page.getByRole('dialog').textContent(), /80 kg × 10 reps/);
    await page.getByRole('dialog').getByRole('link', { name: 'Press de pecho en máquina' }).click();
    await page.waitForURL('**/#ejercicios/press');
    assert.match(await page.getByRole('article').filter({ hasText: 'Récord de carga' }).textContent(), /82,5 kg/);
    await page.getByRole('button', { name: 'Registrar series', exact: true }).press('Enter');
    await page.getByRole('dialog').getByText('Mejor serie 82,5 kg × 8 reps', { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    const chart = page.getByRole('group', { name: 'Métrica del ejercicio' });
    await chart.getByRole('button', { name: 'Volumen', exact: true }).click();
    assert.match(await page.locator('.plot-readout').textContent(), /1[.\s]?460 kg/);
    await page.getByRole('link', { name: 'Biblioteca de ejercicios', exact: true }).click();
    const catalogueImages = page.locator('#exercise-grid img');
    await catalogueImages.first().waitFor();
    await catalogueImages.first().evaluate(image => image.decode());
    assert.equal(await catalogueImages.count(), 69);
    await snapshot(page, 'biblioteca.png');
    await page.getByRole('searchbox', { name: 'Buscar ejercicios' }).fill('jalon al pecho');
    assert.equal(await page.locator('#exercise-grid .exercise-card').count(), 1);
    assert.match(await page.locator('#exercise-grid').textContent(), /Jalón al pecho/);
    await page.getByRole('link', { name: 'Progresión', exact: true }).click();
    await trainingChart.waitFor();
    const totals = page.getByRole('region', { name: 'Totales de fuerza' });
    assert.match(await totals.getByRole('article').filter({ hasText: 'Volumen total' }).locator('.metric-value').textContent(), /72[.\s]?635 kg/);
    assert.equal(await totals.getByRole('article').filter({ hasText: 'Series completadas' }).locator('.metric-value').textContent(), '137');
    assert.equal(await totals.getByRole('article').filter({ hasText: 'Sesiones de fuerza' }).locator('.metric-value').textContent(), '22');
    const groups = page.getByRole('article', { name: 'Series por grupo muscular' });
    assert.equal(await groups.getByRole('listitem').filter({ hasText: 'Pecho' }).locator('.muscle-sets').textContent(), '26 series');
    await snapshot(page, 'progresion.png');
    await page.goto(base + '/#resumen');
    await gymSummary.waitFor();
    assert.match(await gymSummary.locator('dl').textContent(), /72[.\s]?635 kg.*22/s);
    await page.getByRole('link', { name: 'Actividades', exact: true }).click();
    await page.getByRole('button', { name: /Rutina de prueba.*2 series/ }).click();
    await page.getByRole('button', { name: 'Eliminar entrenamiento', exact: true }).click();
    await page.getByRole('dialog', { name: 'Eliminar entrenamiento', exact: true }).getByRole('button', { name: 'Eliminar entrenamiento', exact: true }).click();
    await page.reload();
    await page.getByRole('heading', { name: 'Historial de actividades', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: /Rutina de prueba.*2 series/ }).count(), 0);
    await page.goto(base + '/#progresion/pr');
    assert.equal(await bench.locator('.record-load').textContent(), earlierRecord);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('Rutinas en móvil: mover un ejercicio al segundo puesto y entrenar en ese orden', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
  try {
    await open(page, '#gimnasio');
    const routine = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Pecho y bíceps', exact: true }) });
    const original = await routine.getByRole('link').allTextContents();
    const editor = page.getByRole('dialog', { name: 'Editar rutina' });
    const order = editor.getByRole('list', { name: 'Ejercicios en orden' }).locator('.routine-order-row > span');
    const search = editor.getByRole('searchbox', { name: 'Buscar ejercicios para la rutina' });
    const exercise = 'Hip thrust en máquina';
    const up = editor.getByRole('button', { name: `Subir ${exercise}`, exact: true });
    const down = editor.getByRole('button', { name: `Bajar ${exercise}`, exact: true });

    await routine.getByRole('button', { name: 'Editar Pecho y bíceps', exact: true }).tap();
    assert.deepEqual(await order.allTextContents(), original);
    assert.equal(await editor.getByRole('button', { name: `Subir ${original[0]}`, exact: true }).isDisabled(), true);
    await search.fill('hiptrust');
    await editor.getByRole('checkbox', { name: /Hip thrust en máquina/ }).check();
    assert.deepEqual(await order.allTextContents(), [...original, exercise]);
    assert.equal(await down.isDisabled(), true);

    await up.tap();
    assert.equal(await up.evaluate(control => document.activeElement === control), true);
    await up.press('Space');
    const expected = [original[0], exercise, ...original.slice(1)];
    assert.deepEqual(await order.allTextContents(), expected);
    assert.equal(await editor.getByRole('status').textContent(), `${exercise} en la posición 2 de 4.`);
    await search.fill('sentadilla');
    assert.deepEqual(await order.allTextContents(), expected);
    await editor.getByRole('button', { name: 'Guardar rutina', exact: true }).tap();
    await editor.waitFor({ state: 'hidden' });

    await page.reload();
    await routine.getByRole('heading').waitFor();
    assert.deepEqual(await routine.getByRole('link').allTextContents(), expected);
    await routine.getByRole('button', { name: 'Iniciar', exact: true }).tap();
    assert.deepEqual(await page.locator('#workout-form h3').allTextContents(), expected);
    await page.locator('.workout-exercise[data-exercise="press"]').getByText('Mejor serie 70 kg × 8 reps', { exact: true }).waitFor();
    assert.equal(await page.locator('.workout-exercise').filter({ has: page.getByRole('heading', { name: exercise, exact: true }) }).locator('.workout-record').count(), 0);
    await page.keyboard.press('Escape');

    await routine.getByRole('button', { name: 'Editar Pecho y bíceps', exact: true }).tap();
    await down.tap();
    assert.deepEqual(await order.allTextContents(), [original[0], original[1], exercise, original[2]]);
    await editor.getByRole('button', { name: 'Cancelar', exact: true }).tap();
    assert.deepEqual(await routine.getByRole('link').allTextContents(), expected);
  } finally {
    await page.close();
  }
});

test('Resumen en móvil: reparte las series por músculo y periodo', async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
  try {
    await open(page, '#resumen');
    const summary = page.getByRole('article', { name: 'Progresión en el gimnasio', exact: true });
    const muscles = summary.getByRole('button', { name: 'Músculos', exact: true });
    await muscles.tap();
    assert.equal(await muscles.getAttribute('aria-pressed'), 'true');
    const chest = summary.getByRole('listitem').filter({ hasText: 'Pecho' });
    const glutes = summary.getByRole('listitem').filter({ hasText: 'Glúteos' });
    assert.equal(await chest.locator('.muscle-sets').textContent(), '17,8 % · 24 series');
    assert.equal(await glutes.locator('.muscle-sets').textContent(), '0 % · 0 series');
    await summary.getByRole('button', { name: '24 sem.', exact: true }).tap();
    assert.equal(await chest.locator('.muscle-sets').textContent(), '17,2 % · 30 series');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  } finally {
    await page.close();
  }
});

test('Entrenamiento en móvil: usa las repeticiones de la mayor carga registrada', async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
  try {
    await page.addInitScript(() => {
      localStorage.setItem('sport-lab-demo-v1', JSON.stringify({ sessions: [
        { id: 'latest-workout', title: 'Sesión reciente', minutes: 25, date: '2026-12-05', sets: [
          { exercise: 'curl-martillo-alterno', kg: 10, reps: 12 }, { exercise: 'flexiones', kg: 0, reps: 15 },
        ] },
        { id: 'older-workout', title: 'Sesión anterior', minutes: 30, date: '2026-11-13', sets: [
          { exercise: 'curl-martillo-alterno', kg: 12.5, reps: 6 }, { exercise: 'curl-martillo-alterno', kg: 12.5, reps: 8 },
          { exercise: 'flexiones', kg: 0, reps: 20 },
        ] },
      ] }));
    });
    await open(page, '#ejercicios/curl-martillo-alterno');
    await page.getByRole('button', { name: 'Registrar series', exact: true }).tap();
    const workout = page.getByRole('dialog');
    await workout.getByText('Mejor serie 12,5 kg por mancuerna × 8 reps por brazo', { exact: true }).waitFor();
    assert.equal(await workout.locator('.set-previous').first().textContent(), '10 × 12');
    assert.equal(await workout.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth), true);
    await page.keyboard.press('Escape');
    await page.goto(base + '/#ejercicios/flexiones');
    await page.getByRole('button', { name: 'Registrar series', exact: true }).tap();
    await workout.getByText('Mejor serie Sin lastre · 20 reps', { exact: true }).waitFor();
  } finally {
    await page.close();
  }
});

test('Biblioteca en móvil: filtrar, añadir un ejercicio y guardar su primera serie', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await open(page, '#ejercicios');
    const equipment = page.getByRole('combobox', { name: 'Equipo', exact: true });
    const muscle = page.getByRole('combobox', { name: 'Grupo muscular', exact: true });
    const search = page.getByRole('searchbox', { name: 'Buscar ejercicios' });
    await equipment.selectOption('Polea');
    await muscle.selectOption('Bíceps');
    assert.equal(await page.locator('#exercise-grid .exercise-card').count(), 8);
    await muscle.selectOption('Tríceps');
    assert.equal(await page.locator('#exercise-grid .exercise-card').count(), 10);
    await muscle.selectOption('all');
    await equipment.selectOption('Multipower');
    assert.equal(await page.locator('#exercise-grid .exercise-card').count(), 5);
    await search.fill('front squad');
    assert.equal(await page.locator('#exercise-grid .exercise-card').count(), 1);
    await page.locator('#exercise-grid .exercise-card').click();
    await page.getByRole('heading', { name: 'Sentadilla frontal en multipower', exact: true }).waitFor();
    const guide = page.getByRole('region', { name: 'Cómo se hace' });
    assert.match(await guide.textContent(), /parte delantera de los hombros/);
    await guide.locator('img').evaluate(image => image.decode());
    await page.getByText('Aún no hay series registradas para este ejercicio.').waitFor();
    await page.getByRole('button', { name: 'Añadir a rutina' }).click();
    const routinePicker = page.getByRole('dialog', { name: 'Añadir a rutina' });
    await routinePicker.getByRole('combobox', { name: 'Rutina', exact: true }).selectOption('dia-3');
    await routinePicker.getByRole('button', { name: 'Añadir ejercicio' }).click();
    assert.match(await page.locator('#toast').textContent(), /Ejercicio añadido a Pierna/);

    await page.goto(base + '/#gimnasio');
    await page.getByRole('heading', { name: 'Gimnasio', exact: true }).waitFor();
    const routine = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Pierna', exact: true }) });
    assert.equal(await routine.getByRole('link', { name: 'Sentadilla frontal en multipower', exact: true }).count(), 1);
    await routine.getByRole('button', { name: 'Editar Pierna' }).click();
    const editor = page.getByRole('dialog', { name: 'Editar rutina' });
    await editor.getByRole('searchbox', { name: 'Buscar ejercicios para la rutina' }).fill('hiptrust');
    assert.equal(await editor.getByRole('checkbox').count(), 1);
    await editor.getByRole('checkbox', { name: /Hip thrust en máquina/ }).check();
    await editor.getByRole('button', { name: 'Guardar rutina' }).click();
    assert.equal(await routine.getByRole('link', { name: 'Prensa de piernas inclinada', exact: true }).count(), 1);
    assert.equal(await routine.getByRole('link', { name: 'Hip thrust en máquina', exact: true }).count(), 1);
    await routine.getByRole('button', { name: 'Iniciar', exact: true }).click();
    const firstLoad = page.getByRole('spinbutton', { name: 'Kg, serie 1, Sentadilla frontal en multipower', exact: true });
    assert.equal(await firstLoad.inputValue(), '0');
    await firstLoad.fill('45');
    await page.getByRole('spinbutton', { name: 'Repeticiones, serie 1, Sentadilla frontal en multipower', exact: true }).fill('8');
    await page.getByRole('checkbox', { name: 'Completar serie 1, Sentadilla frontal en multipower', exact: true }).check();
    await page.getByRole('button', { name: 'Guardar sesión' }).click();
    await page.waitForURL('**/#gimnasio/historial');
    await page.goto(base + '/#ejercicios/multipower-sentadilla-frontal');
    const record = page.getByRole('article').filter({ hasText: 'Récord de carga' }).locator('.metric-value');
    await record.waitFor();
    assert.match(await record.textContent(), /45 kg/);
    await page.goto(base + '/#ejercicios/curl-martillo-alterno');
    await page.getByRole('button', { name: 'Registrar series', exact: true }).tap();
    await page.getByRole('spinbutton', { name: /Kg por mancuerna, serie 1,/ }).fill('12');
    await page.getByRole('spinbutton', { name: /Repeticiones por brazo, serie 1,/ }).fill('10');
    await page.getByRole('checkbox', { name: /Completar serie 1,/ }).check();
    assert.match(await page.locator('.workout-summary').textContent(), /240 kg de volumen/);
    await page.getByRole('button', { name: 'Guardar sesión' }).tap();
    await page.waitForURL('**/#gimnasio/historial');
    await page.getByRole('button', { name: /Curl martillo alterno.*240 kg/ }).tap();
    assert.match(await page.getByRole('dialog').textContent(), /12 kg\/u × 10 reps por brazo/);
    await page.keyboard.press('Escape');
    await page.goto(base + '/#ejercicios/flexiones');
    await page.getByRole('button', { name: 'Registrar series', exact: true }).tap();
    await page.getByRole('checkbox', { name: /Completar serie 1,/ }).check();
    await page.getByRole('button', { name: 'Guardar sesión', exact: true }).tap();
    await page.waitForURL('**/#gimnasio/historial');
    await page.goto(base + '/#progresion/pr');
    const records = page.getByRole('list', { name: 'Récords por ejercicio' });
    await records.getByRole('link', { name: /^Curl martillo alterno con mancuernas 12 kg por mancuerna$/ }).waitFor();
    await records.getByRole('link', { name: /^Flexiones de brazos Sin lastre$/ }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('Diario de fuerza: localizar las máquinas y registrar un ejercicio suelto', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await open(page, '#gimnasio/historial');
    await page.getByRole('link', { name: 'Registrar ejercicio', exact: true }).tap();
    const search = page.getByRole('searchbox', { name: 'Buscar ejercicios' });
    await search.fill('Technogym');
    const cards = page.locator('#exercise-grid .exercise-card');
    assert.equal(await cards.count(), 8);
    assert.match(await page.locator('#exercise-grid').textContent(), /Technogym · T-Row Bar/);
    await search.fill('prensa de piernas');
    assert.equal(await cards.count(), 2);
    assert.match(await cards.filter({ hasText: 'Prensa de piernas inclinada' }).textContent(), /Récord 145 kg/);
    assert.match(await cards.filter({ hasText: 'Prensa de piernas horizontal' }).textContent(), /Carro horizontal con selector/);
    await search.fill('chin ups');
    assert.equal(await cards.count(), 1);
    assert.match(await cards.first().textContent(), /Bíceps · Barra fija/);
    await cards.first().tap();
    await page.getByRole('heading', { name: 'Dominadas supinas (chin-ups)', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Registrar series', exact: true }).tap();
    const logger = page.getByRole('dialog', { name: 'Dominadas supinas (chin-ups)' });
    const lastre = logger.getByRole('spinbutton', { name: 'Kg de lastre, serie 1, Dominadas supinas (chin-ups)', exact: true });
    assert.equal(await lastre.inputValue(), '0');
    await logger.getByRole('spinbutton', { name: 'Repeticiones, serie 1, Dominadas supinas (chin-ups)', exact: true }).fill('8');
    await logger.getByRole('checkbox', { name: 'Completar serie 1, Dominadas supinas (chin-ups)', exact: true }).check();
    await logger.getByRole('button', { name: 'Guardar sesión', exact: true }).tap();
    await page.waitForURL('**/#gimnasio/historial');
    await page.reload();
    await page.getByRole('button', { name: /Dominadas supinas \(chin-ups\)/ }).tap();
    assert.match(await page.getByRole('dialog').textContent(), /0 kg × 8 reps/);
    await page.keyboard.press('Escape');
    await page.goto(base + '/#ejercicios/peso-muerto-barra');
    await page.getByRole('heading', { name: 'Peso muerto convencional con barra', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await page.getByRole('button', { name: 'Registrar series', exact: true }).tap();
    const weights = page.getByRole('dialog', { name: 'Peso muerto convencional con barra' });
    await weights.getByRole('spinbutton', { name: 'Kg, serie 1, Peso muerto convencional con barra', exact: true }).fill('40');
    await weights.getByRole('spinbutton', { name: 'Repeticiones, serie 1, Peso muerto convencional con barra', exact: true }).fill('5');
    await weights.getByRole('checkbox', { name: 'Completar serie 1, Peso muerto convencional con barra', exact: true }).check();
    assert.match(await weights.locator('.workout-summary').textContent(), /200 kg de volumen/);
    await weights.getByRole('button', { name: 'Guardar sesión', exact: true }).tap();
    await page.waitForURL('**/#gimnasio/historial');
    await page.goto(base + '/#ejercicios/peso-muerto-barra');
    const record = page.getByRole('article').filter({ hasText: 'Récord de carga' }).locator('.metric-value');
    await record.waitFor();
    assert.match(await record.textContent(), /40 kg/);

    await page.goto(base + '/#ejercicios');
    await search.fill('kettlebel swins');
    assert.deepEqual(await cards.locator('h2').allTextContents(), ['Swing con pesa rusa']);
    await search.fill('bar musclups');
    assert.deepEqual(await cards.locator('h2').allTextContents(), ['Muscle-up en barra']);
    await search.fill('sentadillas peso corporal');
    assert.deepEqual(await cards.locator('h2').allTextContents(), ['Sentadilla con peso corporal']);
    await search.fill('lunges');
    assert.deepEqual(await cards.locator('h2').allTextContents(), ['Zancadas con peso corporal', 'Zancadas con mancuernas']);
    await cards.filter({ hasText: 'Zancadas con mancuernas' }).tap();
    await page.getByRole('button', { name: 'Registrar series', exact: true }).tap();
    const lunges = page.getByRole('dialog', { name: 'Zancadas con mancuernas', exact: true });
    await lunges.getByRole('spinbutton', { name: 'Kg por mancuerna, serie 1, Zancadas con mancuernas', exact: true }).fill('12');
    await lunges.getByRole('spinbutton', { name: 'Repeticiones totales, serie 1, Zancadas con mancuernas', exact: true }).fill('10');
    await lunges.getByRole('checkbox', { name: 'Completar serie 1, Zancadas con mancuernas', exact: true }).check();
    assert.match(await lunges.locator('.workout-summary').textContent(), /240 kg de volumen/);
    await lunges.getByRole('button', { name: 'Guardar sesión', exact: true }).tap();
    await page.waitForURL('**/#gimnasio/historial');
    await page.getByRole('button', { name: /Zancadas con mancuernas.*240 kg/ }).tap();
    assert.match(await page.getByRole('dialog').textContent(), /12 kg\/u × 10 reps/);
    await page.keyboard.press('Escape');
    await page.goto(base + '/#ejercicios/zancadas-mancuernas');
    const dumbbellRecord = page.getByRole('article').filter({ hasText: 'Récord por mancuerna' }).locator('.metric-value');
    await dumbbellRecord.waitFor();
    assert.equal(await dumbbellRecord.textContent(), '12 kg/u');
    assert.match(await page.getByRole('article').filter({ hasText: 'Volumen registrado' }).locator('.metric-value').textContent(), /240 kg/);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('Biblioteca móvil: encuentra femorales y cleans, y guarda series de las nuevas fichas', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
  try {
    await open(page, '#ejercicios');
    const search = page.getByRole('searchbox', { name: 'Buscar ejercicios' });
    const cards = page.locator('#exercise-grid .exercise-card h2');
    await search.fill('femoral');
    assert.deepEqual(await cards.allTextContents(), ['Curl femoral tumbado en máquina', 'Curl femoral sentado en máquina']);
    await search.fill('abduccion de cadera');
    assert.deepEqual(await cards.allTextContents(), ['Abductores en máquina']);
    await search.fill('aductor');
    assert.deepEqual(await cards.allTextContents(), ['Aductores en máquina']);
    await search.fill('kettbel swimng');
    assert.deepEqual(await cards.allTextContents(), ['Swing con pesa rusa']);
    await search.fill('cleans');
    assert.deepEqual(await cards.allTextContents(), [
      'Clean con barra (cargada completa)', 'Power clean con barra', 'Clean a una mano con pesa rusa',
    ]);

    for (const [id, title, kg, reps] of [
      ['curl-femoral-tumbado', 'Curl femoral tumbado en máquina', 25, 10],
      ['clean-pesa-rusa', 'Clean a una mano con pesa rusa', 16, 5],
    ]) {
      await page.goto(`${base}/#ejercicios/${id}`);
      await page.getByRole('heading', { name: title, exact: true }).waitFor();
      await page.locator('.exercise-guide img').evaluate(image => image.decode());
      await page.getByRole('button', { name: 'Registrar series', exact: true }).tap();
      const workout = page.getByRole('dialog', { name: title, exact: true });
      await workout.getByRole('spinbutton', { name: `Kg, serie 1, ${title}`, exact: true }).fill(String(kg));
      await workout.getByRole('spinbutton', { name: `Repeticiones, serie 1, ${title}`, exact: true }).fill(String(reps));
      await workout.getByRole('checkbox', { name: `Completar serie 1, ${title}`, exact: true }).press('Space');
      assert.match(await workout.locator('.workout-summary').textContent(), new RegExp(`${kg * reps} kg de volumen`));
      await workout.getByRole('button', { name: 'Guardar sesión', exact: true }).press('Enter');
      await page.waitForURL('**/#gimnasio/historial');
    }

    await page.reload();
    await page.getByRole('button', { name: /Curl femoral tumbado en máquina.*250 kg/ }).waitFor();
    await page.getByRole('button', { name: /Clean a una mano con pesa rusa.*80 kg/ }).waitFor();
  } finally {
    await page.close();
  }
});

test('Descanso en móvil: fases, periodos, barras semanales y recuperación', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await open(page);
    const training = page.getByRole('region', { name: 'Entrenar' });
    await training.getByLabel('Rutina de entrenamiento').selectOption({ label: 'Pierna' });
    await training.getByText('1 ejercicio', { exact: true }).waitFor();
    await training.getByRole('button', { name: 'Iniciar entrenamiento' }).tap();
    await page.getByRole('dialog', { name: 'Pierna' }).waitFor();
    await page.getByRole('button', { name: 'Cerrar', exact: true }).tap();
    const pulse = page.getByRole('link', { name: /Pulso en reposo/ });
    await pulse.tap();
    await page.waitForURL('**/#recuperacion/pulso');
    const pulseChart = page.getByRole('region', { name: 'Evolución de pulso en reposo' });
    await pulseChart.waitFor();
    assert.equal(await pulseChart.locator('[data-point]').count(), 7);
    assert.match(await pulseChart.locator('output').textContent(), /6 dic · 57 lpm/);
    await pulseChart.locator('button[data-point]').first().tap();
    assert.match(await pulseChart.locator('output').textContent(), /30 nov · 60 lpm/);
    const recoveryPeriods = pulseChart.getByRole('group', { name: 'Periodo de recuperación' });
    await recoveryPeriods.getByRole('button', { name: '30 días', exact: true }).click();
    assert.equal(await pulseChart.locator('[data-point]').count(), 14);
    const monthlyReadout = await pulseChart.locator('button[data-point]').first().getAttribute('aria-label');
    await recoveryPeriods.getByRole('button', { name: '6 meses', exact: true }).click();
    assert.notEqual(await pulseChart.locator('button[data-point]').first().getAttribute('aria-label'), monthlyReadout);
    await page.reload();
    await pulseChart.waitFor();
    const pulseMetrics = pulseChart.getByRole('group', { name: 'Métrica de recuperación' });
    assert.equal(await pulseMetrics.getByRole('button', { name: 'Pulso en reposo', exact: true }).getAttribute('aria-pressed'), 'true');
    await pulseMetrics.getByRole('button', { name: 'Body Battery', exact: true }).click();
    await page.waitForURL('**/#recuperacion');
    const menu = page.getByRole('button', { name: 'Abrir navegación' });
    await menu.click();
    await page.getByRole('link', { name: 'Sueño', exact: true }).click();
    await page.getByRole('heading', { name: 'Sleep Lab', exact: true }).waitFor();
    assert.match(await page.locator('.sleep-night').textContent(), /84.*7 h 42 min/s);
    assert.match(await page.locator('.phase-list').textContent(), /Profundo.*1 h 32 min/);
    assert.match(await page.locator('.phase-list').textContent(), /REM.*1 h 55 min/);
    await snapshot(page, 'sueno-movil.png');
    const chart = page.locator('.detail-chart');
    assert.equal(await chart.locator('[data-point]').count(), 7);
    const month = page.getByRole('button', { name: '30 días', exact: true });
    await month.click();
    assert.equal(await month.getAttribute('aria-pressed'), 'true');
    assert.equal(await chart.locator('[data-point]').count(), 14);
    await page.getByRole('button', { name: '6 meses', exact: true }).click();
    await page.getByRole('button', { name: 'Puntuación', exact: true }).click();
    assert.match(await chart.locator('.chart-stat').textContent(), /pts/);
    const previousReadout = await chart.locator('output').textContent();
    await chart.locator('button[data-point]').first().tap();
    assert.notEqual(await chart.locator('output').textContent(), previousReadout);
    const week = page.getByRole('region', { name: 'Sueño semanal' });
    const bars = week.getByRole('group', { name: 'Horas de sueño por día' }).getByRole('button');
    const weekdays = await bars.locator(':scope > span:last-child').allTextContents();
    assert.deepEqual(weekdays, ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']);
    assert.match(await week.locator('.week-summary').textContent(), /6 de diciembre.*7 h 42 min/);
    const monday = week.getByRole('button', { name: /lunes, 30 de noviembre · 7 h 21 min/ });
    await monday.tap();
    assert.equal(await monday.getAttribute('aria-pressed'), 'true');
    assert.match(await week.locator('.week-summary').textContent(), /30 de noviembre.*7 h 21 min/);
    const weekSelect = week.getByLabel('Semana de sueño');
    await weekSelect.selectOption('2026-11-23');
    assert.match(await week.locator('.week-summary').textContent(), /29 de noviembre.*7 h 22 min/);
    await weekSelect.selectOption('2025-12-01');
    const missing = week.getByRole('button', { name: /lunes, 1 de diciembre · Sin registro/ });
    await missing.press('Space');
    assert.equal(await missing.getAttribute('aria-pressed'), 'true');
    assert.match(await week.locator('.week-summary').textContent(), /Sin registro/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await menu.click();
    await page.getByRole('link', { name: 'Recuperación', exact: true }).click();
    await page.getByRole('heading', { name: 'Estrés y recuperación' }).waitFor();
    const metrics = page.getByRole('group', { name: 'Métrica de recuperación' });
    await metrics.getByRole('button', { name: 'Estrés', exact: true }).click();
    assert.match(await page.locator('.plot-readout').textContent(), /34 pts/);
    await metrics.getByRole('button', { name: 'VFC nocturna', exact: true }).click();
    assert.match(await page.locator('.plot-readout').textContent(), /ms/);
    await menu.click();
    assert.equal(await page.getByRole('link', { name: 'Análisis', exact: true }).count(), 0);
    await page.goto(base + '/#analisis');
    await page.getByRole('heading', { name: 'Resumen', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Cambiar a tema claro' }).click();
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.goto(base + '/#composicion');
    await page.getByText('14 de 30 pesajes', { exact: true }).waitFor();
    assert.match(await page.locator('.plot-readout').textContent(), /6 dic · 94,2 kg$/);
    assert.match(await page.locator('[data-point]').first().getAttribute('aria-label'), /^7 nov · /);
    for (const [hash, heading] of [
      ['#actividades', 'Actividades'],
      ['#calendario', 'Calendario'],
      ['#composicion', 'Composición corporal'],
      ['#progresion', 'Progresión muscular'],
      ['#ajustes', 'Configuración'],
    ]) {
      await page.goto(base + '/' + hash);
      await page.getByRole('heading', { name: heading, exact: true, level: 1 }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    }
    const version = await page.locator('html').getAttribute('data-version');
    assert.match(version, /^\d+\.\d+\.\d+$/);
    await page.locator('.page-heading').getByText(`Versión ${version}`, { exact: true }).waitFor();
    assert.equal(await page.locator('.mobile-brand img').getAttribute('src'), '/assets/superuser1.svg');
    const favicon = await page.locator('link[rel="icon"]').getAttribute('href');
    assert.equal(favicon, '/assets/sport-lab-favicon.png');
    const image = await page.request.get(new URL(favicon, base).href);
    assert.equal(image.ok(), true);
    assert.equal(image.headers()['content-type'], 'image/png');
    const appleIcon = page.locator('link[rel="apple-touch-icon"]');
    assert.equal(await appleIcon.getAttribute('href'), '/assets/sport-lab-home-180.png');
    assert.equal(await appleIcon.getAttribute('sizes'), '180x180');
    const manifest = await page.request.get(new URL('/manifest.webmanifest', base).href);
    assert.equal(manifest.ok(), true);
    assert.deepEqual((await manifest.json()).icons, [
      { src: '/assets/sport-lab-home-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/sport-lab-home-512.png', sizes: '512x512', type: 'image/png' },
    ]);
    for (const size of [180, 192, 512]) {
      const icon = await page.request.get(new URL(`/assets/sport-lab-home-${size}.png`, base).href);
      assert.equal(icon.ok(), true);
      assert.equal(icon.headers()['content-type'], 'image/png');
      const png = await icon.body();
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size]);
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('Carrera: kilometraje mensual y anual, y detalle de las últimas salidas', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'es-ES' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await open(page);
    await page.getByRole('link', { name: 'Carrera', exact: true }).click();
    await page.getByRole('heading', { name: 'Carrera', exact: true }).waitFor();
    const chart = page.getByRole('region', { name: 'Kilometraje de carrera' });
    const monthlyBars = chart.getByRole('group', { name: 'Kilómetros por mes' });
    assert.equal(await monthlyBars.getByRole('button').count(), 12);
    const monthlyStat = page.getByRole('article').filter({ hasText: 'Distancia mensual' });
    assert.match(await monthlyStat.textContent(), /5,6 km.*diciembre de 2026/s);
    await monthlyBars.getByRole('button', { name: 'noviembre · 15 km · 2 salidas' }).press('Enter');
    assert.match(await monthlyStat.textContent(), /15 km.*noviembre de 2026/s);
    assert.match(await chart.locator('.week-summary').textContent(), /noviembre · 2 salidas.*15 km/s);

    const latest = page.getByRole('region', { name: 'Últimas carreras' });
    assert.equal(await latest.getByRole('button', { name: /Partido de pádel|Paseo de tarde/ }).count(), 0);
    await latest.getByRole('button', { name: /Rodaje suave.*5,6 km.*6:04 min\/km/ }).click();
    assert.match(await page.getByRole('dialog', { name: 'Rodaje suave' }).textContent(), /34 min · 5,6 km · 6:04 min\/km/);
    await page.keyboard.press('Escape');

    await chart.getByRole('button', { name: 'Por año', exact: true }).click();
    const annualBars = chart.getByRole('group', { name: 'Kilómetros por año' });
    assert.equal(await annualBars.getByRole('button').count(), 3);
    await annualBars.getByRole('button', { name: /^2025 ·/ }).click();
    const year = page.getByLabel('Año de carrera');
    assert.equal(await year.inputValue(), '2025');
    assert.match(await latest.textContent(), /Salidas registradas en 2025/);
    assert.equal(await latest.getByRole('button', { name: /Rodaje suave/ }).count(), 0);
    await year.selectOption('2024');
    assert.equal(await annualBars.getByRole('button', { name: /^2024 ·/ }).getAttribute('aria-pressed'), 'true');
    await year.selectOption('2026');
    await chart.getByRole('button', { name: 'Por mes', exact: true }).click();
    await snapshot(page, 'carrera.png');
    await page.setViewportSize({ width: 320, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await monthlyBars.getByRole('button', { name: /^diciembre ·/ }).click();
    assert.match(await chart.locator('.week-summary').textContent(), /diciembre · 1 salida.*5,6 km/s);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
