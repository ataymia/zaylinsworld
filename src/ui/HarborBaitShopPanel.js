import {
  BAIT_SHOP_STOCK, BAIT_SHOP_SHELF_Y, BAIT_SHOP_HAZARD,
} from '../runtime/HarborBaitShopJob.js';

let root = null;
let canvas = null;
let ctx = null;
let ui = {};
let currentSession = null;
let actionFn = null;
let cancelFn = null;
let resultMode = false;
const pointerMoves = new Map();
const WIDTH = 640;
const HEIGHT = 360;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const px = value => 24 + value * 5.9;
const py = value => 28 + value * 2.95;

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
function setup() {
  root = document.createElement('section');
  root.id = 'zw-harbor-bait-shop-job';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Bait shop restock shift');
  root.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);' +
    'width:min(700px,96vw);max-height:94vh;overflow:auto;box-sizing:border-box;' +
    'padding:15px;z-index:186;border:2px solid #6bd8cb;border-radius:18px;' +
    'background:linear-gradient(145deg,#082936,#164958);color:#edfaff;' +
    'font:600 13px system-ui;box-shadow:0 12px 40px #000b;pointer-events:auto';
  const heading = document.createElement('h2');
  heading.textContent = '🪱 BLUEFIN BAIT & TACKLE · RESTOCK RUSH';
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
  canvas.setAttribute('aria-label', 'Stockroom with a moving bait crate, four labeled shelves, a wet floor hazard and a steerable cart');
  canvas.style.cssText = 'width:100%;height:auto;display:block;border-radius:12px;' +
    'border:1px solid #4ca4a9;touch-action:none;background:#123d4b';
  root.append(canvas);
  ctx = canvas.getContext('2d');
  ui.canvas = canvas;
  const result = document.createElement('div');
  result.setAttribute('aria-live', 'polite');
  result.style.cssText = 'margin:14px 0;padding:16px;border-radius:12px;background:#214d59;' +
    'border:1px solid #77c9c7;color:#efffff;white-space:pre-line;line-height:1.6;font-size:14px';
  result.hidden = true;
  root.append(result);
  ui.result = result;

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-top:10px';
  const pad = document.createElement('div');
  ui.pad = pad;
  pad.style.cssText = 'display:grid;grid-template-columns:repeat(3,48px);grid-template-rows:repeat(2,42px);gap:5px';
  const directions = [
    { id: 'up', label: '▲', x: 0, y: -1, col: 2, row: 1 },
    { id: 'left', label: '◀', x: -1, y: 0, col: 1, row: 2 },
    { id: 'right', label: '▶', x: 1, y: 0, col: 3, row: 2 },
    { id: 'down', label: '▼', x: 0, y: 1, col: 2, row: 2 },
  ];
  for (const direction of directions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = direction.label;
    button.setAttribute('aria-label', 'Move cart ' + direction.id);
    button.style.cssText = 'min-height:42px;border-radius:10px;border:1px solid #8de7e5;' +
      'background:#245d68;color:#fff;font-weight:900;touch-action:none';
    button.style.gridColumn = String(direction.col);
    button.style.gridRow = String(direction.row);
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      pointerMoves.set(event.pointerId, { x: direction.x, y: direction.y });
      button.setPointerCapture?.(event.pointerId);
    });
    const release = event => {
      if (pointerMoves.has(event.pointerId)) pointerMoves.delete(event.pointerId);
    };
    for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(eventName, release);
    }
    pad.append(button);
  }
  const action = document.createElement('button');
  action.type = 'button';
  action.style.cssText = 'min-height:48px;flex:1 1 190px;padding:10px;border-radius:12px;' +
    'border:1px solid #8de7e5;background:#b7f4eb;color:#063244;font-weight:900;touch-action:manipulation';
  action.addEventListener('click', () => actionFn?.());
  ui.action = action;
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'End shift';
  cancel.style.cssText = 'min-height:48px;flex:1 1 110px;padding:10px;border-radius:12px;' +
    'border:1px solid #8de7e5;background:#1b3d4b;color:#ecf8fc;font-weight:800';
  cancel.addEventListener('click', () => cancelFn?.());
  ui.cancel = cancel;
  controls.append(pad, action, cancel);
  root.append(controls);
  const help = document.createElement('div');
  help.textContent = 'WASD or touch pad to steer the cart · SPACE or PICK / PLACE to lift and stock · Avoid the wet-floor spill · Match each crate to its shelf';
  help.style.cssText = 'margin-top:9px;color:#b7d9e6;font-size:12px;line-height:1.45';
  root.append(help);
  ui.help = help;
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
  drawText('RESTOCKED ' + session.score + '/4', 160, 22, '#b7f4d5', '900 15px system-ui');
  drawText('MISSED ' + session.missed + ' · MISTAKES ' + session.mistakes, 350, 22, '#f2d2a5', 'bold 13px system-ui');

  const orderId = session.orders[session.index];
  const order = BAIT_SHOP_STOCK.find(item => item.id === orderId) || BAIT_SHOP_STOCK[0];
  drawText('NEXT SHELF: ' + order.label.toUpperCase(), 18, 47, order.color, '900 14px system-ui');

  const hazardX = px(BAIT_SHOP_HAZARD.minX);
  const hazardY = py(BAIT_SHOP_HAZARD.minY);
  const hazardW = px(BAIT_SHOP_HAZARD.maxX) - hazardX;
  const hazardH = py(BAIT_SHOP_HAZARD.maxY) - hazardY;
  fillRound(hazardX, hazardY, hazardW, hazardH, 9, 'rgba(229,174,105,.18)', '#dba36d');
  drawText('WET FLOOR', hazardX + 8, hazardY + 18, '#ffd7a1', '900 10px system-ui');

  for (const shelf of BAIT_SHOP_STOCK) {
    const x = px(shelf.shelfX);
    const y = py(BAIT_SHOP_SHELF_Y);
    const active = shelf.id === orderId;
    fillRound(x - 49, y - 23, 98, 49, 8, active ? '#356c70' : '#284b57',
      active ? shelf.color : '#5a8589');
    fillRound(x - 39, y - 14, 78, 20, 4, shelf.color);
    drawText(shelf.label.toUpperCase(), x - 42, y + 39, active ? '#fff4d9' : '#d1e6e9', '900 9px system-ui');
  }

  fillRound(15, py(83) - 13, 610, 30, 8, '#263c47', '#78969a');
  for (let i = 0; i < 22; i += 1) {
    fillRound(22 + i * 27, py(83) - 9, 13, 22, 4, '#6d8e91');
  }
  drawText('INCOMING STOCK CONVEYOR →', 18, py(83) + 31, '#c4e5e8', 'bold 11px system-ui');

  const cartX = px(session.cart.x);
  const cartY = py(session.cart.y);
  fillRound(cartX - 22, cartY - 14, 44, 28, 7, '#e4b96e', '#fff0bf');
  fillRound(cartX - 13, cartY - 9, 26, 13, 4, '#274c5b');
  ctx.fillStyle = '#172b34';
  for (const wheelX of [cartX - 15, cartX + 15]) {
    ctx.beginPath(); ctx.arc(wheelX, cartY + 14, 5, 0, Math.PI * 2); ctx.fill();
  }
  if (session.crate) {
    const crateX = session.carried ? cartX : px(session.crate.x);
    const crateY = session.carried ? cartY - 24 : py(session.crate.y) - 24;
    const stock = BAIT_SHOP_STOCK.find(item => item.id === session.crate.type) || BAIT_SHOP_STOCK[0];
    fillRound(crateX - 19, crateY - 13, 38, 26, 5, stock.color, '#fff1d0');
    drawText(stock.label.slice(0, 3).toUpperCase(), crateX - 14, crateY + 4, '#18323a', '900 10px system-ui');
  }
  if (session.carried) drawText('CARRYING · DRIVE TO THE HIGHLIGHTED SHELF', 18, 345, '#b7f4d5', '900 11px system-ui');
  else drawText('PICK UP THE MOVING CRATE BEFORE IT LEAVES THE BELT', 18, 345, '#d6eaf0', '900 11px system-ui');
}

export function showHarborBaitShopPanel(session, { action, cancel } = {}) {
  if (!root) setup();
  currentSession = session;
  actionFn = action;
  cancelFn = cancel;
  resultMode = false;
  ui.result.hidden = true;
  ui.canvas.style.display = 'block';
  ui.pad.hidden = false;
  ui.action.hidden = false;
  ui.help.hidden = false;
  ui.cancel.textContent = 'End shift';
  root.style.display = 'block';
  updateHarborBaitShopPanel(session);
}
export function updateHarborBaitShopPanel(session) {
  if (!root || !session || resultMode) return;
  currentSession = session;
  const orderId = session.orders[session.index];
  const order = BAIT_SHOP_STOCK.find(item => item.id === orderId) || BAIT_SHOP_STOCK[0];
  ui.status.textContent = 'Order ' + (session.index + 1) + '/4 · ' + order.label +
    ' · ' + (session.carried ? 'Carry it to the matching shelf.' : 'Catch the moving crate on the conveyor.') +
    ' · Cart ' + Math.round(session.cart.x) + ', ' + Math.round(session.cart.y);
  ui.action.textContent = session.carried ? 'PLACE ON SHELF (SPACE)' : 'PICK UP CRATE (SPACE)';
  draw(session);
}
export function showHarborBaitShopResultPanel(result, { close } = {}) {
  if (!root) setup();
  resultMode = true;
  currentSession = null;
  actionFn = null;
  cancelFn = close;
  pointerMoves.clear();
  root.style.display = 'block';
  ui.canvas.style.display = 'none';
  ui.result.hidden = false;
  ui.pad.hidden = true;
  ui.action.hidden = true;
  ui.help.hidden = true;
  ui.cancel.textContent = 'Close results';
  const title = result.success ? 'RESTOCK SHIFT COMPLETE' : 'RESTOCK SHIFT FAILED';
  const reward = result.success
    ? 'Wages: ' + result.payout + ' DreamBucks\nEmployee bait: +' + result.baitBonus
    : 'No wages earned. Try again on the next in-game day.';
  ui.result.textContent = title + '\n\nShelves stocked: ' + result.score + '/4' +
    '\nQuality: ' + result.quality + '/100' +
    '\nMissed crates: ' + result.missed + ' · Wrong shelves: ' + result.mistakes +
    '\nWet-floor contacts: ' + result.collisions + '\n\n' + reward;
}
export function getHarborBaitShopPanelInput() {
  let moveX = 0;
  let moveY = 0;
  for (const move of pointerMoves.values()) {
    moveX += move.x;
    moveY += move.y;
  }
  return { moveX: clamp(moveX, -1, 1), moveY: clamp(moveY, -1, 1) };
}
export function hideHarborBaitShopPanel() {
  if (root) root.style.display = 'none';
  resultMode = false;
  currentSession = null;
  actionFn = null;
  cancelFn = null;
  pointerMoves.clear();
}
