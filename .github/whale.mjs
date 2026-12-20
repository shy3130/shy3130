import { readFileSync } from 'node:fs';

// Group the GitHub calendar by Monday and stop at the latest reported date.
const { days: calendar } = JSON.parse(readFileSync(0, 'utf8'));
const last = calendar.at(-1).date;
const length = 23 * 7 + (new Date(last).getUTCDay() || 7);
const days = calendar.slice(-length);
const start = Date.parse(last) - (length - 1) * 86400000;
if (days.length !== length || days.some(({ date, contributionCount }, i) =>
  new Date(start + i * 86400000).toISOString().slice(0, 10) !== date ||
  !Number.isSafeInteger(contributionCount) || contributionCount < 0
)) throw new Error('Incomplete GitHub contribution calendar');

const sum = items => items.reduce((n, day) => n + day.contributionCount, 0);
const short = day => day.date.slice(5).replace('-', '.');
const active = days.filter(day => day.contributionCount > 0).length;
const stars = [];
const labels = [];
for (let i = 0; i < 24; i++) {
  const week = days.slice(i * 7, (i + 1) * 7);
  const period = week.length === 1 ? short(week[0]) : short(week[0]) + ' – ' + short(week.at(-1));
  // Each week's seven points follow the curvature of the whale's back.
  const u = i / 23;
  const x = 345 + 330 * u;
  const top = 70 + 79 * (1 - u) ** 1.85;
  const bottom = 211 + 4 * Math.sin(Math.PI * u) - 51 * u ** 2.8;
  const points = week.map(({ date, contributionCount: count }, d) => {
    const v = d / 6;
    const px = (x + 7 * (1 - 2 * v) - 4 * Math.sin(Math.PI * v)).toFixed(1);
    const py = (top + (bottom - top) * v).toFixed(1);
    const level = count >= 50 ? 4 : count >= 20 ? 3 : count >= 5 ? 2 : count > 0 ? 1 : 0;
    return `<use xlink:href="#day${level}" x="${px}" y="${py}"><title>${date} · ${count} 次</title></use>`;
  });
  // A single clock drives both the wave and the week shown over the water.
  const delay = `style="--delay:${i - 24}s"`;
  stars.push(`<g id="w${i}">${points.join('')}</g>
    <g class="flare" ${delay}>
      <ellipse cx="${x.toFixed(1)}" cy="${((top + bottom) / 2).toFixed(1)}" rx="22" ry="${Math.round((bottom - top) * .74)}" fill="url(#glow)" opacity=".44"/>
      <use xlink:href="#w${i}" class="lit"/>
    </g>`);
  labels.push(`<text x="59" y="${404 + i * 50}">${period}<tspan class="number" dx="24">${sum(week).toLocaleString('en-US')}</tspan> 次</text>`);
}

const template = readFileSync(new URL('whale.svg', import.meta.url), 'utf8');
process.stdout.write(template
  .replaceAll('TOTAL', sum(days).toLocaleString('en-US'))
  .replaceAll('ACTIVE', active)
  .replace('PERIOD', `${days[0].date} 至 ${last}`)
  .replace('<!-- calendar -->', stars.join('\n'))
  .replace('<!-- weeks -->', labels.join('\n')));
