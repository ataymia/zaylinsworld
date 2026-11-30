import {
  HARBOR_MAINTENANCE_TOOLS, harborMaintenanceTarget,
  getActiveHarborMaintenanceStation,
} from '../runtime/HarborBoatMaintenance.js';

let root = null;
let canvas = null;
let ctx = null;
let ui = {};
let currentSession = null;
let selectToolFn = null;
let cancelFn = null;
let resultMode = false;
const movePointers = new Map();
const pressurePointers = new Map();
const workPointers = new Set();
const WIDTH = 640;
const HEIGHT = 360;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const px = value => 24 + value * 5.9;
const py = value => 22 + value * 3.0;

function fillRound(x, y, width, height, radius, fill, stroke = null) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
function drawText(value, x, y, color = '#eafaff', font = 'bold 13px system-ui') {
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}
function clearPointers() {
  movePointers.clear();
  pressurePointers.clear();
  workPointers.clear();
}
function bindHold(button, collection, value) {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    collection.set ? collection.set(event.pointerId, value) : collection.add(event.pointerId);
    button.setPointerCapture?.(event.pointerId);
  });
  const release = event => {
    if (collection.delete) collection.delete(event.pointerId);
  };
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, release);
}
function setup() {
  root = document.createElement('section');
  root.id = 'zw-harbor-boat-maintenance';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Boatworks precision repair shift');
  root.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);' +
    'width:min(720px,96vw);max-height:94vh;overflow:auto;box-sizing:border-box;' +
    'padding:15px;z-index:188;border:2px solid #7bd8c9;border-radius:18px;' +
    'background:linear-gradient(145deg,#082936,#194957);color:#effcff;' +
    'font:600 13px system-ui;box-shadow:0 12px 42px #000b;pointer-events:auto';
  const heading = document.createElement('h2');
  heading.textContent = '🛠️ BOATWORKS · PRECISION REPAIR SHIFT';
  heading.style.cssText = 'margin:0 0 5px;font-size:19px;color:#b9fff2';
  root.append(heading);
  const status = document.createElement('div');
  status.setAttribute('aria-live', 'polite');
  status.style.cssText = 'color:#c5e6ed;margin:5px 0 9px;line-height:1.45';
  root.append(status);
  ui.status = status;

  canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.setAttribute('aria-label', 'Boat hull repair diagram with three moving repair targets, tool cursor, pressure and heat gauges');
  canvas.style.cssText = 'display:block;width:100%;height:auto;border:1px solid #4c8990;border-radius:12px;background:#082936;touch-action:none';
  ctx = canvas.getContext('2d');
  root.append(canvas);
  ui.canvas = canvas;

  const tools = document.createElement('div');
  tools.style.cssText = 'display:flex;gap:7px;flex-wrap:wrap;margin-top:9px';
  ui.toolButtons = [];
  for (const tool of HARBOR_MAINTENANCE_TOOLS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = tool.key + ' · ' + tool.label;
    button.setAttribute('aria-label', 'Select ' + tool.label);
    button.style.cssText = 'min-height:42px;flex:1 1 145px;padding:8px;border-radius:10px;' +
      'border:1px solid #76c8ca;background:#1d5965;color:#f1ffff;font-weight:850;touch-action:manipulation';
    button.addEventListener('click', () => selectToolFn?.(tool.id));
    tools.append(button);
    ui.toolButtons.push({ id: tool.id, button });
  }
  root.append(tools);
  ui.tools = tools;

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin-top:9px';
  const pad = document.createElement('div');
  pad.style.cssText = 'display:grid;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(2,40px);gap:4px';
  const directions = [
    { label: '▲', x: 0, y: -1, col: 2, row: 1, name: 'Move repair head up' },
    { label: '◀', x: -1, y: 0, col: 1, row: 2, name: 'Move repair head left' },
    { label: '▶', x: 1, y: 0, col: 3, row: 2, name: 'Move repair head right' },
    { label: '▼', x: 0, y: 1, col: 2, row: 2, name: 'Move repair head down' },
  ];
  for (const direction of directions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = direction.label;
    button.setAttribute('aria-label', direction.name);
    button.style.cssText = 'min-height:40px;border-radius:9px;border:1px solid #8de7e5;' +
      'background:#245d68;color:#fff;font-weight:900;touch-action:none';
    button.style.gridColumn = String(direction.col);
    button.style.gridRow = String(direction.row);
    bindHold(button, movePointers, { x: direction.x, y: direction.y });
    pad.append(button);
  }
  ui.pad = pad;

  const pressure = document.createElement('div');
  pressure.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;align-items:center;flex:1 1 170px';
  const lower = document.createElement('button');
  lower.type = 'button';
  lower.textContent = 'PRESSURE −';
  lower.setAttribute('aria-label', 'Lower tool pressure');
  lower.style.cssText = 'min-height:42px;flex:1;padding:8px;border-radius:9px;border:1px solid #85cdd2;background:#245d68;color:#fff;font-weight:850;touch-action:none';
  bindHold(lower, pressurePointers, -1);
  const raise = document.createElement('button');
  raise.type = 'button';
  raise.textContent = 'PRESSURE +';
  raise.setAttribute('aria-label', 'Raise tool pressure');
  raise.style.cssText = lower.style.cssText;
  bindHold(raise, pressurePointers, 1);
  pressure.append(lower, raise);
  ui.pressure = pressure;

  const work = document.createElement('button');
  work.type = 'button';
  work.textContent = 'HOLD TO REPAIR (SPACE)';
  work.setAttribute('aria-label', 'Hold to apply the selected repair tool');
  work.style.cssText = 'min-height:48px;flex:1 1 190px;padding:10px;border-radius:12px;' +
    'border:1px solid #9ce8d9;background:#b7f4eb;color:#063244;font-weight:950;touch-action:none';
  bindHold(work, workPointers, true);
  ui.work = work;

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'End shift';
  cancel.style.cssText = 'min-height:48px;flex:1 1 110px;padding:10px;border-radius:12px;' +
    'border:1px solid #8de7e5;background:#1b3d4b;color:#ecf8fc;font-weight:800';
  cancel.addEventListener('click', () => cancelFn?.());
  ui.cancel = cancel;
  controls.append(pad, pressure, work, cancel);
  ui.controls = controls;
  root.append(controls);

  const help = document.createElement('div');
  help.textContent = 'WASD / arrows steer the repair head · 1/2/3 choose the matching tool · Q/R lower or raise pressure · hold SPACE or the repair button inside the moving target. Keep pressure in the green band and release to cool the tool.';
  help.style.cssText = 'margin-top:9px;color:#b7d9e6;font-size:12px;line-height:1.45';
  root.append(help);
  ui.help = help;

  const result = document.createElement('pre');
  result.hidden = true;
  result.style.cssText = 'white-space:pre-wrap;line-height:1.65;padding:18px;border-radius:12px;background:#0a303b;color:#eafaff;font:700 14px system-ui';
  root.append(result);
  ui.result = result;
  const resultClose = document.createElement('button');
  resultClose.type = 'button';
  resultClose.textContent = 'Close results';
  resultClose.style.cssText = 'min-height:46px;padding:10px 18px;border-radius:12px;border:1px solid #8de7e5;background:#1b3d4b;color:#ecf8fc;font-weight:850';
  resultClose.hidden = true;
  resultClose.addEventListener('click', () => cancelFn?.());
  root.append(resultClose);
  ui.resultClose = resultClose;
  document.body.appendChild(root);
}

function draw(session) {
  if (!ctx || !session) return;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, '#1b5b68');
  gradient.addColorStop(1, '#0a2937');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawText('TIME ' + Math.ceil(session.timeLeft) + 's', 18, 22,
    session.timeLeft < 12 ? '#ffad9e' : '#eafaff', '900 15px system-ui');
  drawText('REPAIRS ' + session.score + '/3', 160, 22, '#b7f4d5', '900 15px system-ui');
  drawText('MISTAKES ' + session.mistakes + ' · OVERHEATS ' + session.overheats, 340, 22, '#f2d2a5', 'bold 12px system-ui');

  ctx.beginPath();
  ctx.moveTo(px(10), py(50));
  ctx.quadraticCurveTo(px(10), py(12), px(50), py(12));
  ctx.quadraticCurveTo(px(90), py(12), px(90), py(50));
  ctx.quadraticCurveTo(px(90), py(88), px(50), py(88));
  ctx.quadraticCurveTo(px(10), py(88), px(10), py(50));
  ctx.fillStyle = '#9eb9b4';
  ctx.fill();
  ctx.strokeStyle = '#d7e9df';
  ctx.lineWidth = 3;
  ctx.stroke();

  const active = getActiveHarborMaintenanceStation(session);
  for (const station of session.stations) {
    const target = harborMaintenanceTarget(session, station);
    const x = px(target.x);
    const y = py(target.y);
    const complete = station.complete;
    const isActive = active?.id === station.id;
    fillRound(x - 38, y - 21, 76, 42, 9,
      complete ? '#1f725e' : isActive ? '#375e67' : '#40555b',
      complete ? '#a5f3d0' : isActive ? '#ffe0a0' : '#78999b');
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.strokeStyle = complete ? '#9cf3c9' : isActive ? '#ffdf8d' : '#9ab4b6';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawText(station.label.toUpperCase(), x - 43, y - 28,
      complete ? '#a8f5d2' : '#f4fbf5', '900 9px system-ui');
    fillRound(x - 32, y + 25, 64, 6, 3, '#203d45');
    fillRound(x - 32, y + 25, 64 * station.progress / 100, 6, 3, '#76e2bc');
  }

  const cursorX = px(session.cursor.x);
  const cursorY = py(session.cursor.y);
  ctx.beginPath();
  ctx.arc(cursorX, cursorY, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe28c';
  ctx.fill();
  ctx.strokeStyle = '#173d45';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cursorX - 17, cursorY);
  ctx.lineTo(cursorX + 17, cursorY);
  ctx.moveTo(cursorX, cursorY - 17);
  ctx.lineTo(cursorX, cursorY + 17);
  ctx.strokeStyle = '#fff2c9';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText('TOOL PRESSURE', 18, 326, '#d9eef0', '900 10px system-ui');
  fillRound(18, 334, 245, 10, 5, '#203d45');
  fillRound(18, 334, 245 * session.pressure / 100, 10, 5, '#7bd9b7');
  drawText('HEAT', 292, 326, '#ffd0a5', '900 10px system-ui');
  fillRound(292, 334, 245, 10, 5, '#203d45');
  fillRound(292, 334, 245 * (active?.heat || 0) / 100, 10, 5, (active?.heat || 0) > 65 ? '#f08c72' : '#e6bf69');
  if (active) drawText('TARGET PRESSURE ' + active.targetPressure + ' · REQUIRED TOOL: ' + active.tool.toUpperCase(), 18, 58, '#c7f0e4', '900 11px system-ui');
}

export function showHarborBoatMaintenancePanel(session, { selectTool, cancel } = {}) {
  if (!root) setup();
  currentSession = session;
  selectToolFn = selectTool;
  cancelFn = cancel;
  resultMode = false;
  clearPointers();
  root.style.display = 'block';
  ui.canvas.style.display = 'block';
  ui.tools.style.display = 'flex';
  ui.controls.style.display = 'flex';
  ui.help.style.display = 'block';
  ui.result.hidden = true;
  ui.resultClose.hidden = true;
  updateHarborBoatMaintenancePanel(session);
}

export function updateHarborBoatMaintenancePanel(session = currentSession) {
  if (!root || !session || resultMode) return;
  currentSession = session;
  const active = getActiveHarborMaintenanceStation(session);
  const tool = HARBOR_MAINTENANCE_TOOLS.find(item => item.id === session.selectedTool);
  ui.status.textContent = active
    ? 'Repair ' + active.label + ' with the ' + active.tool + '. Move the head into its moving ring, match pressure ' +
      active.minPressure + '–' + active.maxPressure + ', then hold repair.'
    : 'All repair stations complete.';
  for (const item of ui.toolButtons) {
    const selected = item.id === session.selectedTool;
    item.button.style.borderColor = selected ? '#ffe08b' : '#76c8ca';
    item.button.style.background = selected ? '#8a6732' : '#1d5965';
  }
  ui.work.textContent = 'HOLD TO REPAIR (SPACE) · ' + (tool?.label || 'Tool');
  draw(session);
}

export function getHarborBoatMaintenancePanelInput() {
  let moveX = 0;
  let moveY = 0;
  let pressureDelta = 0;
  for (const move of movePointers.values()) {
    moveX += move.x;
    moveY += move.y;
  }
  for (const delta of pressurePointers.values()) pressureDelta += delta;
  return {
    moveX: clamp(moveX, -1, 1),
    moveY: clamp(moveY, -1, 1),
    pressureDelta: clamp(pressureDelta, -1, 1),
    work: workPointers.size > 0,
  };
}

export function showHarborBoatMaintenanceResultPanel(result, { close } = {}) {
  if (!root) setup();
  resultMode = true;
  currentSession = null;
  selectToolFn = null;
  cancelFn = close;
  clearPointers();
  root.style.display = 'block';
  ui.canvas.style.display = 'none';
  ui.tools.style.display = 'none';
  ui.controls.style.display = 'none';
  ui.help.style.display = 'none';
  ui.result.hidden = false;
  ui.resultClose.hidden = false;
  ui.result.textContent = (result.success ? 'BOATWORKS SHIFT COMPLETE' : 'BOATWORKS SHIFT FAILED') +
    '\n\nRepairs completed: ' + result.score + '/3' +
    '\nQuality: ' + result.quality + '/100' +
    '\nMistakes: ' + result.mistakes + ' · Overheats: ' + result.overheats +
    '\n\n' + (result.success
      ? 'Wages: ' + result.payout + ' DreamBucks'
      : 'No wages earned. Return on the next in-game day and try again.') +
    (result.duplicate ? '\nDaily reward already recorded.' : '');
}

export function hideHarborBoatMaintenancePanel() {
  if (root) root.style.display = 'none';
  currentSession = null;
  selectToolFn = null;
  cancelFn = null;
  resultMode = false;
  clearPointers();
}
