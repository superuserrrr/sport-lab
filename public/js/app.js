import { REFERENCE_DAY, isDemo } from './data.js';
import { adjacentMonth, changeGarminConnection, diaryStatus, garminStatus, loadDiary, loadGarmin, ranges, reset, save, saved, sessions, sleepWeeks, supportsOffline, syncDiary } from './model.js';
import * as pages from './pages.js';
import { esc, icon } from './ui.js';
import {
  addSet, changeRoutineExercise, confirmDeleteRoutine, confirmDeleteWorkout, confirmReset, deleteRoutine, deleteWorkout,
  editWorkoutExercise, filterExerciseOptions, moveRoutineExercise, restoreBackup, saveExerciseRoutine, saveRoutine, saveWorkout,
  showBackupRestore, showExerciseRoutine, showExerciseWorkout, showGarminConnect, showGarminDisconnect, showRoutine, showWorkout, showWorkoutDetail, updateWorkout,
} from './dialogs.js';

const root = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
const dsmDownloads = document.documentElement.dataset.dsmDownload === 'true';
const chartProperties = new Set([
  '--level', '--columns', '--height', '--plot-left', '--plot-right', '--plot-bottom',
  '--hit-start', '--hit-width', '--share', '--phase-share',
]);

const groups = [
  ['Espacio de trabajo', [['resumen', 'overview']]],
  ['Entrenamiento', [['gimnasio', 'dumbbell'], ['ejercicios', 'library'], ['progresion', 'trend'], ['calendario', 'calendar']]],
  ['Bienestar', [['sueno', 'moon'], ['recuperacion', 'heart'], ['composicion', 'scale']]],
];
const state = {
  overviewRange: 'month', overviewTrainingView: 'volume', overviewRoutine: '', weekDay: REFERENCE_DAY,
  query: '', muscle: 'all', equipment: 'all', progressExercise: 'press', progressMetric: 'load', progressPeriod: 180,
  trainingWeeks: 12, trainingMetric: 'volume', trainingMonth: '',
  sleepPeriod: 7, sleepMetric: 'minutes', sleepWeek: sleepWeeks[0], sleepDay: REFERENCE_DAY,
  recoveryPeriod: 7, recoveryMetric: 'battery',
  bodyPeriod: 30, calendarMonth: REFERENCE_DAY.slice(0, 7), calendarDay: REFERENCE_DAY,
  menu: false,
};

const navigation = {
  resumen: () => pages.overview(state),
  gimnasio: pages.gym,
  ejercicios: view => pages.library(state, view),
  progresion: view => pages.progressPage(state, view),
  sueno: () => pages.sleep(state),
  recuperacion: view => pages.recovery(state, view === 'pulso' ? 'heart' : state.recoveryMetric),
  composicion: () => pages.composition(state),
  calendario: () => pages.calendar(state),
  ajustes: pages.settings,
  ...(dsmDownloads ? { descargas: pages.downloads } : {}),
};

function route() {
  const [key, view] = location.hash.slice(1).split('/');
  if (key === 'actividades') {
    history.replaceState(null, '', '#gimnasio/historial');
    return { key: 'gimnasio', view: 'historial' };
  }
  return { key: Object.hasOwn(navigation, key) ? key : 'resumen', view };
}

function navItem(key, glyph, active) {
  const label = { ejercicios: 'Biblioteca', progresion: 'Progresión', recuperacion: 'Recuperación', composicion: 'Composición', ajustes: 'Configuración' }[key] ?? pages.headings[key];
  return `<a class="nav-item" href="#${key}" ${key === active ? 'aria-current="page"' : ''}>${icon(glyph, 18)}<span>${label}</span>${key === active ? icon('chevron', 14) : ''}</a>`;
}

function brand() {
  return `<a class="brand" href="#resumen" aria-label="Sport Lab, inicio">
    <img src="/assets/superuser1.svg" alt="" width="44" height="44">
    <span><strong>SPORT LAB<span class="brand-accent">_</span></strong><small>by superuser1</small></span>
  </a>`;
}

function diaryBadge() {
  if (isDemo) return 'Modo demo';
  if (diaryStatus.pending) return `${diaryStatus.pending} pendiente${diaryStatus.pending === 1 ? '' : 's'}`;
  if (diaryStatus.connected) return 'Modo local';
  return navigator.onLine === false ? 'Sin conexión' : 'Diario sin actualizar';
}

function render({ focusHeading = false } = {}) {
  const { key, view } = route();
  const focus = document.activeElement?.dataset;
  document.documentElement.dataset.theme = saved.theme;
  document.documentElement.dataset.accent = saved.accent;
  document.title = `${pages.headings[key]} · Sport Lab`;
  root.innerHTML = `
    <aside class="sidebar ${state.menu ? 'open' : ''}" id="sidebar">
      <div class="sidebar-brand">${brand()}<button class="icon-button sidebar-close" type="button" data-action="menu-close" aria-label="Cerrar navegación">${icon('close', 18)}</button></div>
      <nav class="navigation" aria-label="Secciones de Sport Lab">
        ${groups.map(([label, items]) => `<div class="nav-group"><p>${label}</p>${items.map(([name, glyph]) => navItem(name, glyph, key)).join('')}</div>`).join('')}
      </nav>
      <div class="sidebar-bottom">
        ${dsmDownloads ? navItem('descargas', 'download', key) : ''}
        ${navItem('ajustes', 'settings', key)}
        <div class="build-info"><span><i></i> ${isDemo ? 'Entorno de desarrollo' : 'Servidor local'}</span><small>v${esc(document.documentElement.dataset.version)}</small></div>
      </div>
    </aside>
    ${state.menu ? '<button class="navigation-shade" type="button" data-action="menu-close" tabindex="-1" aria-label="Cerrar menú lateral"></button>' : ''}
    <div class="workspace" ${state.menu ? 'inert' : ''}>
      <header class="topbar"><div class="topbar-inner">
        <button type="button" class="icon-button menu-button" data-action="menu" aria-label="Abrir navegación" aria-controls="sidebar" aria-expanded="${state.menu}">${icon('menu', 21)}</button>
        <div class="mobile-brand">${brand()}</div>
        <div class="breadcrumbs"><span>Sport Lab</span>${icon('chevron', 13)}<strong>${pages.headings[key]}</strong></div>
        <div class="topbar-actions"><span class="demo-badge" role="status"><i></i> ${diaryBadge()}</span>
          <button type="button" class="icon-button theme-toggle" data-action="theme-toggle" aria-label="${saved.theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}">${icon(saved.theme === 'dark' ? 'sun' : 'moon', 17)}</button>
        </div>
      </div></header>
      <main class="content" id="contenido" tabindex="-1">${navigation[key](view)}</main>
    </div>`;
  for (const element of root.querySelectorAll('[data-chart-style]')) {
    for (const declaration of element.dataset.chartStyle.split(';')) {
      const [property, value] = declaration.split(':');
      if (chartProperties.has(property)) element.style.setProperty(property, value);
    }
  }
  if (focusHeading) {
    root.querySelector('#page-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } else if (focus?.action || focus?.change) {
    const controls = root.querySelectorAll(focus.action ? '[data-action]' : '[data-change]');
    const match = Array.from(controls).find(control => focus.action ?
      control.dataset.action === focus.action && control.dataset.value === focus.value :
      control.dataset.change === focus.change,
    );
    match?.focus({ preventScroll: true });
  }
}

let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 4400);
}

function persistenceMessage(result, message) {
  return result ? message : message + ' Disponible durante esta sesión del navegador.';
}

let garminTask;
function syncGarmin() {
  garminTask ??= loadGarmin().then(() => {
    if (!sleepWeeks.includes(state.sleepWeek)) state.sleepWeek = sleepWeeks[0];
    if (!dialog.open) render();
  }).finally(() => { garminTask = undefined; });
  return garminTask;
}

let syncTask;
function syncTraining() {
  if (syncTask) return syncTask;
  const wasConnected = diaryStatus.connected;
  syncTask = syncDiary().then(({ sent, changed }) => {
    if (changed && !dialog.open) render();
    if (sent) notify(sent === 1 ? 'Entrenamiento sincronizado con el NAS.' : `${sent} entrenamientos sincronizados con el NAS.`);
    if (!wasConnected && diaryStatus.connected && !dialog.open) void syncGarmin();
  }).finally(() => { syncTask = undefined; });
  return syncTask;
}

function watchConnection() {
  const retryGarmin = () => {
    if (!dialog.open && navigator.onLine !== false && (!garminStatus.loaded || garminStatus.retry)) void syncGarmin();
  };
  const refresh = () => {
    if (document.hidden) return;
    void syncTraining();
    retryGarmin();
  };
  window.addEventListener('online', refresh);
  window.addEventListener('offline', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  document.addEventListener('visibilitychange', refresh);
  setInterval(() => {
    if (document.hidden) return;
    if (diaryStatus.pending || !diaryStatus.connected) void syncTraining();
    retryGarmin();
  }, 12_000);
}

let preparedDsmUrl;
async function prepareDsmDownload(name, control) {
  const panel = control.closest('[data-dsm-download-panel]');
  const status = panel.querySelector('[data-dsm-download-status]');
  const url = `/descargas/${name}`;
  const blockSize = 4 * 1024 * 1024;
  control.disabled = true;
  status.textContent = 'Preparando descarga…';
  try {
    const head = await fetch(url, { method: 'HEAD' });
    const size = Number(head.headers.get('Content-Length'));
    if (!head.ok || !Number.isSafeInteger(size) || size <= 0) throw new Error();
    const chunks = [];
    for (let start = 0; start < size; start += blockSize) {
      const end = Math.min(start + blockSize, size) - 1;
      const part = await fetch(url, { headers: { Range: `bytes=${start}-${end}` } });
      if (part.status !== 206 || part.headers.get('Content-Range') !== `bytes ${start}-${end}/${size}`) throw new Error();
      const bytes = await part.arrayBuffer();
      if (bytes.byteLength !== end - start + 1) throw new Error();
      chunks.push(bytes);
      status.textContent = `Preparando descarga… ${Math.floor((end + 1) * 100 / size)} %`;
    }
    if (preparedDsmUrl) URL.revokeObjectURL(preparedDsmUrl);
    preparedDsmUrl = URL.createObjectURL(new Blob(chunks, { type: 'application/zip' }));
    const save = document.createElement('a');
    save.href = preparedDsmUrl;
    save.download = name;
    save.className = 'button primary';
    save.textContent = 'Guardar ZIP';
    status.replaceChildren(save);
    save.focus();
  } catch {
    status.textContent = 'La descarga por bloques se interrumpió. Vuelve a pulsar Preparar ZIP por bloques.';
  } finally {
    control.disabled = false;
  }
}

const actions = {
  'dsm-download-prepare': prepareDsmDownload,
  'overview-training-view': value => { state.overviewTrainingView = value; render(); },
  'week-day': value => { state.weekDay = value; render(); },
  'progress-period': value => { state.progressPeriod = Number(value); render(); },
  'progress-metric': value => { state.progressMetric = value; render(); },
  'training-weeks': value => { state.trainingWeeks = Number(value); render(); },
  'training-metric': value => { state.trainingMetric = value; render(); },
  'sleep-period': value => { state.sleepPeriod = Number(value); render(); },
  'sleep-metric': value => { state.sleepMetric = value; render(); },
  'sleep-day': value => { state.sleepDay = value; render(); },
  'recovery-period': value => { state.recoveryPeriod = Number(value); render(); },
  'recovery-metric': value => {
    state.recoveryMetric = value;
    const hash = value === 'heart' ? '#recuperacion/pulso' : '#recuperacion';
    if (location.hash !== hash) history.replaceState(null, '', hash);
    render();
  },
  'body-period': value => { state.bodyPeriod = Number(value); render(); },
  'calendar-day': value => { state.calendarDay = value; state.calendarMonth = value.slice(0, 7); render(); },
  'calendar-month': value => {
    state.calendarMonth = adjacentMonth(state.calendarMonth, Number(value));
    state.calendarDay = state.calendarMonth + '-01';
    render();
  },
  theme: value => { save({ theme: value }); render(); },
  accent: value => { save({ accent: value }); render(); },
  'theme-toggle': () => actions.theme(saved.theme === 'dark' ? 'light' : 'dark'),
  menu: () => {
    state.menu = !state.menu;
    render();
    if (state.menu) root.querySelector('.sidebar .nav-item[aria-current], .sidebar .nav-item')?.focus();
  },
  'menu-close': () => { state.menu = false; render(); root.querySelector('.menu-button')?.focus(); },
  'workout-detail': id => {
    const entry = sessions().find(session => session.id === id);
    if (entry) showWorkoutDetail(entry);
  },
  'routine-open': value => showRoutine(value),
  'routine-move': (_value, control) => moveRoutineExercise(control),
  'routine-delete-open': confirmDeleteRoutine,
  'exercise-routine-open': showExerciseRoutine,
  'exercise-workout-open': showExerciseWorkout,
  'backup-restore-open': showBackupRestore,
  'garmin-connect-open': showGarminConnect,
  'garmin-disconnect-open': showGarminDisconnect,
  'garmin-refresh': syncGarmin,
  'diary-sync': syncTraining,
  'workout-open': showWorkout,
  'workout-exercise-edit': (action, control) => editWorkoutExercise(control, action),
  'workout-delete-open': confirmDeleteWorkout,
  'set-add': (_value, control) => addSet(control),
  'dialog-close': () => dialog.close(),
  'reset-open': confirmReset,
  'reset-confirm': () => {
    const persisted = reset();
    dialog.close();
    render();
    notify(persistenceMessage(persisted, 'Demo restablecida.'));
  },
};

const changes = {
  'overview-range': value => { state.overviewRange = value; state.weekDay = ranges[value].end; },
  'overview-routine': value => { state.overviewRoutine = value; },
  'library-muscle': value => { state.muscle = value; },
  'library-equipment': value => { state.equipment = value; },
  'progress-exercise': value => { state.progressExercise = value; },
  'training-month': value => { state.trainingMonth = value; },
  'sleep-week': value => { state.sleepWeek = value; state.sleepDay = null; },
};

function selectPoint(button) {
  const plot = button.closest('[data-plot]');
  const dot = plot.querySelector('.data-dot.active');
  dot.setAttribute('cx', button.dataset.x);
  dot.setAttribute('cy', button.dataset.y);
  const output = plot.querySelector('output');
  const label = button.getAttribute('aria-label');
  if (output.textContent !== label) output.textContent = label;
  if (button.tabIndex === -1) {
    button.parentElement.querySelector('[tabindex="0"]').tabIndex = -1;
    button.tabIndex = 0;
  }
  return dot;
}

function showChartPoint(point) {
  const chart = point.closest('[data-chart]');
  const tooltip = chart.querySelector('.chart-tooltip');
  const dot = point.hasAttribute('data-point') ? selectPoint(point) : null;
  if (dot) {
    const guide = chart.querySelector('.plot-guide');
    const x = dot.getAttribute('cx');
    guide.setAttribute('x1', x);
    guide.setAttribute('x2', x);
    guide.setAttribute('visibility', 'visible');
  }
  tooltip.textContent = point.getAttribute('aria-label');
  tooltip.hidden = false;
  const frame = chart.getBoundingClientRect();
  const anchor = (dot ?? point.querySelector('.day-bar') ?? point).getBoundingClientRect();
  const left = anchor.left - frame.left + (anchor.width - tooltip.offsetWidth) / 2;
  const above = anchor.top - frame.top - tooltip.offsetHeight - 8;
  const top = above >= 0 ? above : anchor.bottom - frame.top + 8;
  tooltip.style.left = `${Math.max(0, Math.min(left, frame.width - tooltip.offsetWidth))}px`;
  tooltip.style.top = `${Math.max(0, Math.min(top, frame.height - tooltip.offsetHeight))}px`;
}

function hideChartTooltip(tooltip) {
  tooltip.hidden = true;
  tooltip.closest('[data-chart]').querySelector('.plot-guide')?.setAttribute('visibility', 'hidden');
}

function dismissChartTooltips() {
  root.querySelectorAll('.chart-tooltip:not([hidden])').forEach(hideChartTooltip);
}

function leaveChart(event) {
  const chart = event.target.closest('[data-chart]');
  if (!chart || (event.relatedTarget instanceof Node && chart.contains(event.relatedTarget))) return;
  hideChartTooltip(chart.querySelector('.chart-tooltip'));
}

document.addEventListener('click', event => {
  if (event.target.closest('.skip')) {
    event.preventDefault();
    root.querySelector('main').focus();
    return;
  }
  const action = event.target.closest('[data-action]');
  let point = event.target.closest('[data-chart-point]');
  if (action) actions[action.dataset.action]?.(action.dataset.value, action);
  if (point && !point.isConnected) {
    point = root.querySelector(`[data-chart-point][data-action="${CSS.escape(point.dataset.action)}"][aria-pressed="true"]`);
  }
  if (point) showChartPoint(point);
  const nav = event.target.closest('.sidebar a');
  if (nav && state.menu) {
    state.menu = false;
    if (nav.hash === location.hash) render({ focusHeading: true });
  }
});

document.addEventListener('pointerover', event => {
  const point = event.target.closest('[data-chart-point]');
  if (point && event.pointerType !== 'touch') showChartPoint(point);
});

document.addEventListener('pointerout', event => {
  if (event.pointerType !== 'touch') leaveChart(event);
});

document.addEventListener('focusin', event => {
  if (event.target.matches('[data-chart-point]')) showChartPoint(event.target);
});

document.addEventListener('focusout', leaveChart);
window.addEventListener('resize', dismissChartTooltips);

document.addEventListener('change', event => {
  const { target } = event;
  if (target.dataset.change === 'routine-exercise') {
    changeRoutineExercise(target);
    return;
  }
  const change = changes[target.dataset.change];
  if (change) {
    change(target.value);
    render();
  }
});

document.addEventListener('input', event => {
  if (event.target.dataset.input === 'exercise-search') {
    state.query = event.target.value;
    root.querySelector('#exercise-results').innerHTML = pages.libraryResults(state);
  }
  if (event.target.dataset.input === 'routine-exercise-search') {
    filterExerciseOptions(event.target.form, event.target.value);
  }
  const form = event.target.closest('#workout-form');
  if (form) updateWorkout(form);
});

const submissions = {
  'routine-form': async form => {
    const result = await saveRoutine(form);
    if (!result) return;
    dialog.close();
    render();
    notify(persistenceMessage(result.persisted, 'Rutina guardada.'));
  },
  'routine-delete-form': async form => {
    const persisted = await deleteRoutine(form);
    dialog.close();
    render({ focusHeading: true });
    notify(persistenceMessage(persisted, 'Rutina eliminada.'));
  },
  'exercise-routine-form': async form => {
    const result = await saveExerciseRoutine(form);
    if (!result) return;
    dialog.close();
    notify(persistenceMessage(result.persisted, `Ejercicio añadido a ${result.name}.`));
  },
  'workout-form': async form => {
    const result = await saveWorkout(form);
    if (!result) return;
    dialog.close();
    if (location.hash === '#gimnasio/historial') render({ focusHeading: true });
    else location.hash = 'gimnasio/historial';
    notify(result.pending ? 'Entrenamiento guardado en el móvil. Pendiente de enviar al NAS.' :
      persistenceMessage(result.persisted, 'Entrenamiento guardado.'));
  },
  'workout-delete-form': async form => {
    const persisted = await deleteWorkout(form);
    dialog.close();
    render({ focusHeading: true });
    notify(persistenceMessage(persisted, 'Entrenamiento eliminado.'));
  },
  'backup-form': async form => {
    await restoreBackup(form);
    dialog.close();
    render();
    notify('Diario restaurado.');
  },
  'garmin-connect-form': async form => {
    await garminTask;
    await changeGarminConnection('POST', form.elements.key.value.trim());
    form.reset();
    dialog.close();
    notify('Garmin conectado. Consultando el historial.');
    await syncGarmin();
  },
  'garmin-disconnect-form': async () => {
    await garminTask;
    await changeGarminConnection('DELETE');
    dialog.close();
    await syncGarmin();
    notify('Garmin desconectado.');
  },
};

document.addEventListener('submit', async event => {
  const form = event.target;
  const submit = submissions[form.id];
  if (!submit) return;
  event.preventDefault();
  if (form.dataset.saving) return;
  form.dataset.saving = 'true';
  const control = form.querySelector('button[type="submit"]');
  if (control) control.disabled = true;
  try {
    await submit(form);
  } catch (error) {
    form.querySelector('.form-error').textContent = error.message;
  } finally {
    if (control) control.disabled = false;
    delete form.dataset.saving;
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    dismissChartTooltips();
    if (state.menu && !dialog.open) actions['menu-close']();
    return;
  }
  const point = event.target.closest('[data-point]');
  if (!point) return;
  const next = {
    ArrowLeft: point.previousElementSibling,
    ArrowRight: point.nextElementSibling,
    Home: point.parentElement.firstElementChild,
    End: point.parentElement.lastElementChild,
  }[event.key];
  if (next instanceof HTMLButtonElement) {
    event.preventDefault();
    next.focus({ preventScroll: true });
  }
});

window.matchMedia('(min-width: 761px)').addEventListener('change', event => {
  if (event.matches && state.menu) {
    state.menu = false;
    render();
  }
});

window.addEventListener('hashchange', () => {
  state.menu = false;
  render({ focusHeading: true });
});

try {
  await loadDiary();
  render();
  if (!isDemo) {
    if (supportsOffline) {
      void navigator.serviceWorker.register('/sw.js').catch(() => {
        console.warn('Sport Lab no pudo preparar la apertura sin conexión.');
      });
    }
    watchConnection();
    if (navigator.onLine !== false) void syncGarmin();
    if (!diaryStatus.connected) void syncTraining();
  }
} catch {
  root.innerHTML = '<main class="content"><section class="card section-card"><h1>Diario del NAS no disponible</h1><p class="helper">Conéctate al NAS para cargar el diario en este dispositivo.</p><a class="text-link" href="/reconectar">Volver a conectar</a></section></main>';
}
