import { REFERENCE_DAY, day, exerciseList, exercises, isDemo, latestWellness, phaseDefs, types, wellness } from './data.js';
import { exerciseMatches } from './catalog.js';
import {
  activities, calendarDays, diaryStatus, duration, exerciseHistory, exerciseMetrics, formatDate, garminStatus, inRange, mean,
  number, personalRecords, ranges, restingHeartRate, runningDistance, runningPace, runningYears, runsInPeriod, saved, signed,
  sleepWeeks, strengthSeries, sum, trainingProgress, volume, weeklyActivity, weeklySleep, weightSeries, wellnessReadings, wellnessSeries,
} from './model.js';
import { activityList, barChart, button, empty, esc, icon, link, metric, plot, segmented, selectField, sparkline } from './ui.js';

export const headings = {
  resumen: 'Resumen', gimnasio: 'Gimnasio', ejercicios: 'Biblioteca de ejercicios',
  progresion: 'Progresión muscular', sueno: 'Sueño', recuperacion: 'Estrés y recuperación',
  composicion: 'Composición corporal', actividades: 'Actividades', carrera: 'Carrera', calendario: 'Calendario',
  ajustes: 'Configuración', descargas: 'Descargas',
};
const strengthPeriods = [[30, '1 M'], [90, '3 M'], [180, '6 M'], [365, '1 A']];
const trainingPeriods = [[4, '4 sem.'], [12, '12 sem.'], [24, '24 sem.']];
const wellnessPeriods = [[7, '7 días'], [30, '30 días'], [180, '6 meses']];

function heading(title, description, actions = '', eyebrow = '') {
  return `<header class="page-heading"><div>${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h1 id="page-title" tabindex="-1">${esc(title)}</h1>${description ? `<p>${esc(description)}</p>` : ''}</div>${actions}</header>`;
}

function cardHeading(title, caption = '', actions = '') {
  return `<header class="card-heading"><div><h2>${esc(title)}</h2>${caption ? `<p>${esc(caption)}</p>` : ''}</div>${actions}</header>`;
}

function awaitingGarmin(title) {
  const offline = !isDemo && navigator.onLine === false;
  const caption = offline ? 'Los datos de Garmin se consultan al recuperar la conexión.' : garminStatus.error ??
    (!garminStatus.loaded ? 'Consultando la conexión con Garmin.' : garminStatus.configured ?
      'No hay registros disponibles para esta vista.' : 'Revisa la conexión de Garmin en Configuración.');
  const action = !offline && garminStatus.retry ? button('Reintentar', 'garmin-refresh') : link('Configuración', '#ajustes');
  return `${heading(title)}<section class="card section-card">${cardHeading('Datos de Garmin', caption, action)}</section>`;
}

function hero(routineId) {
  const routines = saved.routines;
  if (!routines.length) return `<section class="training-hero" aria-labelledby="overview-training">
    <div class="hero-content"><h2 id="overview-training">Aún no tienes rutinas</h2></div>
    <a class="button primary" href="#gimnasio">Ir a Gimnasio ${icon('arrow', 16)}</a>
  </section>`;
  const routine = routines.find(entry => entry.id === routineId);
  const options = [['', 'Elige una rutina'], ...routines.map(entry => [entry.id, entry.name])];
  return `<section class="training-hero" aria-labelledby="overview-training">
    <div class="hero-content">
      <h2 id="overview-training">Entrenar</h2>
      ${routine ? `<p>${routine.exercises.length} ${routine.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}</p>` : ''}
    </div>
    <div class="page-actions training-actions">
      ${selectField('Rutina de entrenamiento', options, routine?.id ?? '', 'overview-routine', 'dumbbell')}
      ${button('Iniciar entrenamiento', 'workout-open', { style: 'primary', glyph: 'play', value: routine?.id, disabled: !routine })}
    </div>
  </section>`;
}

function weekBars(end, selected) {
  const values = weeklyActivity(end);
  const max = Math.max(...values.map(entry => entry.value), 1);
  const marked = values.find(entry => entry.date === selected) ?? values.at(-1);
  return `<div class="week-chart">${values.map(entry =>
    `<button class="day-column" type="button" aria-pressed="${entry.date === marked.date}" aria-label="${formatDate(entry.date)} · ${entry.value} min" data-action="week-day" data-value="${entry.date}">
      <span class="bar-track"><span class="day-bar" style="--height:${entry.value / max * 100}%"></span></span><span>${entry.label}</span>
    </button>`,
  ).join('')}</div>
  <div class="week-summary"><span><i></i> Minutos de actividad</span><strong>${duration(marked.value)} <small>· ${formatDate(marked.date)}</small></strong></div>`;
}

export function overview(state) {
  const range = ranges[state.overviewRange];
  const recent = inRange(activities(), range.start, range.end);
  const body = inRange(wellness, range.start, range.end).filter(entry => Number.isFinite(entry.weight));
  const last = body.at(-1);
  const battery = inRange(wellness, range.start, range.end).findLast(entry => Number.isFinite(entry.battery));
  const pulse = restingHeartRate();
  const pulseCaption = pulse.latest ? `Media de 7 días · Última: ${number(pulse.latest.heart, 0)} lpm` : 'Sin lecturas en los últimos 7 días';
  const previousWeight = wellness.find(entry => entry.date === day(-30, range.end))?.weight;
  const weightText = last && previousWeight !== undefined ? `${signed(last.weight - previousWeight, 2)} kg en 30 días` : 'Pendiente de datos de Garmin';
  const force = recent.filter(entry => entry.type === 'Fuerza');
  return `
    ${heading('Resumen', 'Tu entrenamiento, actividad y recuperación.', selectField('Periodo del resumen', Object.entries(ranges).map(([key, item]) => [key, item.label]), state.overviewRange, 'overview-range', 'calendar'))}
    ${hero(state.overviewRoutine)}
    <section class="metrics-grid overview-metrics" aria-label="Indicadores del resumen">
      <div class="resting-pulse">${metric('Pulso en reposo', pulse.average === null ? '—' : number(pulse.average, 0), pulse.average === null ? '' : 'lpm', pulseCaption, 'heart', 'blue', '#recuperacion/pulso')}</div>
      ${metric('Peso corporal', last ? number(last.weight, 2) : '—', last ? 'kg' : '', weightText, 'scale', 'orange', '#composicion')}
      ${metric('Recuperación', battery ? number(battery.battery) : '—', battery ? '%' : '', battery ? 'Body Battery · último registro' : 'Pendiente de datos de Garmin', 'battery', 'green', '#recuperacion')}
      ${metric('Entrenamientos', number(recent.length), '', `${force.length} sesiones de fuerza`, 'dumbbell', 'blue', '#actividades')}
      ${metric('Volumen muscular', number(sum(force.map(entry => volume(entry.sets)))), 'kg', 'Carga total de las series', 'activity', 'purple', '#progresion')}
    </section>
    <section class="dashboard-grid" aria-label="Gráficas de entrenamiento">
      ${overviewTraining(state)}
      <article class="card chart-card">
        ${cardHeading('Actividad semanal', `${formatDate(day(-6, range.end))} – ${formatDate(range.end)}`, `<a class="icon-button" href="#calendario" aria-label="Abrir calendario">${icon('calendar', 17)}</a>`)}
        <div class="chart-stat"><strong>${duration(sum(weeklyActivity(range.end).map(entry => entry.value)))}</strong></div>
        ${weekBars(range.end, state.weekDay)}
      </article>
    </section>
    <section class="dashboard-grid bottom-grid" aria-label="Historial y sueño">
      <article class="card section-card">
        ${cardHeading('Actividad reciente', '', link('Ver todas', '#actividades'))}
        ${activityList(activities().slice(0, 4))}
      </article>
      <article class="card section-card">
        ${cardHeading('Última noche', latestWellness ? formatDate(latestWellness.date, { day: 'numeric', month: 'long' }) : '', link('Sleep Lab', '#sueno'))}
        ${latestWellness ? `<div class="sleep-mini">${scoreRing(latestWellness.score)}<div><div class="metric-value">${duration(latestWellness.minutes)}</div><p>Tiempo dormido</p>${Number.isFinite(latestWellness.rem) ? `<p><strong>${duration(latestWellness.rem)}</strong> de sueño REM</p>` : ''}</div></div>` : empty('Pendiente de datos de Garmin.')}
      </article>
    </section>`;
}

export function gym(tab) {
  const current = tab === 'historial' ? 'historial' : 'rutinas';
  const { pending, storageError, syncError } = diaryStatus;
  let historyCaption = isDemo ? 'Historial de demostración y sesiones registradas en este navegador' : 'Sesiones guardadas en el NAS';
  if (pending) {
    historyCaption = 'Incluye entrenamientos pendientes de sincronizar.';
    if (storageError) historyCaption = 'Revisa el almacenamiento del navegador. Las sesiones siguen pendientes de sincronizar.';
    else if (syncError) historyCaption = 'El NAS todavía no pudo confirmar el envío de las sesiones pendientes.';
  }
  const syncAction = pending ? button('Sincronizar ahora', 'diary-sync') : '';
  return `
    ${heading('Gimnasio', 'Crea rutinas y registra tus series, pesos y repeticiones.', `<div class="page-actions">
      <a class="button secondary" href="#ejercicios">${icon('dumbbell', 16)} Registrar ejercicio</a>
      ${button('Nueva rutina', 'routine-open', { style: 'primary', glyph: 'plus' })}</div>`)}
    <nav class="tabs" aria-label="Gimnasio">
      <a href="#gimnasio" ${current === 'rutinas' ? 'aria-current="page"' : ''}>Rutinas</a>
      <a href="#gimnasio/historial" ${current === 'historial' ? 'aria-current="page"' : ''}>Historial de fuerza</a>
      <a href="#ejercicios">Biblioteca ${icon('arrow', 15)}</a>
    </nav>
    ${current === 'historial' ? `<section class="card section-card">${cardHeading('Sesiones de fuerza', historyCaption, syncAction)}${activityList(activities().filter(entry => entry.type === 'Fuerza'))}</section>` :
    `<section class="routine-grid" aria-label="Rutinas">
      ${saved.routines.length ? saved.routines.map(routine => `<article class="card routine-card">
        <div class="routine-top"><span class="metric-icon orange">${icon('dumbbell')}</span><span class="eyebrow">${esc(routine.days ?? 'Rutina personal')}</span><button class="icon-button" type="button" data-action="routine-open" data-value="${esc(routine.id)}" aria-label="Editar ${esc(routine.name)}">${icon('edit', 16)}</button></div>
        <h2>${esc(routine.name)}</h2>
        <ul>${routine.exercises.map(id => `<li><a href="#ejercicios/${id}">${esc(exercises[id].name)}</a></li>`).join('')}</ul>
        <div class="page-actions routine-actions">
          ${button('Iniciar', 'workout-open', { glyph: 'play', value: routine.id })}
          <button class="button compact" type="button" data-action="routine-delete-open" data-value="${esc(routine.id)}" aria-label="Eliminar rutina ${esc(routine.name)}">Eliminar</button>
        </div>
      </article>`).join('') : empty('Aún no tienes rutinas.')}
    </section>`}`;
}

function exerciseImage(exercise, lazy = true) {
  return `<div class="exercise-image"><img src="/assets/exercise-${exercise.image}.webp" alt=""${lazy ? ' loading="lazy"' : ''}></div>`;
}

export function libraryResults(state) {
  const filtered = exerciseList.filter(exercise =>
    (state.muscle === 'all' || exercise.muscle === state.muscle) &&
    (state.equipment === 'all' || exercise.equipment === state.equipment) &&
    exerciseMatches(exercise, state.query),
  );
  const cards = filtered.map(exercise => {
    const history = exerciseHistory(exercise.id);
    const latest = history[0]?.sets.at(-1);
    const record = latest ? Math.max(...history.flatMap(entry => entry.sets.map(set => set.kg))) : null;
    const loadUnit = exercise.dumbbells === 2 ? 'kg/u' : 'kg';
    const lastSet = latest && exercise.bodyweight && latest.kg === 0 ? `${latest.reps} reps` :
      latest && `${number(latest.kg)} ${loadUnit} × ${latest.reps}`;
    return `<a class="card exercise-card" href="#ejercicios/${exercise.id}">
      ${exerciseImage(exercise)}
      <div class="exercise-copy"><span class="eyebrow">${esc(exercise.muscle)} · ${esc(exercise.equipment)}</span>
        <h2>${esc(exercise.name)}</h2>
        ${latest ? `<div class="exercise-stats"><div><small>Última serie</small><strong>${lastSet}</strong></div>${sparkline(strengthSeries(exercise.id, 180))}</div>` :
          `<p class="exercise-empty">${esc(exercise.machine ?? exercise.accessory ?? 'Sin series registradas')}</p>`}
        <footer><span>${record === null ? 'Ver ficha' : `${exercise.bodyweight ? 'Lastre máximo' : 'Récord'} <strong>${number(record)} ${loadUnit}</strong>`}</span>${icon('arrow', 16)}</footer>
      </div>
    </a>`;
  }).join('');
  return `<p class="library-count" role="status">${filtered.length} ${filtered.length === 1 ? 'ejercicio' : 'ejercicios'}</p>
    <section class="exercise-grid" id="exercise-grid" aria-label="Ejercicios">${cards || empty('No se encontraron ejercicios con esos filtros.')}</section>`;
}

export function library(state, id) {
  if (Object.hasOwn(exercises, id)) return progress(state, id, true);
  const options = field => [...new Set(exerciseList.map(exercise => exercise[field]))]
    .sort((a, b) => a.localeCompare(b, 'es')).map(value => [value, value]);
  const muscleOptions = [['all', 'Todos los grupos'], ...options('muscle')];
  const equipmentOptions = [['all', 'Todos los equipos'], ...options('equipment')];
  return `
    ${heading('Biblioteca de ejercicios', 'Encuentra un ejercicio y consulta tus últimas cargas.')}
    <div class="filters library-filters">
      <label class="search-field">${icon('search', 18)}<span class="sr-only">Buscar ejercicios</span><input type="search" placeholder="Buscar ejercicios" value="${esc(state.query)}" data-input="exercise-search"></label>
      ${selectField('Grupo muscular', muscleOptions, state.muscle, 'library-muscle')}
      ${selectField('Equipo', equipmentOptions, state.equipment, 'library-equipment')}
    </div>
    <div id="exercise-results">${libraryResults(state)}</div>`;
}

function progressTabs(view) {
  const current = name => view === name ? ' aria-current="page"' : '';
  return `<nav class="tabs" aria-label="Vistas de progresión">
    <a href="#progresion"${current('global')}>Vista global</a>
    <a href="#progresion/ejercicio"${current('ejercicio')}>Por ejercicio</a>
    <a href="#progresion/pr" aria-label="PR · Récords personales"${current('pr')}>PR</a>
  </nav>`;
}

const trainingMetrics = {
  volume: { title: 'Volumen', unit: 'kg', detail: 'Kilos × repeticiones de cada serie' },
  sets: { title: 'Series', unit: 'series', detail: 'Series completadas por semana' },
  sessions: { title: 'Sesiones', unit: 'sesiones', detail: 'Sesiones de fuerza por semana' },
};

function trainingPlot(weekly, metric, id) {
  const { title, unit } = trainingMetrics[metric];
  const series = weekly.map(week => ({ label: formatDate(week.date), value: week[metric] }));
  return plot(series, { id, title: `Evolución semanal de ${title.toLowerCase()}`, unit, zero: true });
}

function muscleList(groups, maximum, showShare = false) {
  return `<ul class="muscle-list" role="list">${groups.map(({ name, sets }) => {
    const share = sets / maximum * 100;
    return `<li><strong>${esc(name)}</strong><span class="muscle-track" aria-hidden="true"><i style="--share:${share}%"></i></span>
      <span class="muscle-sets">${showShare ? `<span class="muscle-share">${number(share)} %</span> · ` : ''}${sets} ${sets === 1 ? 'serie' : 'series'}</span></li>`;
  }).join('')}</ul>`;
}

function overviewTraining(state) {
  const { start, current, groups, weekly } = trainingProgress(state.trainingWeeks);
  const view = state.overviewTrainingView;
  let content = empty('No hay sesiones de gimnasio en este periodo.');
  if (current.sessions && view === 'muscles') {
    content = `${muscleList(groups, current.sets, true)}
      <p class="training-chart-caption">Porcentaje de series del periodo, asignadas al músculo principal de cada ejercicio.</p>`;
  } else if (current.sessions) {
    content = `${trainingPlot(weekly, view, 'overview-training-weekly')}
      <p class="training-chart-caption">${trainingMetrics[view].detail}</p>`;
  }
  return `<article class="card chart-card" aria-label="Progresión en el gimnasio">
    ${cardHeading('Progresión en el gimnasio', `${formatDate(start)} – ${formatDate(REFERENCE_DAY)}`,
      segmented(trainingPeriods, state.trainingWeeks, 'training-weeks', 'Periodo de gimnasio'))}
    <dl class="gym-summary-totals">
      <div><dt>Volumen total</dt><dd class="metric-value">${number(current.volume)} <small>kg</small></dd></div>
      <div><dt>Sesiones de fuerza</dt><dd class="metric-value">${number(current.sessions)}</dd></div>
    </dl>
    <div class="chart-controls">${segmented([['volume', 'Volumen'], ['sessions', 'Sesiones'], ['muscles', 'Músculos']],
      view, 'overview-training-view', 'Vista del gimnasio')}</div>
    ${content}
  </article>`;
}

function globalProgress(state) {
  const { start, current, previous, groups, weekly } = trainingProgress(state.trainingWeeks);
  const highestCount = Math.max(1, ...groups.map(group => group.sets));
  const activeGroups = groups.filter(group => group.sets > 0).length;
  const selected = trainingMetrics[state.trainingMetric];
  function comparison(key) {
    if (!previous) return 'Historial anterior insuficiente';
    if (previous[key] === 0) return '0 en el periodo anterior';
    const change = Math.round((current[key] / previous[key] - 1) * 100);
    return `${signed(change || 0, 0)} % frente al periodo anterior`;
  }
  return `
    ${heading('Progresión muscular', 'Todos tus ejercicios de fuerza en una sola vista.', segmented(trainingPeriods, state.trainingWeeks, 'training-weeks', 'Periodo global'))}
    ${progressTabs('global')}
    <section class="metrics-grid three" aria-label="Totales de fuerza">
      ${metric('Volumen total', number(current.volume), 'kg', comparison('volume'), 'activity')}
      ${metric('Series completadas', number(current.sets), '', comparison('sets'), 'dumbbell', 'blue')}
      ${metric('Sesiones de fuerza', number(current.sessions), '', comparison('sessions'), 'calendar', 'green')}
    </section>
    <section class="dashboard-grid global-training" aria-label="Estadísticas de fuerza">
      <article class="card chart-card" aria-label="Evolución semanal">
        ${cardHeading('Evolución semanal', `${formatDate(start)} – ${formatDate(REFERENCE_DAY)}`,
          segmented(Object.entries(trainingMetrics).map(([key, item]) => [key, item.title]), state.trainingMetric, 'training-metric', 'Métrica global'))}
        ${trainingPlot(weekly, state.trainingMetric, 'training-weekly')}
        <p class="training-chart-caption">${selected.detail}</p>
      </article>
      <article class="card section-card" aria-label="Series por grupo muscular">
        ${cardHeading('Series por grupo muscular', `${activeGroups} de ${groups.length} grupos trabajados en el periodo`)}
        ${muscleList(groups, highestCount)}
        <p class="training-chart-caption">Cada serie cuenta en el músculo principal de su ejercicio.</p>
      </article>
    </section>`;
}

export function progressPage(state, view) {
  if (view === 'pr') return recordsPage();
  return view === 'ejercicio' ? progress(state) : globalProgress(state);
}

function recordsPage() {
  const records = personalRecords();
  return `
    ${heading('Récords personales', 'Carga máxima registrada en todo tu historial.')}
    ${progressTabs('pr')}
    ${records.length ? `<ul class="record-list" aria-label="Récords por ejercicio" role="list">
      ${records.map(({ exercise, kg }) => {
        const unit = exercise.dumbbells === 2 ? 'kg por mancuerna' : exercise.bodyweight ? 'kg de lastre' : 'kg';
        const load = exercise.bodyweight && kg === 0 ? '<strong>Sin lastre</strong>' : `<strong>${number(kg)}</strong> <small>${unit}</small>`;
        return `<li><a class="card record-row" href="#ejercicios/${exercise.id}">
          ${exerciseImage(exercise)}
          <span class="record-name">${esc(exercise.name)}</span>
          <span class="record-load">${load}</span>
        </a></li>`;
      }).join('')}
    </ul>` : `<section class="card section-card">
      ${cardHeading('Aún no tienes récords', 'Registra una serie para que aparezca aquí.', link('Ir a Gimnasio', '#gimnasio'))}
    </section>`}`;
}

function progress(state, id = state.progressExercise, detail = false) {
  const exercise = exercises[id];
  const history = exerciseHistory(id);
  const selected = exerciseMetrics[state.progressMetric];
  const points = history.length ? strengthSeries(id, state.progressPeriod, state.progressMetric) : [];
  const allSets = history.flatMap(entry => entry.sets);
  const top = allSets.length ? Math.max(...allSets.map(set => set.kg)) : null;
  const description = `${exercise.muscle} · ${exercise.equipment}`;
  const perDumbbell = exercise.dumbbells === 2;
  const chartByDumbbell = perDumbbell && state.progressMetric === 'load';
  const chartTitle = chartByDumbbell ? 'Peso por mancuerna' : selected.title;
  const recordLabel = perDumbbell ? 'Récord por mancuerna' : exercise.bodyweight ? 'Lastre máximo' : 'Récord de carga';
  return `
    ${detail ? `<div class="back-link">${link('Biblioteca de ejercicios', '#ejercicios', 'left')}</div>` : ''}
    ${heading(detail ? exercise.name : 'Progresión muscular', detail ? description : 'Consulta la evolución del peso, volumen, repeticiones y frecuencia.', detail ?
      `<div class="page-actions">${button('Registrar series', 'exercise-workout-open', { style: 'primary', glyph: 'play', value: id })}
      ${button('Añadir a rutina', 'exercise-routine-open', { glyph: 'plus', value: id })}</div>` :
      selectField('Ejercicio', exerciseList.map(entry => [entry.id, entry.name]), id, 'progress-exercise', 'dumbbell'))}
    ${detail ? `<section class="card exercise-guide" aria-labelledby="exercise-guide-title">
      ${exerciseImage(exercise, false)}
      <div><h2 id="exercise-guide-title">Cómo se hace</h2>
        ${exercise.machine ? `<p class="exercise-accessory">${esc(exercise.machine)}</p>` : ''}
        ${exercise.accessory ? `<p class="exercise-accessory">${esc(exercise.accessory)}</p>` : ''}
        <p>${esc(exercise.guide)}</p>
        ${exercise.bodyweight ? '<p class="exercise-accessory">En el registro, los kilos indican solo el lastre añadido.</p>' : ''}
        ${perDumbbell ? '<p class="exercise-accessory">Registra los kilos por mancuerna. El volumen suma la carga de las dos.</p>' : ''}
        ${exercise.alternating ? '<p class="exercise-accessory">Cuenta las repeticiones totales de ambas piernas.</p>' : ''}
        ${exercise.repsPerArm ? '<p class="exercise-accessory">Anota las repeticiones de un brazo. El cálculo incluye los dos brazos.</p>' : ''}
      </div>
    </section>` : ''}
    ${detail ? '' : progressTabs('ejercicio')}
    <section class="metrics-grid three">
      ${metric(recordLabel, top === null ? '—' : number(top), top === null ? '' : perDumbbell ? 'kg/u' : 'kg', exercise.name, 'trend')}
      ${metric('Volumen registrado', top === null ? '—' : number(volume(allSets)), top === null ? '' : 'kg', 'Total del historial', 'activity', 'purple')}
      ${metric('Sesiones', number(history.length), '', 'En este ejercicio', 'calendar', 'green')}
    </section>
    <section class="card chart-card detail-chart">
      ${cardHeading(chartTitle, exercise.name, segmented(strengthPeriods, state.progressPeriod, 'progress-period', 'Periodo de progresión'))}
      <div class="chart-controls">${segmented(Object.entries(exerciseMetrics).map(([key, item]) => [key, item.title]), state.progressMetric, 'progress-metric', 'Métrica del ejercicio')}</div>
      ${plot(points, { id: 'exercise-detail', unit: chartByDumbbell ? 'kg/u' : selected.unit, title: chartTitle, zero: state.progressMetric === 'frequency' })}
    </section>
    <section class="card section-card">
      ${cardHeading('Historial del ejercicio', 'Series registradas por sesión')}
      ${history.length ? activityList(history.slice(0, 10).map(entry => ({ ...entry, title: exercise.name, type: 'Fuerza' }))) : empty('Aún no hay series registradas para este ejercicio.')}
    </section>`;
}

function scoreRing(score) {
  if (!Number.isFinite(score)) return '';
  const radius = 46;
  const length = Math.PI * radius * 2;
  return `<div class="score-ring" role="img" aria-label="${score} de 100 puntos de sueño">
    <svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="${radius}" class="ring-track"/><circle cx="55" cy="55" r="${radius}" class="ring-value" stroke-dasharray="${length * score / 100} ${length}" transform="rotate(-90 55 55)"/></svg>
    <div><strong>${score}</strong><small>PUNTOS</small></div>
  </div>`;
}

function sleepPhases() {
  const phases = phaseDefs.filter(phase => Number.isFinite(latestWellness[phase.key]));
  const total = sum(phases.map(phase => latestWellness[phase.key]));
  if (!total) return empty('Sin detalle de fases para esta noche.');
  return `<div class="phase-bar" aria-hidden="true">${phases.map(phase =>
    `<span class="${phase.color}" style="flex:${latestWellness[phase.key] / total}"></span>`,
  ).join('')}</div>
  <div class="phase-list">${phases.map(phase =>
    `<div><span class="phase-label"><i class="${phase.color}"></i>${phase.title}</span><strong>${duration(latestWellness[phase.key])}</strong></div>`,
  ).join('')}</div>`;
}

function sleepWeekChart(start, selected) {
  const nights = weeklySleep(start ?? sleepWeeks[0]);
  const marked = nights.find(night => night.date === selected) ?? nights.findLast(night => night.minutes !== null) ?? nights[0];
  const sleepScale = Math.max(10, Math.ceil(Math.max(...wellness.map(night => night.minutes ?? 0)) / 120) * 2);
  const fullDate = date => formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' });
  const sleepDuration = minutes => minutes === null ? 'Sin registro' : duration(minutes);
  const weeks = sleepWeeks.map(date => [date, `${formatDate(date)} – ${formatDate(day(6, date), { day: 'numeric', month: 'short', year: 'numeric' })}`]);
  const series = nights.map(({ date, minutes }) => ({
    id: date,
    label: formatDate(date, { weekday: 'short' }).replace('.', ''),
    accessibleLabel: `${fullDate(date)} · ${sleepDuration(minutes)}`,
    value: (minutes ?? 0) / 60,
    text: minutes === null ? '–' : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`,
  }));

  return `<section class="card section-card sleep-week" aria-labelledby="sleep-week-title">
    <header class="card-heading"><div><h2 id="sleep-week-title">Sueño semanal</h2><p>Tiempo dormido por día</p></div>
      ${selectField('Semana de sueño', weeks, start, 'sleep-week', 'calendar')}
    </header>
    ${barChart(series, { label: 'Horas de sueño por día', action: 'sleep-day', selected: marked.date, maximum: sleepScale, step: 2, unit: 'h' })}
    <div class="week-summary"><span>${fullDate(marked.date)}</span><strong>${sleepDuration(marked.minutes)}</strong></div>
  </section>`;
}

export function sleep(state) {
  if (!latestWellness) return awaitingGarmin('Sleep Lab');
  const period = state.sleepPeriod;
  const sleepMetric = state.sleepMetric;
  const hours = sleepMetric === 'minutes';
  const trend = wellnessSeries(sleepMetric, period);
  const readings = wellnessReadings(sleepMetric, period);
  const average = readings.length ? mean(readings.map(entry => entry[sleepMetric])) : null;
  return `
    ${heading('Sleep Lab', 'Fases del sueño y tendencias de descanso.')}
    <section class="sleep-grid">
      <article class="card sleep-feature">
        ${cardHeading('Última noche', formatDate(latestWellness.date, { day: 'numeric', month: 'long' }))}
        <div class="sleep-night">${scoreRing(latestWellness.score)}<div><span>Tiempo dormido</span><strong>${duration(latestWellness.minutes)}</strong>${isDemo ? `<span class="sleep-time">${icon('clock', 16)} 23:32 – 07:32</span>` : ''}</div></div>
      </article>
      <article class="card section-card phases">
        ${cardHeading('Fases del sueño', Number.isFinite(latestWellness.awake) ? `Tiempo en cama · ${duration(latestWellness.minutes + latestWellness.awake)}` : '')}${sleepPhases()}
      </article>
    </section>
    <section class="card chart-card detail-chart">
      ${cardHeading('Evolución del descanso', 'Media del periodo seleccionado', segmented(wellnessPeriods, period, 'sleep-period', 'Periodo de sueño'))}
      <div class="chart-toolbar"><div class="chart-stat"><strong>${average === null ? '—' : hours ? duration(average) : number(average, 0) + ' pts'}</strong></div>
        ${segmented([['minutes', 'Duración'], ['score', 'Puntuación']], sleepMetric, 'sleep-metric', 'Métrica de sueño')}
      </div>
      ${plot(trend, { id: 'sleep-trend', color: 'purple', unit: hours ? 'h' : 'pts', title: 'Evolución del descanso' })}
    </section>
    ${sleepWeekChart(state.sleepWeek, state.sleepDay)}`;
}

export function recovery(state, selected) {
  const latest = key => wellness.findLast(item => Number.isFinite(item[key]))?.[key];
  if (!['battery', 'stress', 'hrv', 'heart'].some(key => latest(key) !== undefined)) return awaitingGarmin('Estrés y recuperación');
  const metrics = {
    battery: { name: 'Body Battery', unit: '%', color: 'green' },
    stress: { name: 'Estrés', unit: 'pts', color: 'orange' },
    hrv: { name: 'VFC nocturna', unit: 'ms', color: 'purple' },
    heart: { name: 'Pulso en reposo', unit: 'lpm', color: 'blue' },
  };
  const entry = metrics[selected];
  const readings = wellnessReadings(selected, state.recoveryPeriod);
  const average = readings.length ? number(mean(readings.map(item => item[selected])), 0) : '—';
  const caption = selected === 'heart' && readings.length > 14 ?
    'Media del periodo seleccionado · Puntos agrupados' : 'Media del periodo seleccionado';
  return `
    ${heading('Estrés y recuperación', 'Consulta tu energía, estrés y variabilidad cardíaca.')}
    <section class="metrics-grid">
      ${metric('Body Battery', latest('battery') ?? '—', '%', 'Último registro', 'battery', 'green')}
      ${metric('Estrés diario', latest('stress') ?? '—', '/ 100', 'Último registro', 'activity', 'orange')}
      ${metric('VFC nocturna', latest('hrv') ?? '—', 'ms', 'Último registro', 'heart', 'purple')}
      ${metric('Pulso en reposo', latest('heart') ?? '—', 'lpm', 'Último registro', 'heart', 'blue', '#recuperacion/pulso')}
    </section>
    <section class="card chart-card detail-chart" aria-label="Evolución de ${esc(entry.name.toLowerCase())}">
      ${cardHeading(entry.name, caption, segmented(wellnessPeriods, state.recoveryPeriod, 'recovery-period', 'Periodo de recuperación'))}
      <div class="chart-toolbar"><div class="chart-stat"><strong>${average}${readings.length ? ` <small>${entry.unit}</small>` : ''}</strong></div>
        ${segmented(Object.entries(metrics).map(([key, item]) => [key, item.name]), selected, 'recovery-metric', 'Métrica de recuperación')}</div>
      ${plot(wellnessSeries(selected, state.recoveryPeriod), { id: 'recovery', unit: entry.unit, color: entry.color, title: entry.name })}
    </section>`;
}

export function composition(state) {
  const latestWeight = wellness.findLast(entry => Number.isFinite(entry.weight));
  if (!latestWeight) return awaitingGarmin('Composición corporal');
  const entries = wellnessReadings('weight', state.bodyPeriod);
  const first = entries[0];
  const last = entries.at(-1);
  const delta = entries.length > 1 ? last.weight - first.weight : null;
  const changeCaption = delta === null ? 'Requiere dos pesajes' : `${formatDate(first.date)} – ${formatDate(last.date)}`;
  const weighIns = entries.length ? `${entries.length} ${entries.length === 1 ? 'pesaje' : 'pesajes'}` : 'Sin pesajes';
  const points = weightSeries(entries);
  const chartCaption = points.length < entries.length ? `${points.length} de ${entries.length} pesajes` : '';
  return `
    ${heading('Composición corporal', isDemo ? 'Histórico simulado de peso corporal.' : 'Histórico de peso corporal de Garmin.')}
    <section class="metrics-grid three">
      ${metric('Peso actual', number(latestWeight.weight, 2), 'kg', formatDate(latestWeight.date), 'scale')}
      ${metric('Cambio del periodo', delta === null ? '—' : signed(delta, 2), delta === null ? '' : 'kg', changeCaption, 'trend', 'green')}
      ${metric('Peso medio', entries.length ? number(mean(entries.map(entry => entry.weight)), 2) : '—', entries.length ? 'kg' : '', weighIns, 'activity', 'blue')}
    </section>
    <section class="card chart-card detail-chart">
      ${cardHeading('Evolución del peso', chartCaption, segmented(wellnessPeriods, state.bodyPeriod, 'body-period', 'Periodo de peso'))}
      ${plot(points, { id: 'weight', unit: 'kg', decimals: 2, title: 'Evolución del peso' })}
    </section>`;
}

export function activityPage(state) {
  const all = inRange(activities(), day(1 - state.activityPeriod));
  const filtered = state.activityType === 'all' ? all : all.filter(entry => entry.type === state.activityType);
  return `
    ${heading('Actividades', 'Historial de fuerza, carrera, pádel y otros deportes.', selectField('Periodo de actividades', [[7, 'Últimos 7 días'], [30, 'Últimos 30 días'], [180, 'Últimos 6 meses']], state.activityPeriod, 'activity-period', 'calendar'))}
    <section class="metrics-grid three">
      ${metric('Sesiones', filtered.length, '', 'En la selección actual', 'activity')}
      ${metric('Tiempo de actividad', duration(sum(filtered.map(entry => entry.minutes))), '', 'Duración total', 'clock', 'purple')}
      ${metric('Distancia', number(sum(filtered.map(entry => entry.distance ?? 0))), 'km', 'Distancia registrada', 'steps', 'green')}
    </section>
    <section class="card section-card">
      ${cardHeading('Historial de actividades')}
      <div class="chart-controls">${segmented([['all', 'Todas'], ...Object.keys(types).map(type => [type, type])], state.activityType, 'activity-type', 'Deporte')}</div>
      ${activityList(filtered)}
    </section>`;
}

function monthName(month) {
  return formatDate(month + '-01', { month: 'long' });
}

export function runningPage(state) {
  if (!runningYears.length) return awaitingGarmin('Carrera');
  const { runningYear: year, runningMonth: month, runningView } = state;
  const annual = runningView === 'year';
  const demoYear = REFERENCE_DAY.slice(0, 4);
  const runs = runsInPeriod(year);
  const distance = runningDistance(runs);
  const pace = runningPace(sum(runs.map(entry => entry.minutes)), distance);
  const longest = runs.reduce((best, entry) => !best || entry.distance > best.distance ? entry : best, null);
  const vo2 = wellness.findLast(entry => Number.isFinite(entry.vo2));
  const months = Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, '0')}`)
    .filter(period => period <= REFERENCE_DAY.slice(0, 7));
  const series = (annual ? runningYears : months).map(id => {
    const entries = runsInPeriod(id);
    const value = runningDistance(entries);
    const name = annual ? id : monthName(id);
    const count = `${entries.length} ${entries.length === 1 ? 'salida' : 'salidas'}`;
    return { id, name, count, value, text: number(value), label: annual ? name : name.slice(0, 3), accessibleLabel: `${name} · ${number(value)} km · ${count}` };
  });
  const selected = series.find(point => point.id === (annual ? year : month));
  const increment = annual ? 25 : 5;
  const step = Math.max(increment, Math.ceil(Math.max(...series.map(point => point.value)) / (4 * increment)) * increment);
  const chartTitle = annual ? 'Kilómetros por año' : 'Kilómetros por mes';
  const yearCaption = year === demoYear ? `${year} · hasta el ${formatDate(REFERENCE_DAY)}` : year;

  return `
    ${heading('Carrera', 'Consulta tu kilometraje y el detalle de tus salidas.', selectField('Año de carrera', [...runningYears].reverse().map(value => [value, value]), year, 'running-year', 'calendar'))}
    <section class="metrics-grid" aria-label="Indicadores de carrera">
      ${metric('Distancia anual', number(distance), 'km', yearCaption, 'run')}
      ${metric('Distancia mensual', number(runningDistance(runsInPeriod(month))), 'km', `${monthName(month)} de ${year}`, 'calendar', 'green')}
      ${metric('Ritmo medio', pace ? pace.split(' ')[0] : '—', pace ? 'min/km' : '', `Media de ${year}`, 'clock', 'purple')}
      ${metric('Tirada más larga', longest ? number(longest.distance) : '—', longest ? 'km' : '', longest ? formatDate(longest.date) : year, 'trend', 'blue')}
      ${vo2 ? metric('VO₂ máx. de carrera', number(vo2.vo2), 'ml/kg/min', formatDate(vo2.date), 'activity', 'purple') : ''}
    </section>
    <section class="card section-card running-chart" aria-label="Kilometraje de carrera">
      ${cardHeading(chartTitle, annual ? `Totales anuales · ${demoYear} hasta el ${formatDate(REFERENCE_DAY)}` : yearCaption, segmented([['month', 'Por mes'], ['year', 'Por año']], runningView, 'running-view', 'Agrupar kilómetros'))}
      ${barChart(series, { label: chartTitle, action: 'running-period', selected: selected.id, maximum: step * 4, step, unit: 'km', className: annual ? 'running-bars' : 'running-bars monthly-bars' })}
      <div class="week-summary"><span>${selected.name} · ${selected.count}</span><strong>${number(selected.value)} km</strong></div>
    </section>
    <section class="card section-card running-latest" aria-label="Últimas carreras">
      ${cardHeading('Últimas carreras', `Salidas registradas en ${year}`)}
      ${activityList(runs.slice(0, 6), entry => [
        `${number(entry.distance)} km`, duration(entry.minutes), runningPace(entry.minutes, entry.distance),
      ].filter(Boolean).join(' · '))}
    </section>`;
}

export function calendar(state) {
  const dates = calendarDays(state.calendarMonth);
  const entries = activities();
  const selected = inRange(entries, state.calendarDay, state.calendarDay);
  return `
    ${heading('Calendario', 'Consulta tus actividades por día.')}
    <section class="calendar-layout">
      <article class="card section-card calendar-card">
        ${cardHeading(formatDate(state.calendarMonth + '-01', { month: 'long', year: 'numeric' }), '', `<div class="calendar-nav">
          <button class="icon-button" type="button" data-action="calendar-month" data-value="-1" aria-label="Mes anterior">${icon('left')}</button>
          <button class="icon-button" type="button" data-action="calendar-month" data-value="1" aria-label="Mes siguiente">${icon('chevron')}</button>
        </div>`)}
        <div class="calendar-grid">
          ${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(label => `<span class="calendar-weekday">${label}</span>`).join('')}
          ${dates.map(date => {
            const dayActivities = inRange(entries, date, date);
            return `<button class="calendar-day ${date.startsWith(state.calendarMonth) ? '' : 'outside'}" data-action="calendar-day" data-value="${date}" aria-pressed="${date === state.calendarDay}" aria-label="${formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' })} · ${dayActivities.length} actividades"><strong>${Number(date.slice(-2))}</strong><span>${dayActivities.slice(0, 4).map(activity => `<i class="${types[activity.type].color}"></i>`).join('')}</span></button>`;
          }).join('')}
        </div>
      </article>
      <article class="card section-card">
        ${cardHeading(formatDate(state.calendarDay, { day: 'numeric', month: 'long' }))}
        ${selected.length ? activityList(selected, null) : empty('No hay actividades registradas para este día.')}
      </article>
    </section>`;
}

export function settings() {
  const version = esc(document.documentElement.dataset.version);
  const description = isDemo ? 'Personaliza la vista de Sport Lab y gestiona la demo.' : 'Personaliza Sport Lab y gestiona el diario del NAS.';
  let garminDescription = 'Abre Sport Lab por HTTPS o mediante un túnel SSH local para gestionar la clave de Garmin.';
  if (isDemo) garminDescription = 'Garmin está disponible en la instalación local.';
  else if (!garminStatus.loaded) garminDescription = 'Consultando la conexión con Garmin.';
  else if (garminStatus.canConfigure) garminDescription = 'Consulta sueño, recuperación, peso y actividades con tu clave API personal.';
  else if (garminStatus.configured) garminDescription = 'Consulta local por HTTP con la clave guardada en el NAS. Usa HTTPS o SSH para cambiarla.';
  return `
    ${heading('Configuración', description, `<span class="status-tag">Versión ${version}</span>`)}
    <section class="card section-card settings-card">
      ${cardHeading('Apariencia')}
      <div class="setting-row"><div><strong>Tema</strong><p>Elige el fondo de la interfaz.</p></div>${segmented([['dark', 'Oscuro'], ['light', 'Claro']], saved.theme, 'theme', 'Tema')}</div>
      <div class="setting-row"><div><strong>Color de acento</strong><p>Colores de la identidad de superuser1.</p></div>${segmented([['orange', 'Naranja'], ['copper', 'Cobre'], ['cream', 'Crema']], saved.accent, 'accent', 'Color de acento')}</div>
    </section>
    <section class="card section-card settings-card">
      ${cardHeading('Fuentes de datos')}
      <div class="setting-row"><div class="source"><span class="metric-icon blue">${icon('link')}</span><div><strong>Garmin Connect</strong><p>${garminDescription}</p></div></div>
        ${garminStatus.available && (garminStatus.canConfigure || garminStatus.configured) ? `<div class="page-actions">
          ${garminStatus.canConfigure ? button(garminStatus.configured ? 'Cambiar clave' : 'Conectar Garmin', 'garmin-connect-open', { style: 'primary' }) : ''}
          ${garminStatus.configured ? button('Actualizar datos', 'garmin-refresh') : ''}
          ${garminStatus.configured && garminStatus.canConfigure ? button('Desconectar', 'garmin-disconnect-open') : ''}
        </div>` : ''}
      </div>
      ${garminStatus.error || garminStatus.configured ? `<p class="helper" role="status">${esc(garminStatus.error ?? (garminStatus.partial ? 'Conectado · Algunas métricas no se pudieron consultar.' : 'Conectado a Garmin Connect.'))}</p>` : ''}
      ${isDemo ? `<div class="setting-row"><div><strong>Datos de demostración</strong><p>Los cambios de la demo se guardan en este navegador.</p></div>${button('Restablecer demo', 'reset-open')}</div>` : ''}
    </section>
    ${isDemo ? '' : `<section class="card section-card settings-card">
      ${cardHeading('Copia de seguridad', 'Guarda una copia de tus rutinas y sesiones antes de actualizar.')}
      <div class="chart-controls page-actions"><a class="button primary" href="/api/backup">Descargar copia</a>${button('Restaurar una copia', 'backup-restore-open')}</div>
    </section>`}`;
}

export function downloads() {
  const version = esc(document.documentElement.dataset.version);
  const name = `Sport-Lab-${version}-DSM.zip`;
  return `${heading('Descargas')}
    <section class="card section-card" data-dsm-download-panel>
      ${cardHeading(`Sport Lab ${version} para Synology`, 'Descarga el ZIP y extrae la imagen .tar para importarla en Container Manager.')}
      <div class="page-actions">
        <a class="button primary" href="/descargas/${name}" download>Descargar ZIP</a>
        ${button('Preparar ZIP por bloques', 'dsm-download-prepare', { value: name })}
      </div>
      <p class="helper" role="status" data-dsm-download-status></p>
    </section>`;
}
