import { exerciseList, exercises, referenceDay } from './data.js';
import { exerciseMatches } from './catalog.js';
import { bestExerciseSets, exerciseHistory, formatDate, number, recordWorkout, removeWorkout, saveDiary, saved, volume } from './model.js';
import { button, esc, icon } from './ui.js';

const dialog = document.querySelector('#dialog');

function newId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function showDialog(title, subtitle, content, wide = false) {
  dialog.classList.toggle('wide', wide);
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.innerHTML = `<header class="dialog-header"><div><h2 id="dialog-title">${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>
    <button class="icon-button" type="button" data-action="dialog-close" aria-label="Cerrar">${icon('close')}</button></header>${content}`;
  if (!dialog.open) dialog.showModal();
}

export function confirmReset() {
  showDialog('Restablecer la demo', 'Se borrarán las rutinas y sesiones de prueba guardadas en este navegador.', `
    <div class="dialog-footer">${button('Cancelar', 'dialog-close')}${button('Restablecer', 'reset-confirm', { style: 'primary' })}</div>`);
}

export function showGarminConnect() {
  showDialog('Conectar Garmin', 'Usa la clave de la sección Clave API personal de Garmin Connect.', `
    <form id="garmin-connect-form" autocomplete="off">
      <div class="dialog-body">
        <label class="stack-label">Clave API personal <input name="key" type="password" required maxlength="4096" autocomplete="off" spellcheck="false" autofocus></label>
        <p class="helper">Sport Lab guardará la clave en el servidor del NAS y consultará Garmin en modo de lectura.</p>
        <p class="form-error" role="alert"></p>
      </div>
      <div class="dialog-footer">${button('Cancelar', 'dialog-close')}<button class="button primary" type="submit">Conectar Garmin</button></div>
    </form>`);
}

export function showGarminDisconnect() {
  showDialog('Desconectar Garmin', 'Se retirará la clave guardada en el NAS.', `
    <form id="garmin-disconnect-form">
      <div class="dialog-body"><p class="form-error" role="alert"></p></div>
      <div class="dialog-footer"><button class="button" type="button" data-action="dialog-close" autofocus>Cancelar</button><button class="button primary" type="submit">Desconectar Garmin</button></div>
    </form>`);
}

export function showBackupRestore() {
  showDialog('Restaurar una copia', 'Las rutinas y sesiones de la copia sustituirán al diario actual del NAS.', `
    <form id="backup-form">
      <div class="dialog-body">
        <label class="stack-label">Copia de Sport Lab <input type="file" name="backup" accept=".json,application/json" required></label>
        <p class="form-error" role="alert"></p>
      </div>
      <div class="dialog-footer">${button('Cancelar', 'dialog-close')}<button class="button primary" type="submit">Restaurar diario</button></div>
    </form>`);
}

export async function restoreBackup(form) {
  const file = new FormData(form).get('backup');
  if (!file?.size || file.size > 25 * 1024 * 1024) throw new Error('Selecciona una copia JSON de Sport Lab de hasta 25 MB.');
  let backup;
  try {
    backup = JSON.parse(await file.text());
  } catch {
    throw new Error('La copia no contiene un archivo JSON válido.');
  }
  if (backup?.schema !== 1 || !Array.isArray(backup.diary?.sessions) || !Array.isArray(backup.diary?.routines)) {
    throw new Error('Elige una copia compatible generada por Sport Lab.');
  }
  await saveDiary({ sessions: backup.diary.sessions, routines: backup.diary.routines, hiddenActivities: backup.diary.hiddenActivities ?? [] });
}

export function showWorkoutDetail(entry) {
  const details = new Map();
  for (const set of entry.sets) {
    if (!details.has(set.exercise)) details.set(set.exercise, []);
    details.get(set.exercise).push(set);
  }
  const recordedHere = saved.sessions.some(session => session.id === entry.id);
  const action = recordedHere ? button('Eliminar entrenamiento', 'workout-delete-open', { style: 'compact', value: entry.id }) : '';
  const count = entry.sets.length;
  showDialog(entry.title, formatDate(entry.date, { day: 'numeric', month: 'long', year: 'numeric' }), `
    <div class="dialog-body">
      ${entry.pending ? '<p class="helper">Guardado en este móvil. Pendiente de enviar al NAS.</p>' : ''}
      <p class="dialog-total">${count} ${count === 1 ? 'serie' : 'series'} · ${number(volume(entry.sets))} kg de volumen</p>
      ${Array.from(details).map(([id, sets]) => `<article class="session-detail"><a href="#ejercicios/${id}" data-action="dialog-close">${esc(exercises[id].name)} ${icon('arrow', 15)}</a>
        <ol>${sets.map(set => `<li>${number(set.kg)} ${exercises[id].dumbbells === 2 ? 'kg/u' : 'kg'} × ${set.reps} reps${exercises[id].repsPerArm ? ' por brazo' : ''}</li>`).join('')}</ol></article>`).join('')}
    </div>
    ${action ? `<div class="dialog-footer">${action}</div>` : ''}`);
}

function routineOrderItem(id) {
  const name = esc(exercises[id].name);
  return `<li data-exercise="${id}" tabindex="-1">
    <input type="hidden" name="exercise" value="${id}">
    <div class="routine-order-row"><span>${name}</span><div class="routine-order-buttons">
      <button class="icon-button" type="button" data-action="routine-move" data-value="up" aria-label="Subir ${name}">${icon('up', 17)}</button>
      <button class="icon-button" type="button" data-action="routine-move" data-value="down" aria-label="Bajar ${name}">${icon('down', 17)}</button>
    </div></div>
  </li>`;
}

function updateRoutineOrder(form) {
  const list = form.querySelector('.routine-order');
  for (const row of list.children) {
    row.querySelector('[data-value="up"]').disabled = !row.previousElementSibling;
    row.querySelector('[data-value="down"]').disabled = !row.nextElementSibling;
  }
  form.querySelector('.routine-order-empty').hidden = list.childElementCount > 0;
}

export function showRoutine(id, preselectedExercise = '') {
  const routine = saved.routines.find(entry => entry.id === id);
  const selected = (routine?.exercises ?? [preselectedExercise]).filter(id => Object.hasOwn(exercises, id));
  showDialog(routine ? 'Editar rutina' : 'Nueva rutina', 'Elige los ejercicios y cambia su posición con las flechas.', `
    <form id="routine-form" data-id="${esc(routine?.id ?? '')}">
      <div class="dialog-body">
        <label class="stack-label">Nombre de la rutina <input name="name" autofocus required maxlength="45" value="${esc(routine?.name ?? '')}" placeholder="Ej. Tren superior"></label>
        <fieldset class="routine-checks"><legend>Orden de la rutina</legend>
          <ol class="routine-order" aria-label="Ejercicios en orden">${selected.map(routineOrderItem).join('')}</ol>
          <p class="helper routine-order-empty">Selecciona los ejercicios que quieres incluir.</p>
          <p class="sr-only" role="status" data-routine-order-status></p>
        </fieldset>
        <fieldset class="routine-checks"><legend>Ejercicios</legend>
          <label class="search-field routine-search">${icon('search', 17)}<span class="sr-only">Buscar ejercicios para la rutina</span><input type="search" placeholder="Buscar por ejercicio o equipo" data-input="routine-exercise-search"></label>
          <div class="exercise-options">
            ${exerciseList.map(exercise => `<label class="exercise-option" data-exercise="${exercise.id}"><input type="checkbox" data-change="routine-exercise" value="${exercise.id}" ${selected.includes(exercise.id) ? 'checked' : ''}><span>${esc(exercise.name)}<small>${esc(exercise.muscle)}</small></span></label>`).join('')}
            <p class="empty exercise-no-matches" hidden>No hay ejercicios para esta búsqueda.</p>
          </div>
        </fieldset>
        <p class="form-error" role="alert"></p>
      </div>
      <div class="dialog-footer">${button('Cancelar', 'dialog-close')}<button class="button primary" type="submit">Guardar rutina</button></div>
    </form>`);
  updateRoutineOrder(dialog.querySelector('#routine-form'));
}

export function changeRoutineExercise(input) {
  const form = input.form;
  const list = form.querySelector('.routine-order');
  if (input.checked) {
    list.insertAdjacentHTML('beforeend', routineOrderItem(input.value));
  } else {
    for (const row of list.querySelectorAll(`[data-exercise="${CSS.escape(input.value)}"]`)) row.remove();
  }
  updateRoutineOrder(form);
  form.querySelector('.form-error').textContent = '';
}

export function moveRoutineExercise(control) {
  const form = control.form;
  const row = control.closest('li');
  const list = row.parentElement;
  const up = control.dataset.value === 'up';
  const sibling = up ? row.previousElementSibling : row.nextElementSibling;
  if (!sibling) return;
  if (up) sibling.before(row);
  else sibling.after(row);

  updateRoutineOrder(form);
  const focus = control.disabled ? row : control;
  focus.focus();
  const position = Array.from(list.children).indexOf(row) + 1;
  form.querySelector('[data-routine-order-status]').textContent =
    `${exercises[row.dataset.exercise].name} en la posición ${position} de ${list.childElementCount}.`;
}

export function filterExerciseOptions(form, query) {
  let matches = 0;
  for (const option of form.querySelectorAll('.exercise-option')) {
    option.hidden = !exerciseMatches(exercises[option.dataset.exercise], query);
    if (!option.hidden) matches++;
  }
  form.querySelector('.exercise-no-matches').hidden = matches > 0;
}

export async function saveRoutine(form) {
  const fields = new FormData(form);
  const name = fields.get('name').trim();
  const ids = fields.getAll('exercise').filter(id => Object.hasOwn(exercises, id));
  if (!name || !ids.length) {
    form.querySelector('.form-error').textContent = 'Escribe un nombre y selecciona al menos un ejercicio.';
    return null;
  }
  const previous = saved.routines.find(routine => routine.id === form.dataset.id);
  if (form.dataset.id && !previous) throw new Error('Esta rutina se eliminó en otro dispositivo. Vuelve a cargar la lista de rutinas.');
  const next = { id: previous?.id ?? form.dataset.newRoutineId ?? newId(), name, exercises: ids, days: previous?.days };
  form.dataset.newRoutineId = next.id;
  const routines = saved.routines.some(routine => routine.id === next.id) ?
    saved.routines.map(routine => routine.id === next.id ? next : routine) : [...saved.routines, next];
  return { persisted: await saveDiary({ routines }), name };
}

export function confirmDeleteRoutine(id) {
  const routine = saved.routines.find(entry => entry.id === id);
  if (!routine) return;
  showDialog('Eliminar rutina', routine.name, `
    <form id="routine-delete-form" data-id="${esc(id)}">
      <div class="dialog-body">
        <p>Se eliminará esta rutina. Los entrenamientos guardados, los pesos y la progresión seguirán en tu historial.</p>
        <p class="form-error" role="alert"></p>
      </div>
      <div class="dialog-footer"><button class="button" type="button" data-action="dialog-close" autofocus>Cancelar</button><button class="button primary" type="submit">Eliminar rutina</button></div>
    </form>`);
}

export function deleteRoutine(form) {
  const routines = saved.routines.filter(routine => routine.id !== form.dataset.id);
  return routines.length === saved.routines.length || saveDiary({ routines });
}

export function confirmDeleteWorkout(id) {
  const session = saved.sessions.find(entry => entry.id === id);
  if (!session) return;
  showDialog('Eliminar entrenamiento', session.title, `
    <form id="workout-delete-form" data-id="${esc(id)}">
      <div class="dialog-body">
        <p>Se quitará esta sesión del historial y se actualizará la progresión con las sesiones restantes.</p>
        <p class="form-error" role="alert"></p>
      </div>
      <div class="dialog-footer">${button('Cancelar', 'dialog-close')}<button class="button primary" type="submit">Eliminar entrenamiento</button></div>
    </form>`);
  dialog.querySelector('#workout-delete-form [data-action="dialog-close"]').focus();
}

export function deleteWorkout(form) {
  return removeWorkout(form.dataset.id);
}

export function showExerciseRoutine(id) {
  if (!Object.hasOwn(exercises, id)) return;
  if (!saved.routines.length) {
    showRoutine('', id);
    return;
  }
  const choices = saved.routines.filter(routine => !routine.exercises.includes(id));
  showDialog('Añadir a rutina', exercises[id].name, choices.length ? `
    <form id="exercise-routine-form" data-exercise="${id}">
      <div class="dialog-body">
        <label class="stack-label">Rutina<select name="routine" required autofocus>
          ${choices.map(routine => `<option value="${esc(routine.id)}">${esc(routine.name)}</option>`).join('')}
        </select></label>
        <p class="form-error" role="alert"></p>
      </div>
      <div class="dialog-footer">${button('Cancelar', 'dialog-close')}<button class="button primary" type="submit">Añadir ejercicio</button></div>
    </form>` : `<div class="dialog-body">El ejercicio ya está incluido en todas tus rutinas.</div>
      <div class="dialog-footer">${button('Cerrar', 'dialog-close')}</div>`);
}

export async function saveExerciseRoutine(form) {
  const exerciseId = form.dataset.exercise;
  const selected = new FormData(form).get('routine');
  const routine = saved.routines.find(entry => entry.id === selected);
  if (!Object.hasOwn(exercises, exerciseId) || !routine || routine.exercises.includes(exerciseId)) return null;
  const routines = saved.routines.map(entry => entry === routine ? { ...routine, exercises: [...routine.exercises, exerciseId] } : entry);
  return { persisted: await saveDiary({ routines }), name: routine.name };
}

function setRow(index, set, previous, exercise) {
  const loadLabel = exercise.dumbbells === 2 ? 'Kg por mancuerna' : exercise.bodyweight ? 'Kg de lastre' : 'Kg';
  const repsLabel = exercise.repsPerArm ? 'Repeticiones por brazo' : exercise.alternating ? 'Repeticiones totales' : 'Repeticiones';
  return `<div class="set-row" data-set>
    <span class="set-index">${index}</span>
    <span class="set-previous">${previous ? `${number(previous.kg)} × ${previous.reps}` : '—'}</span>
    <input type="number" class="kg" min="0" max="999" step="0.1" inputmode="decimal" value="${set.kg}" aria-label="${loadLabel}, serie ${index}, ${esc(exercise.name)}" required>
    <input type="number" class="reps" min="1" max="100" step="1" inputmode="numeric" value="${set.reps}" aria-label="${repsLabel}, serie ${index}, ${esc(exercise.name)}" required>
    <label class="set-check"><input type="checkbox" aria-label="Completar serie ${index}, ${esc(exercise.name)}"><span>${icon('check', 17)}</span></label>
  </div>`;
}

export function showWorkout(id) {
  const routine = saved.routines.find(entry => entry.id === id);
  if (routine) showWorkoutForm(routine.name, routine.exercises, true);
}

export function showExerciseWorkout(id) {
  if (Object.hasOwn(exercises, id)) showWorkoutForm(exercises[id].name, [id]);
}

function workoutRecord(exercise, set) {
  if (!set) return '';
  const unit = exercise.dumbbells === 2 ? 'kg por mancuerna' : exercise.bodyweight ? 'kg de lastre' : 'kg';
  const load = exercise.bodyweight && set.kg === 0 ? 'Sin lastre ·' : `${number(set.kg)} ${unit} ×`;
  const repsUnit = exercise.repsPerArm ? 'reps por brazo' : exercise.alternating ? 'reps totales' : 'reps';
  return `<p class="workout-record">Mejor serie <strong>${load} ${set.reps} ${repsUnit}</strong></p>`;
}

function workoutExercise(id, bestSet, editable) {
  const exercise = exercises[id];
  const name = esc(exercise.name);
  const previous = exerciseHistory(id)[0]?.sets ?? [];
  const loadUnit = exercise.dumbbells === 2 ? 'Kg/u' : exercise.bodyweight ? 'Lastre (kg)' : 'Kg';
  const repsUnit = exercise.repsPerArm ? 'Reps/brazo' : exercise.alternating ? 'Reps totales' : 'Reps';
  return `<section class="workout-exercise" data-exercise="${id}">
    <div class="workout-exercise-heading">
      <h3 tabindex="-1"><span class="metric-icon orange">${icon('dumbbell', 17)}</span>${name}</h3>
      ${workoutRecord(exercise, bestSet)}
    </div>
    ${exercise.dumbbells === 2 ? '<p class="helper">Indica los kilos de una mancuerna. El volumen suma las dos.</p>' : ''}
    ${exercise.alternating ? '<p class="helper">Cuenta las repeticiones totales de ambas piernas.</p>' : ''}
    ${exercise.repsPerArm ? '<p class="helper">Anota las repeticiones de un brazo.</p>' : ''}
    <div class="set-table"><div class="set-row set-head" aria-hidden="true"><span>Serie</span><span>Anterior</span><span>${loadUnit}</span><span>${repsUnit}</span><span>OK</span></div>
      <div class="set-rows">${[0, 1, 2].map(index => setRow(index + 1, previous[index] ?? exerciseAsSet(exercise), previous[index], exercise)).join('')}</div>
    </div>
    <div class="workout-exercise-actions">
      ${button('Añadir serie', 'set-add', { glyph: 'plus', value: id, style: 'compact' })}
      ${editable ? `<button class="button compact" type="button" data-action="workout-exercise-edit" data-value="change" aria-label="Cambiar ejercicio ${name}">Cambiar</button>
        <button class="button compact" type="button" data-action="workout-exercise-edit" data-value="remove" aria-label="Quitar ejercicio ${name}">Quitar</button>` : ''}
    </div>
  </section>`;
}

function showWorkoutForm(title, exerciseIds, editable = false) {
  const bestSets = bestExerciseSets();
  showDialog(title, 'Registra la carga y marca las series completadas.', `
    <form id="workout-form" data-title="${esc(title)}" data-started="${Date.now()}" novalidate>
      <div class="dialog-body workout-body">
        ${editable ? `<div class="workout-add">${button('Añadir ejercicio', 'workout-exercise-edit', { glyph: 'plus', value: 'add' })}</div>` : ''}
        <div class="workout-exercises">${exerciseIds.map(id => workoutExercise(id, bestSets.get(id), editable)).join('')}</div>
        <p class="form-error" role="alert"></p>
      </div>
      <div class="dialog-footer workout-footer"><div class="workout-summary" role="status"><strong>0 series</strong><small>0 kg de volumen</small></div>
        <button class="button primary" type="submit">${icon('check', 17)} Guardar sesión</button>
      </div>
    </form>`, true);
}

function applyWorkoutExercise(form, group, id) {
  const list = form.querySelector('.workout-exercises');
  if (id) {
    const markup = workoutExercise(id, bestExerciseSets().get(id), true);
    if (group) group.insertAdjacentHTML('beforebegin', markup);
    else list.insertAdjacentHTML('beforeend', markup);
  }
  const next = id
    ? group?.previousElementSibling ?? list.lastElementChild
    : group.nextElementSibling ?? group.previousElementSibling;
  group?.remove();
  updateWorkout(form);
  (next?.querySelector('h3') ?? form.querySelector('.workout-add button')).focus();
}

export function editWorkoutExercise(control, action) {
  const form = control.form;
  if (form.dataset.saving) return;
  const group = control.closest('.workout-exercise');
  const remove = action === 'remove';
  const hasCompletedSets = group?.querySelector('.set-check input:checked');
  if (remove && !hasCompletedSets) {
    applyWorkoutExercise(form, group);
    return;
  }
  const title = remove ? 'Quitar ejercicio' : group ? 'Cambiar ejercicio' : 'Añadir ejercicio';
  const used = new Set(Array.from(form.querySelectorAll('.workout-exercise'), row => row.dataset.exercise));
  const choices = remove ? '' : exerciseList.filter(exercise => !used.has(exercise.id)).map(exercise =>
    `<label class="exercise-option" data-exercise="${exercise.id}">
      <input type="radio" name="exercise" value="${exercise.id}">
      <span>${esc(exercise.name)}<small>${esc(exercise.muscle)} · ${esc(exercise.equipment)}</small></span>
    </label>`,
  ).join('');
  const editor = document.createElement('dialog');
  editor.className = 'workout-exercise-editor';
  editor.setAttribute('aria-labelledby', 'workout-exercise-title');
  editor.innerHTML = `<header class="dialog-header"><div>
    <h2 id="workout-exercise-title">${title}</h2>
    ${group ? `<p>${esc(exercises[group.dataset.exercise].name)}</p>` : ''}
    </div></header>
    <form method="dialog">
      <div class="dialog-body">
        ${hasCompletedSets ? '<p class="workout-edit-notice">Se quitarán las series completadas de este ejercicio de la sesión.</p>' : ''}
        ${remove ? '' : `<label class="search-field">${icon('search', 17)}<span class="sr-only">Buscar ejercicio para la sesión</span>
          <input type="search" placeholder="Buscar por ejercicio o equipo" autofocus>
        </label>
        <div class="exercise-options workout-options">
          ${choices}
          <p class="empty exercise-no-matches"${choices ? ' hidden' : ''}>No hay ejercicios disponibles para esta búsqueda.</p>
        </div>`}
      </div>
      <div class="dialog-footer">
        <button type="button" class="button secondary"${remove ? ' autofocus' : ''}>Cancelar</button>
        <button class="button primary" type="submit"${remove ? '' : ' disabled'}>${title}</button>
      </div>
    </form>`;
  editor.querySelector('button[type="button"]').addEventListener('click', () => editor.close());
  if (!remove) {
    const search = editor.querySelector('input[type="search"]');
    const apply = editor.querySelector('button[type="submit"]');
    editor.addEventListener('input', event => {
      if (event.target === search) filterExerciseOptions(editor, search.value);
      const selected = editor.querySelector('input[name="exercise"]:checked');
      if (selected?.closest('.exercise-option').hidden) selected.checked = false;
      apply.disabled = !selected?.checked;
    });
  }
  editor.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const selected = editor.querySelector('input[name="exercise"]:checked')?.value;
    if (!remove && !selected) return;
    editor.close();
    applyWorkoutExercise(form, group, selected);
  });
  editor.addEventListener('close', () => editor.remove(), { once: true });
  dialog.append(editor);
  editor.showModal();
}

function exerciseAsSet(exercise) {
  return { kg: exercise.load ?? 0, reps: exercise.reps ?? 10 };
}

export function addSet(control) {
  const group = control.closest('[data-exercise]');
  const fields = group.querySelector('.set-rows');
  const last = fields.lastElementChild;
  const exercise = exercises[group.dataset.exercise];
  const defaults = exerciseAsSet(exercise);
  const set = { kg: last.querySelector('.kg').value || defaults.kg, reps: last.querySelector('.reps').value || defaults.reps };
  fields.insertAdjacentHTML('beforeend', setRow(fields.childElementCount + 1, set, undefined, exercise));
  fields.lastElementChild.querySelector('.kg').focus();
}

function completed(form) {
  return Array.from(form.querySelectorAll('.set-check input:checked'), input => input.closest('[data-set]'));
}

function readSet(row) {
  return {
    exercise: row.closest('[data-exercise]').dataset.exercise,
    kg: row.querySelector('.kg').valueAsNumber,
    reps: row.querySelector('.reps').valueAsNumber,
  };
}

export function updateWorkout(form) {
  const rows = completed(form);
  const sets = rows.map(readSet).filter(set => Number.isFinite(set.kg) && Number.isFinite(set.reps));
  form.querySelector('.workout-summary').innerHTML = `<strong>${rows.length} ${rows.length === 1 ? 'serie' : 'series'}</strong><small>${number(volume(sets))} kg de volumen</small>`;
  form.querySelector('.form-error').textContent = '';
}

export async function saveWorkout(form) {
  const rows = completed(form);
  if (!rows.length) {
    form.querySelector('.form-error').textContent = 'Marca al menos una serie como completada.';
    return null;
  }
  for (const row of rows) {
    const invalid = row.querySelector('input[type="number"]:invalid');
    if (invalid) {
      invalid.reportValidity();
      return null;
    }
  }
  const sets = rows.map(readSet);
  const session = {
    id: form.dataset.sessionId ?? newId(), title: form.dataset.title, date: referenceDay(), sets,
    minutes: Math.max(1, Math.round((Date.now() - Number(form.dataset.started)) / 60_000)),
  };
  form.dataset.sessionId = session.id;
  return recordWorkout(session);
}
