// Graphiques simples en SVG (une seule série par graphique, donc pas de légende :
// le titre de la carte la nomme). Un appui sur un point ou une barre affiche sa valeur.

import { esc } from './ui.js';

const W = 340;

function niceTicks(min, max, count = 4) {
  const span = max - min || 1;
  const raw = span / (count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 1000; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

const fmtNum = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

function xLabels(n) {
  // Au plus 5 étiquettes, toujours la première et la dernière.
  if (n <= 5) return new Set([...Array(n).keys()]);
  const set = new Set([0, n - 1]);
  const step = (n - 1) / 4;
  for (let k = 1; k < 4; k++) set.add(Math.round(k * step));
  return set;
}

/** points : [{ label, value, tip }] */
export function lineChart(points, { height = 190, unit = '', ariaLabel = '' } = {}) {
  const H = height;
  const pad = { l: 44, r: 18, t: 26, b: 30 };
  const vals = points.map((p) => p.value);
  let min = Math.min(...vals);
  let max = Math.max(...vals);
  if (max - min < 2) { min -= 1; max += 1; }
  const ticks = niceTicks(min, max, 4);
  const y0 = ticks[0];
  const y1 = ticks[ticks.length - 1];
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const x = (i) => pad.l + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v) => pad.t + ih - ((v - y0) / (y1 - y0)) * ih;
  const labels = xLabels(points.length);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const last = points[points.length - 1];
  const colW = points.length > 1 ? iw / (points.length - 1) : iw;

  return `<div class="chart">
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ariaLabel)}">
    ${ticks.map((t) => `<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}"/>
      <text class="axis" x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end">${fmtNum(t)}</text>`).join('')}
    ${points.map((p, i) => labels.has(i) ? `<text class="axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(p.label)}</text>` : '').join('')}
    <path class="line" d="${path}"/>
    ${points.map((p, i) => `<circle class="dot" cx="${x(i)}" cy="${y(p.value)}" r="4"/>`).join('')}
    <text class="value-label" x="${x(points.length - 1)}" y="${y(last.value) - 12}" text-anchor="${points.length > 1 ? 'end' : 'middle'}">${fmtNum(last.value)}${unit ? ` ${esc(unit)}` : ''}</text>
    ${points.map((p, i) => `<rect class="hit" data-tip="${esc(p.tip)}" x="${x(i) - colW / 2}" y="${pad.t - 10}" width="${colW}" height="${ih + 20}"/>`).join('')}
  </svg></div>`;
}

/** items : [{ label, value, tip }] — barres arrondies en haut, posées sur la ligne de base. */
export function barChart(items, { height = 180, max = null, highlightLast = true, ariaLabel = '', yTicks = null } = {}) {
  const H = height;
  const pad = { l: 40, r: 10, t: 24, b: 30 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const top = max ?? Math.max(10, ...items.map((i) => i.value));
  const ticks = yTicks || niceTicks(0, top, 3);
  const y1 = ticks[ticks.length - 1];
  const band = iw / items.length;
  const bw = Math.min(28, band * 0.62);
  const y = (v) => pad.t + ih - (v / y1) * ih;
  const labels = xLabels(items.length);
  const r = 4;

  const bars = items.map((it, i) => {
    const cx = pad.l + band * i + band / 2;
    const x0 = cx - bw / 2;
    const h = Math.max(0, (it.value / y1) * ih);
    const base = pad.t + ih;
    const cls = highlightLast && i === items.length - 1 ? 'bar bar-last' : 'bar';
    let bar = '';
    if (h > 0) {
      const rr = Math.min(r, h, bw / 2);
      const yt = base - h;
      bar = `<path class="${cls}" d="M${x0},${base}V${yt + rr}Q${x0},${yt} ${x0 + rr},${yt}H${x0 + bw - rr}Q${x0 + bw},${yt} ${x0 + bw},${yt + rr}V${base}Z"/>`;
    }
    return `${bar}
      ${labels.has(i) ? `<text class="axis" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(it.label)}</text>` : ''}
      <rect class="hit" data-tip="${esc(it.tip)}" x="${pad.l + band * i}" y="${pad.t - 10}" width="${band}" height="${ih + 20}"/>`;
  }).join('');

  const last = items[items.length - 1];
  const lastX = pad.l + band * (items.length - 1) + band / 2;
  return `<div class="chart">
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ariaLabel)}">
    ${ticks.map((t) => `<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}"/>
      <text class="axis" x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end">${fmtNum(t)}</text>`).join('')}
    <line class="baseline" x1="${pad.l}" x2="${W - pad.r}" y1="${pad.t + ih}" y2="${pad.t + ih}"/>
    ${bars}
    ${highlightLast && last && last.value > 0 ? `<text class="value-label" x="${lastX}" y="${y(last.value) - 8}" text-anchor="middle">${fmtNum(last.value)}</text>` : ''}
  </svg></div>`;
}

/** Affiche la valeur au toucher. */
export function bindChartTips(root) {
  root.querySelectorAll('.chart').forEach((chart) => {
    chart.addEventListener('click', (ev) => {
      const hit = ev.target.closest('[data-tip]');
      chart.querySelector('.chart-tip')?.remove();
      chart.querySelectorAll('.hit.on').forEach((h) => h.classList.remove('on'));
      if (!hit || !hit.dataset.tip) return;
      hit.classList.add('on');
      const tip = document.createElement('div');
      tip.className = 'chart-tip';
      tip.textContent = hit.dataset.tip;
      chart.appendChild(tip);
      const cr = chart.getBoundingClientRect();
      const hr = hit.getBoundingClientRect();
      const left = Math.min(Math.max(hr.left + hr.width / 2 - cr.left, 70), cr.width - 70);
      tip.style.left = `${left}px`;
    });
  });
}
