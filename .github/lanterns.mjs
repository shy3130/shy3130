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

const total = days.reduce((n, day) => n + day.contributionCount, 0).toLocaleString('en-US');
const active = days.filter(day => day.contributionCount > 0)
  .sort((a, b) => b.contributionCount - a.contributionCount);

// Spread lights across the open sky and stagger their ascent. The busiest days
// are in the foreground. Draw those last, in front of the smaller lanterns.
const reflections = [];
const lights = active.map(({ date, contributionCount: count }, i) => {
  const depth = 1 / (1 + (i / 7) ** 2);
  const scale = (.1 + depth * 1.23).toFixed(3);
  const x = Math.round(64 + 640 * ((.585 + i * .618034) % 1));
  const y = Math.round(235 + 37 * depth + 24 * ((i * .371) % 1));
  const lift = Math.round(y - 42 + 110 * depth + 15 * ((i * .217) % 1));
  const wind = Math.round(18 + 43 * depth + 25 * ((i * .723) % 1));
  const phase = (16 * ((.47 + i * .414214 + .13 * Math.sin(i * i)) % 1)).toFixed(3);
  const glow = (.48 + .52 * count / (count + 9)).toFixed(2);
  const breeze = `--wind:-${wind}px;--phase:-${phase}s`;
  if (depth > .3) {
    reflections.push(`<g transform="translate(${x} 322)" style="${breeze}"><use xlink:href="#glitter" class="mirror"/></g>`);
  }
  return `<g transform="translate(${x} ${y})" style="--lift:-${lift}px;${breeze}">
    <title>${date} · ${count} 次</title>
    <g class="rise"><g transform="scale(${scale})" opacity="${glow}"><use xlink:href="#lantern" class="sway"/></g></g>
  </g>`;
});

// GitHub renders the SVG as an image, so the illustration must travel with it.
const art = readFileSync(new URL('../assets/jiangnan.jpg', import.meta.url), 'base64');
const template = readFileSync(new URL('lanterns.svg', import.meta.url), 'utf8');
process.stdout.write(template
  .replaceAll('TOTAL', total)
  .replaceAll('ACTIVE', active.length)
  .replace('PERIOD', `${days[0].date} 至 ${last}`)
  .replace('BACKGROUND', art)
  .replace('<!-- lights -->', lights.reverse().join('\n'))
  .replace('<!-- lantern light -->', reflections.join('\n')));
