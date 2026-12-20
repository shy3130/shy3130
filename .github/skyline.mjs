import { readFileSync } from 'node:fs';

// GitHub groups its calendar by Sunday. Use Monday through Sunday, including this week so far.
const calendar = JSON.parse(readFileSync(0, 'utf8'));
const last = calendar.at(-1).date;
const length = 23 * 7 + (new Date(last).getUTCDay() || 7);
const days = calendar.slice(-length);
const start = Date.parse(last) - (length - 1) * 86400000;
if (days.length !== length || days.some(({ date, contributionCount }, i) =>
  new Date(start + i * 86400000).toISOString().slice(0, 10) !== date ||
  !Number.isSafeInteger(contributionCount) || contributionCount < 0
)) throw new Error('Incomplete GitHub contribution calendar');

const weeks = Array(24).fill(0);
days.forEach(({ contributionCount }, i) => { weeks[Math.floor(i / 7)] += contributionCount; });
const peak = Math.max(1, ...weeks);
const total = weeks.reduce((a, b) => a + b).toLocaleString('en-US');
const active = days.filter(day => day.contributionCount > 0).length;
const totals = `${total} 次贡献 · ${active} 个活跃日`;
const dateLabel = date => `<tspan class="year">${date.slice(0, 4)}.</tspan>${date.slice(5).replace('-', '.')}`;

function building(count, index) {
  const height = 16 + Math.round(54 * Math.sqrt(count / peak));
  const wall = ['#36307d', '#282464', '#392a78', '#24225d'][index % 4];
  const light = ['#696ed3', '#9386ff', '#ff9a88', '#ffd48c', '#f379ad'][index % 5];
  const roof = [
    `<path fill="${wall}" d="M3 0v-3h10v3Z"/><path fill="#ee82b6" d="M3 -3h10v1H3Z"/>
     <path fill="#352165" d="M6 -9h1v7H6Z"/><path class="lights" fill="#ff9180" d="M6 -10h1v2H6Z"/>`,
    `<path fill="#48378c" d="M8 -2h7v2H8Z"/><path fill="#ffb689" d="M16 0h1v${height}h-1Z"/>`,
    '<path fill="#db79a0" d="M0 2h17v1H0Z"/><path fill="#7f62c9" d="M0 3h17v1H0Z"/>'
  ][index % 3];

  // Stable window patterns keep the rest of the skyline still when a single week changes.
  let seed = 3130 + index;
  const random = n => Math.floor((seed = seed * 16807 % 2147483647) / 2147483647 * n);
  const windows = ['', '', ''];
  for (let y = 5; y < height - 5; y += 4) {
    for (let x = 5; x <= 14; x += 3) {
      const color = random(10);
      if (color < 2) continue;
      windows[color < 5 ? 0 : color < 8 ? 1 : 2] += `M${x} ${y}h2v${1 + random(2)}h-2Z`;
    }
  }
  return `<g transform="translate(${2 + index * 20} ${92 - height})">
    <title>${days[index * 7].date} · ${count} 次贡献</title>
    <rect fill="${wall}" width="17" height="${height}"/>
    <rect fill="#1d1c50" width="4" height="${height}"/>
    <path fill="#9a6ad0" d="M0 0h17v1H0Z"/>${roof}
    <path fill="#554494" d="${windows[0]}"/>
    <path class="lights" style="animation-delay:-${(index * 0.57).toFixed(2)}s" fill="${light}" d="${windows[1]}"/>
    <path fill="#ffcb81" d="${windows[2]}"/>
  </g>`;
}

const template = readFileSync(new URL('river.svg', import.meta.url), 'utf8');
process.stdout.write(template
  .replace('<!-- skyline -->', weeks.map(building).join('\n'))
  .replace('<!-- period -->', `${dateLabel(days[0].date)} – ${dateLabel(last)}`)
  .replace('<!-- totals -->', totals)
  .replace('<!-- summary -->', `${days[0].date} 至 ${last}，${totals}。`));
