import { formatDate, number, volume } from './model.js';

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

export const chartTooltip = '<span class="chart-tooltip" aria-hidden="true" hidden></span>';

export function barChart(series, { label, action, selected, maximum, step, unit }) {
  const ticks = Array.from({ length: maximum / step + 1 }, (_, index) => index * step);
  return `<div class="bar-chart" data-chart role="group" aria-label="${esc(label)}">
    <div class="bar-scale" aria-hidden="true">${ticks.map(value =>
      `<span data-chart-style="--level:${value / maximum * 100}%">${number(value)} ${unit}</span>`,
    ).join('')}</div>
    <div class="week-chart" data-chart-style="--columns:${series.length}">${series.map(point =>
      `<button class="day-column" type="button" aria-pressed="${point.id === selected}" aria-label="${esc(point.accessibleLabel)}" data-chart-point data-action="${action}" data-value="${esc(point.id)}">
        <span class="bar-track" aria-hidden="true"><span class="day-bar" data-chart-style="--height:${point.value / maximum * 100}%"><span class="bar-value">${esc(point.text)}</span></span></span>
        <span>${esc(point.label)}</span>
      </button>`,
    ).join('')}</div>${chartTooltip}
  </div>`;
}

function smoothPath(points) {
  const segments = points.slice(1);
  const slopes = segments.map(([x, y], index) => (y - points[index][1]) / (x - points[index][0]));
  const tangent = index => {
    const previous = slopes[index - 1] ?? slopes[index] ?? 0;
    const next = slopes[index] ?? previous;
    // Keep each segment monotone and flatten the tangent at a peak or valley.
    return previous * next > 0 ? 2 * previous * next / (previous + next) : 0;
  };
  const coordinate = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const curves = segments.map(([x, y], index) => {
    const [fromX, fromY] = points[index];
    const handle = (x - fromX) / 3;
    const start = coordinate(fromX + handle, fromY + handle * tangent(index));
    const end = coordinate(x - handle, y - handle * tangent(index + 1));
    return ` C${start} ${end} ${coordinate(x, y)}`;
  });
  return `M${coordinate(...points[0])}${curves.join('')}`;
}

export function plot(series, { id, unit = '', color = 'orange', zero = false, decimals = 1, title = 'Gráfica', initial = series.length - 1 } = {}) {
  if (!series.length) return empty('No hay registros en este periodo.');
  const width = 560;
  const height = 172;
  const right = 18;
  const top = 14;
  const bottom = 142;
  const values = series.map(point => point.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = (high - (zero ? 0 : low)) || Math.max(high * 0.1, 1);
  const steps = [1, 2, 2.5, 5, 10];
  const rawStep = span / 3;
  const exponent = Math.floor(Math.log10(rawStep));
  const magnitude = 10 ** exponent;
  const multiplier = steps.find(candidate => candidate * magnitude >= rawStep) ?? 10;
  const step = multiplier * magnitude;
  const firstTick = zero ? 0 : Math.max(0, Math.floor((low - span * 0.08) / step));
  const lastTick = Math.max(firstTick + 3, Math.ceil(high / step));
  const min = firstTick * step;
  const max = lastTick * step;
  const tickDecimals = Math.max(0, -exponent + (multiplier === 2.5 ? 1 : 0));
  const ticks = Array.from({ length: lastTick - firstTick + 1 }, (_, index) => {
    const value = (lastTick - index) * step;
    return { value, label: number(value, tickDecimals) };
  });
  const left = Math.max(43, ...ticks.map(tick => tick.label.length * 7.5 + 6));
  const x = index => left + (series.length === 1 ? 0.5 : index / (series.length - 1)) * (width - left - right);
  const y = value => bottom - (value - min) / (max - min) * (bottom - top);
  const points = series.map((point, index) => [x(index), y(point.value)]);
  const trend = series.map((point, index) => [points[index][0], y(point.smooth ?? point.value)]);
  const line = smoothPath(trend);
  const area = `${line} L${points.at(-1)[0]} ${bottom} L${points[0][0]} ${bottom}Z`;
  const showDots = series.length <= 30;
  const hasTrend = series.some(point => point.smooth !== undefined);
  const labelCount = Math.min(6, series.length);
  const labels = new Set(Array.from({ length: labelCount }, (_, index) =>
    labelCount === 1 ? 0 : Math.round(index * (series.length - 1) / (labelCount - 1)),
  ));
  const valueLabel = point => `${point.label} · ${number(point.value, decimals)}${unit ? ' ' + unit : ''}`;
  return `<div class="plot ${color}${hasTrend ? ' plot-smoothed' : ''}" data-plot>
    <div class="plot-canvas" data-chart>
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title + '. ' + valueLabel(series[initial]))}">
        <defs><linearGradient id="fill-${id}" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="currentColor" stop-opacity=".13"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
        ${ticks.map(({ value, label }) => `<line x1="${left}" y1="${y(value)}" x2="${width - right}" y2="${y(value)}" class="grid-line"/><text x="0" y="${y(value) + 4}" class="axis-label">${label}</text>`).join('')}
        <path d="${area}" fill="url(#fill-${id})"/>
        <line class="plot-guide" y1="${top}" y2="${bottom}" visibility="hidden"/>
        <path class="plot-line" pathLength="1" d="${line}"/>
        ${showDots ? points.map(([px, py], index) => `<circle class="data-dot" data-dot="${index}" cx="${px}" cy="${py}" r="2.5"/>`).join('') : ''}
        <circle class="data-dot active" cx="${points[initial][0]}" cy="${points[initial][1]}" r="4.4"/>
        ${series.map((point, index) => labels.has(index) ? `<text x="${x(index)}" y="166" text-anchor="${index === 0 && series.length > 1 ? 'start' : index === series.length - 1 && series.length > 1 ? 'end' : 'middle'}" class="axis-label">${esc(point.label)}</text>` : '').join('')}
      </svg>
      <div class="plot-targets" data-chart-style="--plot-left:${left / width * 100}%;--plot-right:${right / width * 100}%;--plot-bottom:${(height - bottom) / height * 100}%">
        ${series.map((point, index) => {
          const slots = series.length - 1;
          const start = index === 0 ? 0 : (index - .5) / slots * 100;
          const end = index === slots ? 100 : (index + .5) / slots * 100;
          const [px, py] = points[index];
          return `<button type="button" tabindex="${showDots || index === initial ? 0 : -1}" data-chart-style="--hit-start:${start}%;--hit-width:${end - start}%" aria-label="${esc(valueLabel(point))}" data-chart-point data-point="${index}" data-x="${px}" data-y="${py}"></button>`;
        }).join('')}
      </div>
      ${chartTooltip}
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
    [4 + index * 102 / (values.length - 1), 32 - (value - min) * 26 / (max - min || 1)],
  );
  return `<svg class="sparkline" viewBox="0 0 110 36" aria-hidden="true"><path d="${smoothPath(coordinates)}"/></svg>`;
}

export function workoutList(entries, showSummary = true) {
  if (!entries.length) return empty('Aún no hay entrenamientos registrados.');
  return `<div class="activity-list">${entries.map(entry => {
    const count = entry.sets.length;
    return `<button class="activity-row" type="button" data-action="workout-detail" data-value="${esc(entry.id)}">
      <span class="metric-icon orange">${icon('dumbbell', 18)}</span>
      <span class="activity-name"><strong>${esc(entry.title)}</strong><small>${formatDate(entry.date)}${entry.pending ? ' · Pendiente' : ''}</small></span>
      ${showSummary ? `<span class="activity-measure">${count} ${count === 1 ? 'serie' : 'series'} · ${number(volume(entry.sets))} kg</span>` : ''}${icon('chevron', 16)}
    </button>`;
  }).join('')}</div>`;
}
