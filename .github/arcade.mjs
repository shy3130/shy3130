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

const active = days.filter(day => day.contributionCount > 0).length;
const pct = t => (100 * t / 24).toFixed(5) + '%';
const clock = t => `-${((24 + .65 - t) % 24).toFixed(3)}s`;

// The nose gun is 134 units ahead of the pivot. Use the same flight path for
// the animation and each projectile, including shots launched in the previous lap.
function pose(t) {
  const a = Math.PI * t;
  return {
    x: 226 + 34 * Math.sin(2*a/3) + 15 * Math.sin(a/4),
    y: 251 - 76 * Math.cos(a) + 14 * Math.sin(2*a/3),
    angle: 8 * Math.sin(a) + 1.6 * Math.cos(2*a/3)
  };
}
const flight = Array.from({ length: 193 }, (_, i) => {
  const { x, y, angle } = pose(i / 8);
  return `${pct(i/8)} { transform:translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${angle.toFixed(2)}deg) }`;
});

function digits(n, row, width = 6, size = 4) {
  const str = String(n).padStart(width, '0');
  const glyphs = Array.from(str, (v,i) => `<use xlink:href="#n${v}" x="${8*i}"/>`);
  const scale = size * Math.min(1, width / str.length);
  return `<g transform="translate(0 ${48*row}) scale(${scale})">${glyphs.join('')}</g>`;
}

const fleet = [], impacts = [], points = [], charging = [], rounds = [], ticks = [];
const scores = [digits(0, 0)], count = ['0% { transform:translateY(0) }'];
let score = 0;
for (let w = 0; w < 24; w++) {
  rounds.push(digits(w+1, w, 2, 3.2));
  ticks.push(`M${w*26} 0h21v11h-21Z`);
  // The pilot sweeps down one column, then up the next. Rows always run Mon–Sun.
  for (let lane = 0; lane < 7; lane++) {
    const row = w % 2 ? 6 - lane : lane;
    const day = days[w * 7 + row];
    if (!day) continue;
    const { date, contributionCount: n } = day;
    const at = w + .08 + .13 * lane;
    const x = Math.round(610 + 106 * (w + .5 - at)), y = 99 + 47 * row;
    const place = `transform="translate(${x} ${y})" style="--clock:${clock(at)}"`;
    const unit = n >= 50 ? 'ace' : n >= 25 ? 'hornet' : n >= 10 ? 'wasp' : 'scout';
    const sprite = n ? `<g class="bob"><use xlink:href="#${unit}"/></g>`
      : '<path d="M0-5L5 0 0 5-5 0Z" fill="#99bfff" opacity=".34"/>';
    fleet.push(`<g ${place}><title>${date} · ${n} 次</title><g class="enemy">${sprite}</g></g>`);
    if (!n) continue;

    const heavy = unit === 'ace';
    if (heavy) charging.push(`<g class="charge" style="--clock:${clock(at)}"><use xlink:href="#plasma"/></g>`);
    const gun = pose(at - .24);
    const theta = gun.angle * Math.PI / 180;
    const dx = x - gun.x - 134 * Math.cos(theta), dy = y - gun.y - 134 * Math.sin(theta);
    const aim = (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(2);
    const distance = Math.hypot(dx, dy).toFixed(1);
    impacts.push(`<g ${place}>
      <g transform="rotate(${aim})">
        <g class="shot" style="--from:-${distance}px"><use xlink:href="#${heavy ? 'nova' : 'bolt'}"/></g>
      </g>
      <g transform="scale(${heavy ? 1.52 : .9})">
        <g class="flash"><use xlink:href="#spark"/></g>
        <g class="burst"><use xlink:href="#fragments"/></g>
      </g>
    </g>`);
    points.push(`<g ${place}><g class="points"><text class="${heavy ? 'bonus' : 'normal'}" text-anchor="middle">+${n}</text></g></g>`);
    score += n;
    count.push(`${pct(at)} { transform:translateY(-${48*scores.length}px) }`);
    scores.push(digits(score, scores.length));
  }
}

// Repeated 1080-unit strips give the foreground and distant stars different speeds.
function stars(id, size, length) {
  const paths = Array.from({ length:size }, (_, i) => {
    const x = Math.round((.618034 * i % 1) * (1080-length));
    const y = Math.round(25 + 430 * ((.2929*i + .09*Math.sin(i) + 1) % 1));
    return `M${x} ${y}h${Math.round(length*(.1+.19*(i%5)))}`;
  });
  return `<path id="${id}" d="${paths.join('')}" fill="none" stroke="#9aeaff" stroke-width="1.65" opacity="${length > 10 ? .36 : .72}"/>`;
}
const art = readFileSync(new URL('../assets/orbit.jpg', import.meta.url), 'base64');
const template = readFileSync(new URL('arcade.svg', import.meta.url), 'utf8');
process.stdout.write(template
  .replace('PERIOD', `${days[0].date} 至 ${last}`)
  .replace('TOTAL', score.toLocaleString('en-US'))
  .replace('ACTIVE', active)
  .replace('OFFSET', clock(0))
  .replace('BACKGROUND', art)
  .replace('/* timeline */', `@keyframes flight {\n${flight.join('\n')}\n}\n@keyframes count {\n${count.join('\n')}\n}`)
  .replace('<!-- streaks -->', stars('far', 123, 5) + stars('near', 36, 63))
  .replace('<!-- targets -->', fleet.join('\n'))
  .replace('<!-- charging -->', charging.join('\n'))
  .replace('<!-- impacts -->', impacts.join('\n'))
  .replace('<!-- points -->', points.join('\n'))
  .replace('<!-- scores -->', scores.join('\n'))
  .replace('<!-- high score -->', digits(score, 0))
  .replace('<!-- rounds -->', rounds.join('\n'))
  .replace('<!-- progress -->', `<path fill="#60568d" d="${ticks.join('')}"/><path class="meter" fill="#52ffff" d="M0 0h21v11H0Z"/>`));
