// Boot + fixed-timestep loop (120 Hz simulation, interpolated by accumulator clamp).
import { createState, update, VIEW } from './state.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { updateAutopilot } from './autopilot.js';
import { applyShot } from './shots.js';
import { hashStr } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? hashStr(params.get('seed')) : (Math.random() * 1e9) >>> 0;
const S = createState(seed);
S.announce = (msg) => { if (status) status.textContent = msg; };
S.mouse = { x: -99, y: -99 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  VIEW.w = window.innerWidth; VIEW.h = window.innerHeight;
  canvas.width = Math.round(VIEW.w * dpr);
  canvas.height = Math.round(VIEW.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();
attachInput(canvas, S);

if (params.has('shot')) applyShot(S, params.get('shot'));
if (params.has('demo')) { S.demo = true; S.demoTimer = 0.4; }

const STEP = 1 / 120;
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (S.hitstop > 0) { S.hitstop -= dt; dt *= 0.18; }
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard++ < 14) {
    updateAutopilot(S, STEP);
    update(S, STEP);
    acc -= STEP;
  }
  if (guard >= 14) acc = 0;
  drawScene(ctx, S);
  drawHud(ctx, S);
}
requestAnimationFrame(frame);
