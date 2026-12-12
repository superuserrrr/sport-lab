import { types } from './data.js';
import { duration, formatDate, number, volume } from './model.js';

const paths = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  dumbbell: '<path d="M6.5 6.5 17.5 17.5m-13-7.5L10 4.5a1.4 1.4 0 0 0 0-2l-.5-.5a1.4 1.4 0 0 0-2 0L2 7.5a1.4 1.4 0 0 0 0 2l.5.5a1.4 1.4 0 0 0 2 0zm9.5 9.5 5.5-5.5a1.4 1.4 0 0 1 2 0l.5.5a1.4 1.4 0 0 1 0 2L16.5 22a1.4 1.4 0 0 1-2 0l-.5-.5a1.4 1.4 0 0 1 0-2zM3.5 3.5l2 2m13 13 2 2"/>',
  library: '<path d="M4 19V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v14m3 0V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v14m5.5 0-3-13M3 20h19"/>',
  trend: '<path d="M3 17 10 10l4 4 7-8m-6 0h6v6"/>',
  activity: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  moon: '<path d="M20.9 13.35A9 9 0 0 1 10.65 3.1a9 9 0 1 0 10.25 10.25Z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/><path d="M4 12h4l2-3 3 6 2-3h4"/>',
  scale: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9a4 4 0 0 1 8 0m-4 0 2-2"/>',
  battery: '<rect x="2" y="6" width="18" height="12" rx="2"/><path d="M22 10v4m-10-5-3 4h4l-1 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5h.01m3 0h.01m3 0h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9 4 1-2h4l1 2 2 1 2-.1 2 3.2-1 1.9v2l1 2-2 3.4-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3.4 1-2v-2l-1-2 2-3.2L7 5z" transform="translate(0 1)"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  upRight: '<path d="M7 17 17 7M7 7h10v10"/>',
  play: '<path d="m8 5 12 7-12 7V5z" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  run: '<circle cx="15" cy="4.5" r="2"/><path d="m12 21 3-6-4-3 2-4m-5 2 3-2h3l3 4h3M3 17h5l2-3"/>',
  racket: '<ellipse cx="14.5" cy="9.5" rx="5.6" ry="7" transform="rotate(42 14.5 9.5)"/><path d="m10 15-6 6m8-11 4-2m-2 5 4-2"/>',
  steps: '<path d="M8 14c-2 0-4-3-4-6s1-5 3-5 3 3 3 6-1 5-2 5zm8 4c2 0 4-3 4-6s-1-5-3-5-3 3-3 6 1 5 2 5zM7 18v2m10 0v2"/>',
  bike: '<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="M5 17 9 9l4 8H5m8 0 4-9 2 9M15 5h3m-11 4h4"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  edit: '<path d="m4 20 4-.8 11-11a1.4 1.4 0 0 0 0-2l-1.2-1.2a1.4 1.4 0 0 0-2 0l-11 11L4 20zm10-13 3 3"/>',
  link: '<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
};

export function icon(name, size = 19) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.activity}</svg>`;
}

export const esc = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

export function button(text, action, { glyph, style = 'secondary', value = '', disabled = false } = {}) {
  return `<button class="button ${style}" type="button" data-action="${action}" data-value="${esc(value)}"${disabled ? ' disabled' : ''}>${glyph ? icon(glyph, 16) : ''}${esc(text)}</button>`;
}

export function link(text, href, glyph = 'arrow') {
  return `<a class="text-link" href="${href}">${esc(text)}${icon(glyph, 16)}</a>`;
}

export function segmented(options, selected, action, label) {
  return `<div class="segmented" role="group" aria-label="${esc(label)}">${options.map(([value, name]) =>
    `<button type="button" aria-pressed="${String(value) === String(selected)}" data-action="${action}" data-value="${esc(value)}">${esc(name)}</button>`,
  ).join('')}</div>`;
}

export function selectField(label, options, selected, action, glyph) {
  return `<label class="select-field">${glyph ? icon(glyph, 16) : ''}<span class="sr-only">${esc(label)}</span><select data-change="${action}">
    ${options.map(([value, name]) => `<option value="${esc(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${esc(name)}</option>`).join('')}
  </select>${icon('down', 14)}</label>`;
}

export function metric(label, value, unit, subtitle, glyph, color = 'orange', href) {
  const content = `<div class="metric-heading"><span class="metric-icon ${color}">${icon(glyph, 17)}</span><span>${esc(label)}</span>${href ? icon('upRight', 15) : ''}</div>
    <div class="metric-value">${esc(value)}${unit ? ` <small>${esc(unit)}</small>` : ''}</div><div class="metric-caption">${esc(subtitle)}</div>`;
  return href ? `<a class="card metric" href="${href}">${content}</a>` : `<article class="card metric">${content}</article>`;
}

export function empty(message) {
  return `<p class="empty">${esc(message)}</p>`;
}

export function barChart(series, { label, action, selected, maximum, step, unit, className = '' }) {
  const ticks = Array.from({ length: maximum / step + 1 }, (_, index) => index * step);
  return `<div class="bar-chart ${className}" role="group" aria-label="${esc(label)}">
    <div class="bar-scale" aria-hidden="true">${ticks.map(value =>
      `<span style="--level:${value / maximum * 100}%">${number(value)} ${unit}</span>`,
    ).join('')}</div>
    <div class="week-chart" style="--columns:${series.length}">${series.map(point =>
      `<button class="day-column" type="button" aria-pressed="${point.id === selected}" aria-label="${esc(point.accessibleLabel)}" data-action="${action}" data-value="${esc(point.id)}">
        <span class="bar-track" aria-hidden="true"><span class="day-bar" style="--height:${point.value / maximum * 100}%"><span class="bar-value">${esc(point.text)}</span></span></span>
        <span>${esc(point.label)}</span>
      </button>`,
    ).join('')}</div>
  </div>`;
}

export function plot(series, { id, unit = '', color = 'orange', zero = false, decimals = 1, title = 'Gráfica', initial = series.length - 1 } = {}) {
  if (!series.length) return empty('No hay registros en este periodo.');
  const width = 560;
  const height = 172;
  const left = 43;
  const right = 18;
  const top = 14;
  const bottom = 142;
  const values = series.map(point => point.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = (high - low) || Math.max(high * 0.1, 1);
  const steps = [1, 2, 2.5, 5, 10];
  const rawStep = span / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = (steps.find(candidate => candidate * magnitude >= rawStep) ?? 10) * magnitude;
  const min = zero ? 0 : Math.max(0, Math.floor((low - span * 0.08) / step) * step);
  const max = Math.max(min + step * 3, Math.ceil(high / step) * step);
  const x = index => left + (series.length === 1 ? 0.5 : index / (series.length - 1)) * (width - left - right);
  const y = value => bottom - (value - min) / (max - min) * (bottom - top);
  const points = series.map((point, index) => [x(index), y(point.value)]);
  const line = points.map(([px, py], index) => `${index ? 'L' : 'M'}${px.toFixed(2)} ${py.toFixed(2)}`).join(' ');
  const area = `${line} L${points.at(-1)[0]} ${bottom} L${points[0][0]} ${bottom}Z`;
  const ticks = Array.from({ length: 4 }, (_, index) => max - index * (max - min) / 3);
  const labelCount = Math.min(6, series.length);
  const labels = new Set(Array.from({ length: labelCount }, (_, index) =>
    labelCount === 1 ? 0 : Math.round(index * (series.length - 1) / (labelCount - 1)),
  ));
  const valueLabel = point => `${point.label} · ${number(point.value, decimals)}${unit ? ' ' + unit : ''}`;
  return `<div class="plot ${color}" data-plot>
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title + '. ' + valueLabel(series[initial]))}">
      <defs><linearGradient id="fill-${id}" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
      ${ticks.map(value => `<line x1="${left}" y1="${y(value)}" x2="${width - right}" y2="${y(value)}" class="grid-line"/><text x="0" y="${y(value) + 4}" class="axis-label">${number(value, 1)}</text>`).join('')}
      <path d="${area}" fill="url(#fill-${id})"/>
      <path class="plot-line" d="${line}"/>
      ${series.map((point, index) => `<circle class="data-dot ${index === initial ? 'active' : ''}" data-dot="${index}" cx="${points[index][0]}" cy="${points[index][1]}" r="${index === initial ? 4.8 : 3.4}"/>
      ${labels.has(index) ? `<text x="${x(index)}" y="166" text-anchor="${index === 0 && series.length > 1 ? 'start' : index === series.length - 1 && series.length > 1 ? 'end' : 'middle'}" class="axis-label">${esc(point.label)}</text>` : ''}`).join('')}
    </svg>
    <div class="plot-targets" style="--plot-left:${left / width * 100}%;--plot-right:${right / width * 100}%">
      ${series.map((point, index) => `<button type="button" style="--position:${series.length === 1 ? 50 : index * 100 / (series.length - 1)}%;--hit:${Math.min(100, 100 / Math.max(1, series.length - 1))}%" aria-label="${esc(valueLabel(point))}" data-point="${index}" data-label="${esc(valueLabel(point))}"></button>`).join('')}
    </div>
    <output class="plot-readout" aria-live="polite">${esc(valueLabel(series[initial]))}</output>
  </div>`;
}

export function sparkline(series) {
  if (series.length < 2) return '';
  const values = series.map(point => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const coordinates = values.map((value, index) =>
    `${4 + index * 102 / (values.length - 1)},${32 - (value - min) * 26 / (max - min || 1)}`,
  ).join(' ');
  return `<svg class="sparkline" viewBox="0 0 110 36" aria-hidden="true"><polyline points="${coordinates}"/></svg>`;
}

function activitySummary(entry) {
  return entry.sets ? `${entry.sets.length} series · ${number(volume(entry.sets))} kg` :
    `${duration(entry.minutes)}${entry.distance ? ' · ' + number(entry.distance) + ' km' : ''}`;
}

export function activityList(entries, summarize = activitySummary) {
  if (!entries.length) return empty('No hay actividades para este filtro.');
  return `<div class="activity-list">${entries.map(entry => {
    const type = types[entry.type];
    const summary = summarize?.(entry);
    return `<button class="activity-row" type="button" data-action="activity-detail" data-value="${entry.id}">
      <span class="metric-icon ${type.color}">${icon(type.icon, 18)}</span>
      <span class="activity-name"><strong>${esc(entry.title)}</strong><small>${esc(entry.type)} · ${formatDate(entry.date)}${entry.pending ? ' · Pendiente' : ''}</small></span>
      ${summary ? `<span class="activity-measure">${esc(summary)}</span>` : ''}${icon('chevron', 16)}
    </button>`;
  }).join('')}</div>`;
}
