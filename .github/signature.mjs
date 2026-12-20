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

// Pixel mask of the lowercase wordmark in assets/nightfall.svg.
const letters = [
  '...........................###...................',
  '...........................###...................',
  '...........................###...................',
  '###.......###...########...###.#####...###....###',
  '###.......###..##########..##########..###....###',
  '###..###..###..###....###..##########..###....###',
  '###..###..###..###.........###....###..###....###',
  '###..###..###..#########...###....###..###....###',
  '###..###..###...#########..###....###..###....###',
  '###..###..###.........###..###....###..###....###',
  '.###########...###....###..###....###..##########',
  '.#####.#####...##########..###....###...#########',
  '..###...###.....########...###....###.........###',
  '..............................................###',
  '........................................#########',
  '........................................########.',
];
const pixels = [];
letters.forEach((row, y) => [...row].forEach((bit, x) => {
  if (bit === '#') pixels.push([103 + 14 * x, 47 + 14 * y]);
}));

// Each active day supplies at least one light. Distribute the rest by activity,
// using square roots so that a single busy day doesn't take over the signature.
const sources = days.flatMap(({ contributionCount: count }, i) =>
  count ? [{ i, weight: Math.sqrt(count) }] : []);
const active = sources.length;
const weight = sources.reduce((n, d) => n + d.weight, 0);
const quota = day => (pixels.length - active) * day.weight / weight;
const lights = Array(days.length).fill(0);
for (const day of sources) lights[day.i] = 1 + Math.floor(quota(day));
const spare = pixels.length - lights.reduce((n, count) => n + count, 0);
sources.sort((a, b) => quota(b) % 1 - quota(a) % 1);
for (const day of sources.slice(0, spare)) lights[day.i]++;

let index = 0;
const tiles = days.map(({ date, contributionCount: count }, i) => {
  const week = Math.floor(i / 7);
  const day = i % 7;
  const x = 112 + 32 * week;
  const y = 62 + 32 * day;
  const level = count >= 50 ? 4 : count >= 20 ? 3 : count >= 5 ? 2 : count > 0 ? 1 : 0;
  const bits = [];
  for (let n = 0; n < lights[i]; n++) {
    // 37 is coprime to 319, so the lights spread across all letters without overlaps.
    const [tx, ty] = pixels[index * 37 % pixels.length];
    index++;
    const bend = (index % 2 ? -1 : 1) * Math.min(20 + index * 17 % 74, Math.min(y + ty, 600 - y - ty) * .38);
    bits.push(`<use xlink:href="#bit" class="bit r${(ty - 47) / 14}" style="--x:${tx - x}px;--y:${ty - y}px;--arc:${Math.round(bend)}px"/>`);
  }
  // Start in the previous cycle so the very first frame already has the correct phase.
  const delay = week * 25 + day * 10 - 10000;
  return `<g class="l${level}" transform="translate(${x} ${y})" style="--lag:${delay}ms">
    <title>${date} · ${count} 次</title><use xlink:href="#tile" class="tile"/>${bits.join('')}
  </g>`;
});

const months = [];
for (let i = 0; i < days.length; i += 7) {
  const month = Number(days[i].date.slice(5, 7));
  if (i && month === Number(days[i - 7].date.slice(5, 7))) continue;
  if (!i && days[0].date.slice(0, 7) !== days[7].date.slice(0, 7)) continue;
  months.push(`<text x="${112 + 32 * i / 7}" y="31">${month}月</text>`);
}

const template = readFileSync(new URL('signature.svg', import.meta.url), 'utf8');
process.stdout.write(template
  .replaceAll('TOTAL', sum(days).toLocaleString('en-US'))
  .replaceAll('ACTIVE', active)
  .replace('PERIOD', `${days[0].date} 至 ${last}`)
  .replace('RANGE', `${short(days[0])} – ${short(days.at(-1))}`)
  .replace('<!-- months -->', months.join(''))
  .replace('<!-- calendar -->', tiles.join('\n'))
  .replace('MOTION', active ? 'animated' : ''));
