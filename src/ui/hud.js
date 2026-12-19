// DOM-based HUD: work order cards, operator radio bubbles, the tech's thought
// bubbles, toasts, stamps, pause and title menus. HTML keeps text crisp at any
// phone size while the game itself renders as chunky pixels.

import { OPERATOR } from '../config.js';
import { sfx, toggleMute, isMuted, initAudio } from '../systems/audio.js';
import { touchState } from './touch.js';

const $ = (sel) => document.querySelector(sel);

let handlers = {};
let bubbleEl, bubbleTimer = null;
let radioEl, radioTimer = null, radioTyping = null;
let modalEl;
let toastLayer;

export function initHud() {
  const hud = $('#hud');
  hud.innerHTML = `
    <div class="hud-left">
      <button class="hud-btn" id="hud-wo" title="Work order (Tab)" aria-label="Work order">📋</button>
      <button class="hud-btn hud-tool hidden" id="hud-tool" title="Switch tool (Q)" aria-label="Switch tool"><span id="hud-tool-ico"></span><span class="hud-tool-name" id="hud-tool-name"></span></button>
    </div>
    <div class="hud-right">
      <div class="hud-timer" id="hud-timer">0:00</div>
      <button class="hud-btn hud-radio" id="hud-radio" title="Call it in (R)" aria-label="Call it in">📻 <span>Call it in</span></button>
      <button class="hud-btn" id="hud-pause" title="Pause (Esc)" aria-label="Pause">❚❚</button>
    </div>
  `;
  bubbleEl = $('#bubble');
  radioEl = $('#radio');
  modalEl = $('#modal-root');
  toastLayer = $('#toasts');

  $('#hud-wo').addEventListener('click', () => handlers.onWorkOrder && handlers.onWorkOrder());
  $('#hud-radio').addEventListener('click', () => handlers.onRadio && handlers.onRadio());
  $('#hud-pause').addEventListener('click', () => handlers.onPause && handlers.onPause());
  $('#hud-tool').addEventListener('click', () => { touchState.switchTool = true; });
  radioEl.addEventListener('click', () => skipRadio());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); handlers.onWorkOrder && handlers.onWorkOrder(); }
  });
}

export function setHandlers(h) { handlers = h || {}; }

export function showHud(on, opts = {}) {
  $('#hud').classList.toggle('hidden', !on);
  $('#hud-radio').classList.toggle('hidden', !!opts.noRadio);
  $('#hud-wo').classList.toggle('hidden', !!opts.noWorkOrder);
  $('#hud-timer').classList.toggle('hidden', !!opts.noTimer);
}

export function setTimer(seconds, par) {
  const el = $('#hud-timer');
  el.textContent = fmtTime(seconds);
  el.classList.toggle('over', par && seconds > par);
}

export function fmtTime(s) {
  s = Math.max(0, Math.floor(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function setTool(tool) {
  const btn = $('#hud-tool');
  btn.classList.toggle('hidden', !tool);
  if (tool) {
    $('#hud-tool-ico').textContent = tool.icon;
    $('#hud-tool-name').textContent = tool.name;
  }
}

// ---------------------------------------------------------------------------
// Thought bubble over the tech's head
// ---------------------------------------------------------------------------
export function think(text, ms) {
  sfx('think');
  bubbleEl.textContent = text;
  bubbleEl.classList.add('show');
  clearTimeout(bubbleTimer);
  const dur = ms || Math.min(5200, 1600 + text.length * 45);
  bubbleTimer = setTimeout(() => bubbleEl.classList.remove('show'), dur);
}

export function hideThought() {
  clearTimeout(bubbleTimer);
  bubbleEl.classList.remove('show');
}

// Screen position in CSS pixels of the point above the tech's head.
export function positionThought(x, y) {
  bubbleEl.style.left = x + 'px';
  bubbleEl.style.top = y + 'px';
}

// ---------------------------------------------------------------------------
// Operator radio (typewriter speech bubble at the top of the screen)
// ---------------------------------------------------------------------------
let radioResolve = null;

export function radio(text, opts = {}) {
  sfx('radio');
  clearTimeout(radioTimer);
  clearInterval(radioTyping);
  if (radioResolve) { radioResolve(); radioResolve = null; }
  const who = opts.who || OPERATOR.name;
  radioEl.innerHTML = `<div class="radio-ico">📻</div><div class="radio-body"><div class="radio-who">${who} · ${opts.role || OPERATOR.role}</div><div class="radio-text"></div></div>`;
  radioEl.classList.add('show');
  const textEl = radioEl.querySelector('.radio-text');
  let i = 0;
  return new Promise((resolve) => {
    radioResolve = resolve;
    const finish = () => {
      clearInterval(radioTyping);
      radioTyping = null;
      textEl.textContent = text;
      const hold = opts.hold || Math.min(6500, 2200 + text.length * 40);
      radioTimer = setTimeout(() => {
        radioEl.classList.remove('show');
        if (radioResolve) { radioResolve(); radioResolve = null; }
      }, hold);
    };
    radioEl._finish = finish;
    radioTyping = setInterval(() => {
      i += 2;
      textEl.textContent = text.slice(0, i);
      if (i % 6 === 0) sfx('blip');
      if (i >= text.length) finish();
    }, 28);
  });
}

function skipRadio() {
  if (radioTyping && radioEl._finish) { radioEl._finish(); return; }
  clearTimeout(radioTimer);
  radioEl.classList.remove('show');
  if (radioResolve) { radioResolve(); radioResolve = null; }
}

export function hideRadio() {
  clearTimeout(radioTimer);
  clearInterval(radioTyping);
  radioEl.classList.remove('show');
  if (radioResolve) { radioResolve(); radioResolve = null; }
}

// ---------------------------------------------------------------------------
// Objective line (top left): what to do next, used heavily by the tutorial
// ---------------------------------------------------------------------------
export function setObjective(text) {
  const el = $('#objective');
  if (!text) { el.classList.remove('show'); return; }
  if (el.dataset.text !== text) {
    el.dataset.text = text;
    el.innerHTML = `<span class="obj-label">TO DO</span> ${esc(text)}`;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }
  el.classList.add('show');
}

// Name of a control for the current input type, e.g. key('wrench') -> "J" or "🔧".
export function key(action) {
  const touch = touchState.active;
  const map = {
    wrench: touch ? '🔧' : 'J',
    interact: touch ? '✋' : 'E',
    tool: touch ? 'tool button' : 'K',
    switchTool: touch ? 'tool icon' : 'Q',
    radio: touch ? '📻' : 'R',
    jump: touch ? 'jump' : 'Space',
  };
  return map[action] || action;
}

// ---------------------------------------------------------------------------
// Toasts (small notices such as a lost star)
// ---------------------------------------------------------------------------
export function toast(text, kind = 'info') {
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.textContent = text;
  toastLayer.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3200);
}

// ---------------------------------------------------------------------------
// Modals
// ---------------------------------------------------------------------------
export function closeModal() {
  modalEl.innerHTML = '';
  modalEl.classList.remove('show', 'title-mode');
}

export function modalOpen() { return modalEl.classList.contains('show'); }

function openModal(html) {
  modalEl.innerHTML = html;
  modalEl.classList.add('show');
  return modalEl;
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// The paper work order card. findings: [{text}]
export function showWorkOrder(wo, { findings = [], onClose, accept = false, timeText = null } = {}) {
  const f = findings.length
    ? findings.map(x => `<li>${esc(x.text)}</li>`).join('')
    : '<li class="empty">Nothing yet. Go have a look.</li>';
  const m = openModal(`
    <div class="paper workorder">
      <div class="wo-head">
        <div class="wo-title">WORK ORDER</div>
        <div class="wo-num">#${esc(wo.number)}</div>
      </div>
      <div class="wo-grid">
        <div class="wo-label">Site</div><div class="wo-val">${esc(wo.site)}</div>
        <div class="wo-label">Equipment</div><div class="wo-val">${esc(wo.equipment)}</div>
        <div class="wo-label">Reported by</div><div class="wo-val">${esc(OPERATOR.name)} (${esc(OPERATOR.role)})</div>
        <div class="wo-label">Priority</div><div class="wo-val"><span class="wo-prio">${esc(wo.priority)}</span></div>
        <div class="wo-label">Par time</div><div class="wo-val">${fmtTime(wo.par)}${timeText ? ` &nbsp;·&nbsp; elapsed ${timeText}` : ''}</div>
      </div>
      <div class="wo-section">Complaint</div>
      <div class="wo-complaint">“${esc(wo.complaint)}”</div>
      <div class="wo-section">Tech findings</div>
      <ul class="wo-findings">${f}</ul>
      <div class="wo-foot">
        ${accept ? '<button class="pbtn pbtn-go" id="wo-accept">Accept work order</button>' : '<button class="pbtn" id="wo-close">Back to work</button>'}
      </div>
    </div>
  `);
  const btn = m.querySelector('#wo-accept') || m.querySelector('#wo-close');
  btn.addEventListener('click', () => { initAudio(); closeModal(); onClose && onClose(); });
  setTimeout(() => btn.focus({ preventScroll: true }), 50);
}

export function showPause({ onResume, onRestart, onMenu }) {
  const m = openModal(`
    <div class="paper small">
      <div class="menu-title">Coffee break</div>
      <div class="menu-col">
        <button class="pbtn pbtn-go" id="p-resume">Back to work</button>
        <button class="pbtn" id="p-restart">Restart work order</button>
        <button class="pbtn" id="p-mute">${isMuted() ? 'Sound: off' : 'Sound: on'}</button>
        <button class="pbtn" id="p-menu">Quit to title</button>
      </div>
      <div class="controls-help">
        <b>Keyboard:</b> A/D or ←/→ move · Space jump · W/S climb · J smack (hold J = gentle tap) · E inspect · K use tool · Q switch tool · R call it in · Tab work order
      </div>
    </div>
  `);
  m.querySelector('#p-resume').addEventListener('click', () => { closeModal(); onResume && onResume(); });
  m.querySelector('#p-restart').addEventListener('click', () => { closeModal(); onRestart && onRestart(); });
  m.querySelector('#p-menu').addEventListener('click', () => { closeModal(); onMenu && onMenu(); });
  const mute = m.querySelector('#p-mute');
  mute.addEventListener('click', () => { mute.textContent = toggleMute() ? 'Sound: off' : 'Sound: on'; });
}

// result: { failed, stars:{root,damage,time}, time, par, stamp, lesson, notes[] , title }
export function showResult(result, { onRetry, onNext, onMenu, nextLabel }) {
  hideRadio();
  const star = (on, label, why) => `
    <div class="star-row ${on ? 'on' : 'off'}">
      <span class="star">${on ? '★' : '☆'}</span>
      <span class="star-label">${label}</span>
      ${why ? `<span class="star-why">${esc(why)}</span>` : ''}
    </div>`;
  const s = result.stars || {};
  const body = result.failed
    ? `<div class="fail-reason">${esc(result.reason || '')}</div>`
    : result.noStars
    ? `<div class="fail-reason">Finished in ${fmtTime(result.time)}.</div>`
    : `
      ${star(s.root, 'Root cause found', s.rootWhy)}
      ${star(s.damage, 'No collateral damage', s.damageWhy)}
      ${star(s.time, 'On time', `${fmtTime(result.time)} / par ${fmtTime(result.par)}`)}
    `;
  const notes = (result.notes || []).map(n => `<li>${esc(n)}</li>`).join('');
  const m = openModal(`
    <div class="paper result ${result.failed ? 'failed' : ''}">
      <div class="wo-head">
        <div class="wo-title">${result.failed ? 'INCIDENT REPORT' : 'WORK ORDER CLOSED'}</div>
        <div class="wo-num">#${esc(result.number)}</div>
      </div>
      <div class="result-title">${esc(result.title)}</div>
      <div class="result-body">${body}</div>
      ${notes ? `<ul class="result-notes">${notes}</ul>` : ''}
      ${result.lesson ? `<div class="result-lesson">Lesson: ${esc(result.lesson)}</div>` : ''}
      <div class="wo-foot result-foot">
        <div class="stamp ${result.failed ? 'stamp-red' : ''}">${esc(result.stamp)}</div>
        <div class="btns">
          <button class="pbtn" id="r-retry">${result.failed ? 'Try again' : 'Replay'}</button>
          ${onNext ? `<button class="pbtn pbtn-go" id="r-next">${esc(nextLabel || 'Next work order')}</button>` : ''}
          <button class="pbtn" id="r-menu">Title</button>
        </div>
      </div>
    </div>
  `);
  setTimeout(() => { m.querySelector('.stamp').classList.add('slam'); sfx('stamp'); }, 450);
  m.querySelector('#r-retry').addEventListener('click', () => { closeModal(); onRetry && onRetry(); });
  m.querySelector('#r-menu').addEventListener('click', () => { closeModal(); onMenu && onMenu(); });
  const next = m.querySelector('#r-next');
  if (next) next.addEventListener('click', () => { closeModal(); onNext(); });
}

// Title screen menu. items: [{label, sub, onClick, disabled}]
export function showTitle(items) {
  const list = items.map((it, i) => `
    <button class="title-item ${it.disabled ? 'disabled' : ''}" data-i="${i}" ${it.disabled ? 'disabled' : ''}>
      <span class="ti-label">${esc(it.label)}</span>
      ${it.sub ? `<span class="ti-sub">${esc(it.sub)}</span>` : ''}
    </button>`).join('');
  const m = openModal(`
    <div class="title-screen">
      <div class="logo">
        <div class="logo-top">PERCUSSIVE</div>
        <div class="logo-bot">MAINTENANCE</div>
        <div class="logo-tag">Find the real fault. Smack responsibly.</div>
      </div>
      <div class="title-list">${list}</div>
      <div class="title-foot">v0.1 · proof of concept</div>
    </div>
  `);
  m.classList.add('title-mode');
  m.querySelectorAll('.title-item').forEach((b) => {
    b.addEventListener('click', () => {
      initAudio();
      const it = items[+b.dataset.i];
      closeModal();
      it.onClick();
    });
  });
}
