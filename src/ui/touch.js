// On-screen controls for phones: a floating joystick on the left half of the
// screen and action buttons on the right. Writes into a shared state object
// that Controls reads every frame.

export const touchState = {
  active: false, // becomes true on first touch; shows the controls
  x: 0,          // joystick axis, -1..1
  y: 0,
  jump: false,
  wrench: false,
  interact: false,
  tool: false,
  switchTool: false,
  latch: {}, // presses seen since the last frame, so very quick taps still count
};

let root;
let els = {};

export function initTouch() {
  root = document.getElementById('touch');
  root.innerHTML = `
    <div class="stick-zone" id="stick-zone">
      <div class="stick-base" id="stick-base"><div class="stick-knob" id="stick-knob"></div></div>
    </div>
    <div class="btn-cluster">
      <button class="tbtn tbtn-tool hidden" id="tb-tool" aria-label="Use tool"><span class="ico" id="tb-tool-ico">🌡</span></button>
      <button class="tbtn tbtn-hand hidden" id="tb-hand" aria-label="Inspect or interact"><span class="ico">✋</span></button>
      <button class="tbtn tbtn-wrench" id="tb-wrench" aria-label="Wrench: tap to smack, hold to tap gently"><span class="ico">🔧</span></button>
      <button class="tbtn tbtn-jump" id="tb-jump" aria-label="Jump"><span class="ico">⤒</span></button>
    </div>
  `;
  els = {
    zone: root.querySelector('#stick-zone'),
    base: root.querySelector('#stick-base'),
    knob: root.querySelector('#stick-knob'),
    tool: root.querySelector('#tb-tool'),
    toolIco: root.querySelector('#tb-tool-ico'),
    hand: root.querySelector('#tb-hand'),
    wrench: root.querySelector('#tb-wrench'),
    jump: root.querySelector('#tb-jump'),
  };

  const enable = () => {
    if (!touchState.active) {
      touchState.active = true;
      document.body.classList.add('touch-on');
    }
  };
  window.addEventListener('touchstart', enable, { passive: true });
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) enable();

  bindHold(els.jump, 'jump');
  bindHold(els.wrench, 'wrench');
  bindHold(els.hand, 'interact');
  bindHold(els.tool, 'tool');
  bindStick();
}

function bindHold(el, key) {
  const down = (e) => { e.preventDefault(); touchState[key] = true; touchState.latch[key] = true; el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (_) {} };
  const up = (e) => { e.preventDefault(); touchState[key] = false; el.classList.remove('down'); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

function bindStick() {
  let pid = null;
  let ox = 0, oy = 0;
  const RADIUS = 46;
  const zone = els.zone;

  zone.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    e.preventDefault();
    pid = e.pointerId;
    try { zone.setPointerCapture(pid); } catch (_) {}
    const r = zone.getBoundingClientRect();
    ox = e.clientX; oy = e.clientY;
    els.base.style.left = (ox - r.left) + 'px';
    els.base.style.top = (oy - r.top) + 'px';
    els.base.classList.add('live');
    move(e);
  });
  const move = (e) => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) { dx = dx / len * RADIUS; dy = dy / len * RADIUS; }
    els.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const dead = 0.18;
    const nx = dx / RADIUS, ny = dy / RADIUS;
    touchState.x = Math.abs(nx) < dead ? 0 : Math.max(-1, Math.min(1, (nx - Math.sign(nx) * dead) / (0.75 - dead)));
    touchState.y = Math.abs(ny) < dead ? 0 : Math.max(-1, Math.min(1, (ny - Math.sign(ny) * dead) / (0.75 - dead)));
  };
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    touchState.x = 0; touchState.y = 0;
    els.knob.style.transform = '';
    els.base.classList.remove('live');
  };
  zone.addEventListener('pointermove', move);
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
}

// The hand button only shows when something is in reach.
export function setHandVisible(on) {
  if (els.hand) els.hand.classList.toggle('hidden', !on);
}

export function setToolButton(tool) {
  if (!els.tool) return;
  els.tool.classList.toggle('hidden', !tool);
  if (tool) els.toolIco.textContent = tool.icon;
}

export function resetTouch() {
  for (const k of ['jump', 'wrench', 'interact', 'tool', 'switchTool']) touchState[k] = false;
  touchState.x = 0; touchState.y = 0;
}
