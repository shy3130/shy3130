import { readFileSync } from 'node:fs';

// Group the GitHub calendar by Monday and stop at the latest reported date.
const { days: calendar, releases } = JSON.parse(readFileSync(0, 'utf8'));
const last = calendar.at(-1).date;
const length = 23 * 7 + (new Date(last).getUTCDay() || 7);
const days = calendar.slice(-length);
const start = Date.parse(last) - (length - 1) * 86400000;
if (days.length !== length || days.some(({ date, contributionCount }, i) =>
  new Date(start + i * 86400000).toISOString().slice(0, 10) !== date ||
  !Number.isSafeInteger(contributionCount) || contributionCount < 0
)) throw new Error('Incomplete GitHub contribution calendar');

const total = days.reduce((n, day) => n + day.contributionCount, 0).toLocaleString('en-US');
const active = days.filter(day => day.contributionCount > 0).length;

// Seven paths, Monday through Sunday. Each ten-unit slot represents one week.
const inputs = [];
for (let d = 0; d < 7; d++) {
  const offset = d - 3;
  const y = 208 + offset * 32;
  const path = `M-10 ${y} C80 ${y + offset * 6},107 ${204 + offset * 5},229 ${204 + offset * 5}`;
  const color = d < 2 ? '#82e9ff' : d < 5 ? '#9acbff' : '#d5bfff';
  const dots = [];
  for (let w = 0; w < 24; w++) {
    const day = days[w * 7 + d];
    if (!day?.contributionCount) continue;
    const size = (1.4 + Math.min(5.5, Math.log2(1 + day.contributionCount) * .72)).toFixed(1);
    dots.push(`<use xlink:href="#lane${d}" class="day" stroke-width="${size}" style="--start:${-w * 10 - 5}px"><title>${day.date} · ${day.contributionCount} 次</title></use>`);
  }
  inputs.push(`<g>
    <g stroke="#789bec" opacity=".55" stroke-width="1"><path id="lane${d}" d="${path}" pathLength="240"/></g>
    <use xlink:href="#lane${d}" stroke="#679dff" stroke-width="7" opacity=".06"/>
    <g stroke="${color}">${dots.join('')}</g>
  </g>`);
}

const projects = [
  ['sessora', '#54efd0'],
  ['tick-stock-panel', '#59c3ff'],
  ['codex-token-monitor', '#b09aff'],
  ['zcode-tps-monitor', '#ff83bb'],
  ['dsh-quota', '#ffb473'],
];
const outputs = projects.map(([repo, color], i) => {
  const y = 54 + i * 76;
  const path = `M276 206 H310 C382 206 358 ${y} 436 ${y} H464`;
  const name = repo === 'sessora' ? 'Sessora' : repo;
  const tag = releases[repo];
  const version = /^v?\d[\w.+-]{0,14}$/.test(tag) ? tag : '—';
  const fit = version.length > 9 ? ' textLength="143" lengthAdjust="spacingAndGlyphs"' : '';
  return `<g color="${color}" style="--delay:-${i * .36}s">
    <g stroke="currentColor" fill="none">
      <path id="route${i}" d="${path}" pathLength="200"/>
      <use xlink:href="#route${i}" stroke-width="12" opacity=".055"/>
      <use xlink:href="#route${i}" stroke-width="5" opacity=".18"/>
      <use xlink:href="#route${i}" class="pulse" stroke-width="3.2" stroke-linecap="round"/>
      <use xlink:href="#route${i}" class="packet" stroke="white" stroke-width="4.5" stroke-linecap="round"/>
    </g>
    <g transform="translate(464 ${y})">
      <circle r="16" fill="currentColor" opacity=".12"/>
      <circle class="gate" r="12" fill="currentColor" opacity=".2"/>
      <circle r="9" fill="#0a0f1f" stroke="currentColor" stroke-width="2"/>
      <circle class="hit" r="4" fill="currentColor"/>
    </g>
    <text x="495" y="${y + 10}" class="name">${name}</text>
    <text x="962" y="${y + 10}" class="version" text-anchor="end" fill="currentColor"${fit}>${version}</text>
  </g>`;
});

const template = readFileSync(new URL('flow.svg', import.meta.url), 'utf8');
process.stdout.write(template
  .replaceAll('TOTAL', total)
  .replaceAll('ACTIVE', active)
  .replace('PERIOD', `${days[0].date} 至 ${last}`)
  .replace('<!-- inputs -->', inputs.join('\n'))
  .replace('<!-- outputs -->', outputs.join('\n')));
