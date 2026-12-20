import { readFileSync } from 'node:fs';

// GitHub groups its calendar by Sunday. Use Monday through Sunday, including this week so far.
const { days: calendar, releases } = JSON.parse(readFileSync(0, 'utf8'));
const last = calendar.at(-1).date;
const length = 23 * 7 + (new Date(last).getUTCDay() || 7);
const days = calendar.slice(-length);
const start = Date.parse(last) - (length - 1) * 86400000;
if (days.length !== length || days.some(({ date, contributionCount }, i) =>
  new Date(start + i * 86400000).toISOString().slice(0, 10) !== date ||
  !Number.isSafeInteger(contributionCount) || contributionCount < 0
)) throw new Error('Incomplete GitHub contribution calendar');


const total = days.reduce((sum, day) => sum + day.contributionCount, 0);
const active = days.filter(day => day.contributionCount > 0).length;
const projects = [
  ['sessora', 'sessora'],
  ['tick-stock-panel', 'tsp-logo'],
  ['codex-token-monitor', 'tokens'],
  ['zcode-tps-monitor', 'speed'],
  ['dsh-quota', 'battery'],
];

const slides = projects.map(([repo, icon], i) => {
  const name = repo === 'sessora' ? 'Sessora' : repo;
  const tag = releases[repo];
  const version = /^v?\d[\w.+-]{0,15}$/.test(tag) ? tag : '';
  const svg = readFileSync(new URL(`../assets/${icon}.svg`, import.meta.url), 'utf8')
    .replace(/width="\d+"/, 'width="37" x="339"').replace(/height="\d+"/, 'height="37" y="26"');
  return `<g class="project" style="animation-delay:-${(projects.length - i) * 3}s">
    <rect x="${269 + i * 9}" y="27" width="6" height="2" fill="#76fff1"/>
    <g class="badge">${svg}</g>
    <text x="357.5" y="88" class="name">${name}</text>
    <text x="357.5" y="106" class="version">${version}</text>
  </g>`;
});

const template = readFileSync(new URL('garage.svg', import.meta.url), 'utf8');
process.stdout.write(template
  .replaceAll('TOTAL', total.toLocaleString('en-US'))
  .replaceAll('ACTIVE', active)
  .replace('PERIOD', `${days[0].date} 至 ${last}`)
  .replace('<!-- projects -->', `<g text-anchor="middle">${slides.join('\n')}</g>`));
