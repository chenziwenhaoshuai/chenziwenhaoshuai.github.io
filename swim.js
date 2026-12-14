const scene = document.querySelector('.swim');
const canvas = scene.querySelector('canvas');
const ctx = canvas.getContext('2d');
const motion = scene.querySelector('.motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const mint = '#68f6cb';
const blue = '#81caff';
const nowX = 348;
const baseline = 348;
const palette = ctx.createLinearGradient(36, 0, 535, 0);
palette.addColorStop(0, '#4d79ef');
palette.addColorStop(0.35, '#31aaff');
palette.addColorStop(0.7, '#51f0f3');
palette.addColorStop(1, mint);

let phase = 0;
let elapsed = 1.25;
let visible = false;
let paused = reducedMotion.matches;
let frame;
let lastTime;

const gold = '#ffcb65';
const goal = 5;
const trail = [];
const bursts = [];
const stars = [];
let lastInput = -Infinity;
let lastDash = -Infinity;
let victory = -Infinity;
let score = 0;
let dive = 0;
let fishY = 150;
let aim = fishY;
let mouthX = nowX;
let tilt = 0;

function guide(y, dash) {
  if (paused) return;
  aim = Math.min(237, Math.max(70, y));
  lastInput = elapsed;
  if (dash && elapsed - lastDash > 0.6) lastDash = elapsed;
}

function steer(event) {
  if (event.pointerType === 'touch' && event.type === 'pointermove') return;
  const bounds = canvas.getBoundingClientRect();
  guide((event.clientY - bounds.top) * 400 / bounds.height, event.type === 'pointerdown');
}
canvas.onpointermove = steer;
canvas.onpointerdown = steer;
canvas.onkeydown = event => {
  if (event.key === 'Escape') {
    lastInput = -Infinity;
    canvas.blur();
    return;
  }
  if (!['ArrowUp', 'ArrowDown', ' '].includes(event.key)) return;
  event.preventDefault();
  const step = event.key === 'ArrowUp' ? -32 : event.key === 'ArrowDown' ? 32 : 0;
  guide(aim + step, event.key === ' ');
};

function catchStar(star) {
  bursts.push({ x: star.x, y: star.y, time: elapsed });
  score++;
  scene.querySelector('output').textContent = `${score} / ${goal}`;
  if (score === goal) victory = elapsed;
}

function swim(dt) {
  const active = elapsed - lastInput < 8 || elapsed - victory < 3;
  dive = Math.min(1, Math.max(0, dive + dt * (active ? 1.8 : -1.2)));
  if (!dive) {
    stars.length = trail.length = bursts.length = score = 0;
    fishY = 150;
    return;
  }
  const dash = Math.min(1, (elapsed - lastDash) / 0.6);
  mouthX = nowX + 104 * Math.sin(Math.PI * dash) ** 2;
  tilt = (aim - fishY) * 0.002;
  fishY += (aim - fishY) * (1 - Math.exp(-dt * (dash < 1 ? 17 : 10)));
  if (!active) return;

  const won = elapsed - victory;
  if (score === goal && won >= 3) score = 0;
  if (score < goal) {
    const previous = stars.at(-1);
    if (!previous || previous.x < 418) {
      const y = previous ? (previous.y < 150 ? 175 : 71) + Math.random() * 60 : aim;
      stars.push({x: previous ? 600 : 555, y});
    }
    for (const star of stars) star.x -= dt * (120 + score * 9);
    for (let i = stars.length - 1; i >= 0; i--) {
      const star = stars[i];
      const caught = Math.hypot(star.x - mouthX, star.y - fishY) < 33;
      if (caught) catchStar(star);
      if (caught || star.x < 0) stars.splice(i, 1);
    }
    if (score === goal) stars.length = 0;
  }
  // Keep the path in simulation time so the plot scrolls equally fast on every device.
  if (!trail.length || elapsed - trail.at(-1).time >= 0.025) {
    const pulse = Math.max(0, 1 - (elapsed - (bursts.at(-1)?.time ?? -1)) * 4);
    trail.push({time: elapsed, y: fishY, value: baseline + (fishY - 150) * 0.28 - pulse * 17});
  }
  while (trail.length && elapsed - trail[0].time > 4) trail.shift();
  while (bursts.length && elapsed - bursts[0].time > 1) bursts.shift();
}

function stroke(color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function dot(x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

function beacon(x, y, color, radius) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color + '99');
  glow.addColorStop(1, color + '00');
  dot(x, y, radius, glow);
  dot(x, y, 2.4, '#eaffff');
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  stroke(color);
}

// Every fin, surface sample and tracking point follows the same travelling bend.
function spine(x) {
  const distance = (530 - x) / 472;
  return 126 + distance * 36 + 5 * Math.sin(elapsed * 1.4)
    + 22 * distance ** 2 * Math.sin(phase - 8 * distance);
}

const particles = Array.from({ length: 330 }, () => ({
  x: Math.random() * 600, y: Math.random() * 270, size: 0.3 + Math.random() ** 3 * 1.5
}));

function drawWater() {
  ctx.fillStyle = palette;
  for (const point of particles) {
    const x = 600 - (point.x + phase * point.size * 5) % 600;
    ctx.globalAlpha = 0.65 * Math.sin(Math.PI * x / 600) * Math.sin(Math.PI * point.y / 270);
    ctx.fillRect(x, point.y + 3 * Math.sin(phase / 3 + point.x), point.size, point.size);
  }
  ctx.globalAlpha = 1;
}

// Rays interpolate between the two curved edges of each fin.
function fin(outer, inner, count) {
  const ray = new Array(8);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    for (let j = 0; j < 8; j += 2) {
      const x = outer[j] + (inner[j] - outer[j]) * t;
      ray[j] = x;
      ray[j + 1] = spine(x) + outer[j + 1] + (inner[j + 1] - outer[j + 1]) * t;
    }
    ctx.beginPath();
    ctx.moveTo(ray[0], ray[1]);
    ctx.bezierCurveTo(ray[2], ray[3], ray[4], ray[5], ray[6], ray[7]);
    ctx.globalAlpha = i === 0 ? 0.95 : 0.28 + 0.18 * Math.sin(i * 2 + phase / 2);
    stroke(palette, i % 4 === 0 ? 1.45 : 0.8);
  }
  ctx.globalAlpha = 1;
}

// Render the point cloud once. The spine later displaces strips of this texture.
function createSkin() {
  const texture = document.createElement('canvas');
  texture.width = 750;
  texture.height = 320;
  const skin = texture.getContext('2d');
  skin.scale(2, 2);
  skin.translate(-160, 80);
  skin.fillStyle = palette;
  skin.strokeStyle = palette;
  for (let row = 0; row <= 48; row++) {
    const angle = row * Math.PI / 48;
    const depth = Math.sin(angle);
    const height = -Math.cos(angle);
    skin.beginPath();
    for (let i = 0; i <= 108; i++) {
      const t = i / 108;
      const radius = 65 * Math.sin(Math.PI * t) ** 0.72 * (1.42 - 1.27 * t) + 10 * t;
      const x = 530 - 365 * t - radius * depth * 0.26;
      const y = height * radius + depth * 4 * Math.sin(5 * t);
      skin.lineTo(x, y);
      const shimmer = Math.cos(0.24 * i + angle * 3);
      const size = (i % 3 === row % 3 ? 2 : 1.25) + shimmer * 0.4;
      skin.globalAlpha = Math.min(1, 0.67 + 0.22 * shimmer - 0.22 * height);
      skin.fillRect(x - size / 2, y - size / 2, size, size);
    }
    skin.globalAlpha = 0.1 + 0.4 * (1 - depth);
    skin.lineWidth = row % 6 === 0 ? 1.2 : 0.5;
    skin.stroke();
  }
  return texture;
}
const skin = createSkin();

function drawBody() {
  // Align slice boundaries with physical pixels to avoid seams at fractional zoom.
  const transform = ctx.getTransform();
  const scale = transform.a;
  ctx.save();
  ctx.setTransform(1, transform.b / scale, 0, scale, 0, transform.f - transform.e * transform.b / scale);
  for (let column = 0; column < skin.width; column += 6) {
    const x = 160 + column / 2;
    const left = Math.round(x * scale + transform.e);
    const width = Math.round((x + 3) * scale + transform.e) - left;
    if (width) ctx.drawImage(skin, column, 0, 6, skin.height, left, spine(x) - 80, width, 160);
  }
  ctx.restore();
}

function drawFish(scanX) {
  const sweep = 17 * Math.cos(phase - 8);
  for (const side of [-1, 1]) {
    const tip = 52 + side * sweep;
    fin([183, side * 11, 126, side * 12, 88, side * 79, tip, side * 80],
        [165, 0, 130, 0, 118, 0, 100, 0], 38);
  }
  fin([364, -47, 327, -76, 305, -108, 254, -108], [274, -24, 247, -36, 241, -41, 231, -46], 34);
  fin([284, 28, 265, 55, 221, 80, 207, 72], [234, 17, 222, 21, 213, 23, 207, 24], 19);

  drawBody();
  fin([420, 10, 391, 24, 344, 55, 314, 88], [411, 17, 390, 52, 371, 76, 332, 89], 18);

  const scan = ctx.createLinearGradient(scanX - 100, 0, scanX + 25, 0);
  scan.addColorStop(0, '#58edff00');
  scan.addColorStop(0.75, '#80fffda1');
  scan.addColorStop(0.8, '#ffffff');
  scan.addColorStop(0.82, '#aaffff66');
  scan.addColorStop(1, '#aaffff00');
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = scan;
  ctx.fillRect(scanX - 100, 0, 125, 275);
  ctx.globalCompositeOperation = 'source-over';

  const eye = spine(485) - 13;
  dot(485, eye, 9, '#072531');
  beacon(485, eye, mint, 16);
  ctx.beginPath();
  for (const x of [165, 250, nowX, 435, 485]) ctx.lineTo(x, x === 485 ? eye : spine(x));
  stroke('#ddffffa1', 1.3);
  for (const x of [165, 250, nowX, 435]) {
    const pulse = Math.max(0, 1 - Math.abs(scanX - x) / 55);
    beacon(x, spine(x), x < 300 ? blue : mint, 19 + 21 * pulse);
  }
}

function sparkle(x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(size * 0.1, -size * 0.1, size, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawWake() {
  const boost = Math.max(0, 1 - (elapsed - lastDash) / 0.65);
  const gradient = ctx.createLinearGradient(0, 0, mouthX, 0);
  gradient.addColorStop(0, '#218bff00');
  gradient.addColorStop(0.45, '#238aff');
  gradient.addColorStop(1, mint);
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    for (const point of trail) {
      const age = elapsed - point.time;
      if (age > 1.5) continue;
      const x = mouthX - 70 - age * 330;
      const wave = Math.sin(i * 0.3 + age * 9 - phase * 0.6);
      ctx.lineTo(x, point.y + (i - 9) * 1.9 + wave * (8 + 22 * age));
    }
    ctx.globalAlpha = 0.23 + boost * 0.55;
    stroke(gradient, i % 4 === 0 ? 1.7 : 0.7);
  }
  ctx.globalAlpha = 1;
  if (boost) {
    ctx.globalAlpha = boost;
    for (let i = 0; i < 32; i++) {
      const x = (i * 197 + boost * 450) % 600;
      const y = 44 + (i * 83) % 229;
      ctx.fillStyle = i % 2 ? '#50c7ff88' : '#9dfff966';
      ctx.fillRect(x, y, Math.min(600 - x, 12 + i * 1.5), 1);
    }
    ctx.globalAlpha = 1;
  }
}

function drawSchool() {
  const progress = (elapsed - victory) / 3;
  if (progress >= 1) return;
  ctx.save();
  ctx.globalAlpha = Math.sin(progress * Math.PI) ** 0.5;
  for (let i = 0; i < 44; i++) {
    const x = progress * 1150 - i * 11 - 64;
    if (x < -40 || x > 640) continue;
    const angle = x / 73 + i * 2.4 + elapsed * 1.8;
    const y = 156 + (52 + i % 5 * 13) * Math.sin(angle);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.64 * Math.cos(angle));
    const size = 0.45 + i % 6 * 0.15;
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.quadraticCurveTo(3, -9, -17, 5);
    ctx.lineTo(-17, -5);
    ctx.quadraticCurveTo(3, 9, 13, 0);
    ctx.shadowColor = ctx.fillStyle = [mint, gold, blue][i % 3];
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawLights() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < goal; i++) {
    const x = 246 + 27 * i;
    if (i < score) beacon(x, 20, gold, 18);
    sparkle(x, 20, 10, i < score ? gold : '#37647c');
  }
  for (const star of stars) {
    const angle = elapsed * 3;
    const radius = 17 + Math.cos(angle) * 3;
    beacon(star.x, star.y, gold, 38);
    sparkle(star.x, star.y, radius, gold);
    for (let i = 0; i < 3; i++) {
      const a = angle + i * 2 * Math.PI / 3;
      ctx.beginPath();
      ctx.arc(star.x, star.y, radius + 5, a, a + 1.1);
      stroke('#ffc962aa', 1.25);
      dot(star.x + (radius + 5) * Math.cos(a), star.y + (radius + 5) * Math.sin(a), 1.8, gold);
    }
  }
  for (const burst of bursts) {
    const age = elapsed - burst.time;
    ctx.globalAlpha = Math.max(0, 1 - age) ** 2;
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, 100 * Math.sqrt(age), 0, Math.PI * 2);
    stroke(gold, 1.8);
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4;
      const distance = (45 + i * 3) * Math.sqrt(age);
      sparkle(burst.x + distance * Math.cos(a), burst.y + distance * Math.sin(a), 3 + i % 5, i % 3 ? gold : mint);
    }
  }
  ctx.restore();
}

function historyY(x) {
  const t = x - nowX;
  return baseline - 14 * Math.sin(t / 22) - 9 * Math.sin(t / 8) - 3 * Math.sin(t / 3.5);
}

function forecastY(t) {
  const idle = baseline - 29 * (1 - Math.cos(t * Math.PI)) / 2 - 5 * Math.sin(t * 15) * (1 - t);
  const start = trail.at(-1)?.value ?? baseline;
  const predicted = start + (baseline + (aim - 150) * 0.28 - start) * (1 - Math.exp(-7 * t));
  return idle + (predicted - idle) * dive;
}

function drawChart() {
  ctx.beginPath();
  for (let y = 309; y <= 388; y += 19.5) {
    ctx.moveTo(30, y);
    ctx.lineTo(570, y);
  }
  stroke('#81caff21');
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(nowX, spine(nowX) + 9 + dive * (fishY - spine(nowX)));
  ctx.lineTo(nowX, 387);
  stroke('#abfefaaa');
  ctx.setLineDash([]);

  ctx.beginPath();
  const firstX = trail.length ? nowX - (elapsed - trail[0].time) * 90 : nowX;
  for (let x = 30; x < firstX; x++) ctx.lineTo(x, historyY(x));
  for (const point of trail) {
    const x = nowX - (elapsed - point.time) * 90;
    const mix = dive * Math.min(1, (x - firstX) / 20);
    if (x >= 30) ctx.lineTo(x, historyY(x) * (1 - mix) + point.value * mix);
  }
  ctx.lineTo(nowX, forecastY(0));
  stroke(blue, 2);
  ctx.lineTo(nowX, 387);
  ctx.lineTo(30, 387);
  const fill = ctx.createLinearGradient(0, 318, 0, 387);
  fill.addColorStop(0, '#39aaff4d');
  fill.addColorStop(1, '#39aaff00');
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    ctx.lineTo(nowX + 222 * t, forecastY(t) - 11 * t);
  }
  for (let i = 100; i >= 0; i--) {
    const t = i / 100;
    ctx.lineTo(nowX + 222 * t, forecastY(t) + 11 * t);
  }
  ctx.fillStyle = '#68f6cb25';
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) ctx.lineTo(nowX + 222 * i / 100, forecastY(i / 100));
  ctx.setLineDash([6, 4]);
  ctx.lineDashOffset = -elapsed * 10;
  stroke(mint, 2);
  ctx.setLineDash([]);
  beacon(nowX, forecastY(0), mint, 20);
  beacon(570, forecastY(1), mint, 13);
}

function paint() {
  ctx.clearRect(0, 0, 600, 400);
  // The scan reaches the centre landmark at zero, then travels down to the forecast.
  const signalTime = elapsed % 4.6 - 1.7;
  drawWater();
  const zoom = 1 - dive * 0.54;
  if (dive) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 600, 300);
    ctx.clip();
    drawWake();
    drawSchool();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(530 + (mouthX - 530) * dive, spine(530) * (1 - dive) + fishY * dive);
  ctx.transform(zoom, tilt * dive * zoom, 0, zoom, 0, 0);
  ctx.translate(-530, -spine(530));
  drawFish(nowX + signalTime * 200);
  ctx.restore();
  drawChart();
  if (dive) {
    ctx.save();
    ctx.globalAlpha = dive;
    drawLights();
    ctx.restore();
    return;
  }
  const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3);
  beacon(558, spine(530) - 5, gold, 19 + 10 * pulse);
  sparkle(558, spine(530) - 5, 9 + 5 * pulse, gold);
  if (signalTime >= 0 && signalTime < 1) {
    const y = spine(nowX) * (1 - signalTime) + baseline * signalTime;
    beacon(nowX, y, mint, 13);
  } else if (signalTime >= 1) {
    const t = (signalTime - 1) / 1.9;
    beacon(nowX + 222 * t, forecastY(t), mint, 17);
  }
}

function animate(time) {
  const dt = Math.min(0.06, Math.max(0, time - lastTime) / 1000);
  lastTime = time;
  elapsed += dt;
  swim(dt);
  phase += dt * (5.35 + dive * 2 + 8 * Math.max(0, 1 - (elapsed - lastDash) * 2));
  paint();
  frame = requestAnimationFrame(animate);
}

function updateMotion() {
  cancelAnimationFrame(frame);
  motion.classList.toggle('paused', paused);
  motion.firstElementChild.hidden = paused;
  motion.lastElementChild.hidden = !paused;
  if (paused || !visible) {
    paint();
    return;
  }
  lastTime = performance.now();
  frame = requestAnimationFrame(animate);
}

motion.onclick = () => {
  paused = !paused;
  updateMotion();
};
reducedMotion.onchange = () => {
  paused = reducedMotion.matches;
  updateMotion();
};
new ResizeObserver(() => {
  canvas.width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
  const scale = canvas.width / 600;
  canvas.height = Math.round(400 * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  paint();
}).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updateMotion();
}).observe(canvas);
