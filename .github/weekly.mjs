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

const sum = values => values.reduce((a, b) => a + b, 0);
const stamp = day => day.date.slice(5).replace('-', '.');
const counts = days.map(day => day.contributionCount);
const weeks = Array.from({ length: 24 }, (_, i) => counts.slice(i * 7, i * 7 + 7));
const maxDay = Math.max(1, ...counts);
const maxWeek = Math.max(1, ...weeks.map(sum));
const y = n => Math.round((124 - 103 * n / maxDay) * 10) / 10;
const candles = [], averages = [], highlights = [];

for (const [i, week] of weeks.entries()) {
  const open = y(week[0]), close = y(week.at(-1));
  const top = y(Math.max(...week)), bottom = y(Math.min(...week));
  const total = sum(week);
  const x = 187 + i * 17;
  const color = open === close ? '#b6a1ff' : close < open ? '#ff6985' : '#4ce5c6';
  const date = stamp(days[i * 7]) + ' – ' + stamp(days[Math.min(i * 7 + 6, days.length - 1)]);
  const bar = total ? Math.max(1, Math.round(34 * total / maxWeek)) : 0;
  const body = Math.max(1.6, Math.abs(open - close)).toFixed(1);
  candles.push(`<g fill="${color}">
    <title>${date} · ${total} 次贡献</title>
    <path d="M${x} ${top}V${bottom}" stroke="${color}" stroke-width="1.5"/>
    <rect x="${x - 5}" y="${Math.min(open, close)}" width="10" height="${body}"/>
    <rect x="${x - 5}" y="${172 - bar}" width="10" height="${bar}" opacity=".72"/>
  </g>`);
  averages.push(`${x},${y(total / week.length)}`);
  // Each group switches the date, total and chart highlight together.
  const offset = (8 - i + weeks.length) % weeks.length;
  highlights.push(`<g class="week" style="animation-delay:-${(offset * 1.2).toFixed(1)}s">
    <text x="84" y="65" class="date">${date}</text>
    <text x="84" y="112" class="count">${total}<tspan class="unit"> 次</tspan></text>
    <rect x="${x - 8}" y="12" width="16" height="160" fill="url(#beam)"/>
    <path d="M${x} 12V172" stroke="#ffe9ae" stroke-dasharray="3 3"/>
    <path d="M${x - 5} 8h10l-5 6Z" fill="#ffe4a7"/>
    <circle cx="${x}" cy="${top}" r="7" fill="#ffcb54" opacity=".26"/>
    <circle cx="${x}" cy="${top}" r="3" fill="#ffebac"/>
    <rect x="${x - 5}" y="${172 - bar}" width="10" height="${bar}" fill="#ffdc84"/>
  </g>`);
}

const projects = [
  ['sessora', 'sessora'],
  ['tick-stock-panel', 'tsp-logo'],
  ['codex-token-monitor', 'tokens'],
  ['zcode-tps-monitor', 'speed'],
  ['dsh-quota', 'battery'],
];
let width = 0;
const ticker = [];
for (const [repo, icon] of projects) {
  const tag = releases[repo];
  if (!/^v?\d[\w.+-]{0,15}$/.test(tag)) continue;
  const name = repo === 'sessora' ? 'Sessora' : repo;
  const svg = readFileSync(new URL(`../assets/${icon}.svg`, import.meta.url), 'utf8')
    .replace(/width="\d+"/, 'width="22"').replace(/height="\d+"/, 'height="22" y="-11"');
  ticker.push(`<g transform="translate(${width} 0)">${svg}
    <text x="28" y="5">${name}<tspan dx="9" fill="#70ecd8">${tag}</tspan></text>
  </g>`);
  width += 70 + (name.length + tag.length) * 8.5;
}

const template = readFileSync(new URL('weekly.svg', import.meta.url), 'utf8');
process.stdout.write(template
  .replaceAll('TOTAL', sum(counts).toLocaleString('en-US'))
  .replaceAll('ACTIVE', counts.filter(Boolean).length)
  .replace('PERIOD', `${days[0].date} 至 ${last}`)
  .replace('<!-- candles -->', candles.join('\n'))
  .replace('AVERAGES', averages.join(' '))
  .replace('<!-- highlights -->', highlights.join('\n'))
  .replace('<!-- releases -->', ticker.join('\n'))
  .replaceAll('TAPE_WIDTH', width));
