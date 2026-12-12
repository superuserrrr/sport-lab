import { exercises } from './catalog.js';
export { exerciseList, exercises } from './catalog.js';

export const isDemo = typeof document === 'undefined' || document.documentElement.dataset.mode !== 'nas';
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });
export const referenceDay = () => isDemo ? '2026-12-06' : localDate.format(new Date());
export const REFERENCE_DAY = referenceDay();
export const DAY_MS = 86_400_000;
export const demoRoutines = [
  { id: 'dia-1', name: 'Pecho y bíceps', exercises: ['press', 'curl', 'laterales'], days: 'Día 1' },
  { id: 'dia-2', name: 'Dorsal y tríceps', exercises: ['jalon', 'triceps'], days: 'Día 2' },
  { id: 'dia-3', name: 'Pierna', exercises: ['prensa'], days: 'Día 3' },
  { id: 'dia-4', name: 'Hombro', exercises: ['laterales', 'press'], days: 'Día 4' },
  { id: 'dia-5', name: 'Repaso muscular', exercises: ['jalon', 'curl', 'triceps'], days: 'Día 5' },
];
export const types = {
  Fuerza: { icon: 'dumbbell', color: 'orange' },
  Carrera: { icon: 'run', color: 'green' },
  Pádel: { icon: 'racket', color: 'purple' },
  Caminata: { icon: 'steps', color: 'blue' },
  Ciclismo: { icon: 'bike', color: 'blue' },
  Otros: { icon: 'activity', color: 'orange' },
};

export function day(offset, date = REFERENCE_DAY) {
  return new Date(Date.parse(date + 'T12:00:00Z') + offset * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

export function demoSessions() {
  if (!isDemo) return [];
  const offsets = [175, 159, 144, 130, 116, 103, 91, 77, 65, 53, 47, 42, 37, 33, 29, 27, 24, 21, 19, 17, 15, 12, 10, 8, 6, 4, 2, 1];
  return offsets.map((offset, index) => {
    const routine = demoRoutines[index % demoRoutines.length];
    const factor = 0.62 + (1 - offset / 175) * 0.39;
    return {
      id: 'session-' + offset,
      title: routine.name,
      date: day(-offset),
      minutes: 38 + (index * 7) % 22,
      sets: routine.exercises.flatMap(id => {
        const { load, reps } = exercises[id];
        const max = Math.min(load, Math.round(load * factor / 2.5) * 2.5);
        const step = Math.min(5, Math.max(2, load / 9));
        return [2, 1, 0].map((stepIndex, setIndex) => ({
          exercise: id, kg: Math.round(Math.max(0, max - stepIndex * step) * 2) / 2, reps: reps + (2 - setIndex) * 2,
        }));
      }),
    };
  });
}

const runningTitles = ['Rodaje aeróbico', 'Cambios de ritmo', 'Rodaje por el parque', 'Tirada larga'];
const pastRuns = Array.from({ length: 34 }, (_, monthIndex) => {
  const count = 3 + (monthIndex * 5 + Math.floor(monthIndex / 3)) % 4;
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(2024, monthIndex, 4 + index * 4)).toISOString().slice(0, 10);
    const distance = (48 + (monthIndex * 11 + index * 17) % 70 + Math.floor(monthIndex / 4) * 3) / 10;
    const minutes = Math.round(distance * (5.1 + (monthIndex * 4 + index * 7) % 17 / 10));
    return { id: `carrera-${date}`, title: runningTitles[index % runningTitles.length], type: 'Carrera', date, distance, minutes };
  });
}).flat();

const recentCardio = [
  { id: 'cardio-1', title: 'Rodaje suave', type: 'Carrera', ago: 0, minutes: 34, distance: 5.6 },
  { id: 'cardio-2', title: 'Partido de pádel', type: 'Pádel', ago: 3, minutes: 74 },
  { id: 'cardio-3', title: 'Paseo de tarde', type: 'Caminata', ago: 5, minutes: 38, distance: 3.2 },
  { id: 'cardio-4', title: 'Fondo del domingo', type: 'Carrera', ago: 7, minutes: 58, distance: 9.8 },
  { id: 'cardio-5', title: 'Partido de pádel', type: 'Pádel', ago: 11, minutes: 83 },
  { id: 'cardio-6', title: 'Ruta en bici', type: 'Ciclismo', ago: 16, minutes: 62, distance: 22.4 },
  { id: 'cardio-7', title: 'Rodaje por el parque', type: 'Carrera', ago: 23, minutes: 32, distance: 5.2 },
  { id: 'cardio-8', title: 'Caminata larga', type: 'Caminata', ago: 28, minutes: 54, distance: 4.1 },
  { id: 'cardio-9', title: 'Carrera progresiva', type: 'Carrera', ago: 36, minutes: 44, distance: 7.4 },
].map(({ ago, ...activity }) => ({ ...activity, date: day(-ago) }));
export let cardio = isDemo ? [...recentCardio, ...pastRuns] : [];

export let wellness = Array.from({ length: isDemo ? 366 : 0 }, (_, index) => {
  const ago = 365 - index;
  const wave = Math.sin(ago * 1.22) * 18 + Math.cos(ago * 0.51) * 27;
  const minutes = ago === 0 ? 462 : Math.round(453 - ago / 15 + wave);
  const deep = ago === 0 ? 92 : Math.round(minutes * (0.18 + Math.sin(ago) * 0.035));
  const rem = ago === 0 ? 115 : Math.round(minutes * (0.23 + Math.cos(ago * 0.77) * 0.045));
  return {
    date: day(-ago), minutes, deep, rem,
    light: minutes - deep - rem,
    awake: ago === 0 ? 18 : Math.round(21 + Math.cos(ago * 0.9) * 8),
    score: ago === 0 ? 84 : Math.round(80 - ago / 60 + wave / 6),
    hrv: Math.round(47 - ago / 75 + Math.cos(ago * 0.6) * 5),
    battery: ago === 0 ? 82 : Math.round(72 + Math.sin(ago * 0.86) * 13 + Math.cos(ago * 0.31) * 8),
    stress: ago === 0 ? 34 : Math.round(35 + Math.sin(ago * 0.5) * 9 + Math.cos(ago * 0.84) * 6),
    heart: Math.round(57 + Math.sin(ago * 0.4) * 4),
    weight: ago === 0 ? 94.2 : Math.round((94.2 + ago * 0.044 + Math.sin(ago * 1.12) * 0.2) * 10) / 10,
  };
});

export let latestWellness = wellness.at(-1);

export function receiveGarminData(data) {
  if (isDemo) return;
  cardio = data?.activities ?? [];
  wellness = data?.wellness ?? [];
  latestWellness = wellness.findLast(night => Number.isFinite(night.minutes));
}
export const phaseDefs = [
  { key: 'deep', title: 'Profundo', color: 'deep' },
  { key: 'light', title: 'Ligero', color: 'light' },
  { key: 'rem', title: 'REM', color: 'rem' },
  { key: 'awake', title: 'Despierto', color: 'awake' },
];
