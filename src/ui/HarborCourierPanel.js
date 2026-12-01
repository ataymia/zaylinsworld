import { getHarborCourierDeliveryStatus, HARBOR_COURIER_STOPS } from '../runtime/HarborCourierJob.js';

let root = null;
let statusNode = null;
let progressNode = null;
let timeNode = null;
let cargoNode = null;
let cargoFill = null;
let deliverButton = null;
let cancelButton = null;
let resultNode = null;
let resultClose = null;
let deliverFn = null;
let cancelFn = null;
let closeFn = null;
let resultMode = false;

function makeButton(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.style.cssText = 'min-height:42px;flex:1 1 135px;padding:9px 12px;border-radius:10px;' +
    'border:1px solid #78c9d6;background:#1d5666;color:#f4ffff;font:800 12px system-ui;' +
    'touch-action:manipulation;cursor:pointer';
  button.addEventListener('click', action);
  return button;
}

function setup() {
  root = document.createElement('section');
  root.id = 'zw-harbor-courier';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Harbor courier delivery run');
  root.style.cssText = 'position:fixed;top:14px;right:14px;width:min(360px,calc(100vw - 28px));' +
    'box-sizing:border-box;padding:14px;z-index:187;border:2px solid #79cbd7;border-radius:15px;' +
    'background:linear-gradient(145deg,#082b3b,#174b5d);color:#effcff;' +
    'font:650 13px system-ui;box-shadow:0 10px 34px #000b;pointer-events:auto';
  const heading = document.createElement('h2');
  heading.textContent = '📦 HARBOR COURIER · DELIVERY RUN';
  heading.style.cssText = 'margin:0 0 8px;color:#c6f5ff;font-size:16px';
  root.append(heading);

  statusNode = document.createElement('div');
  statusNode.setAttribute('aria-live', 'polite');
  statusNode.style.cssText = 'line-height:1.45;color:#d5edf4;margin-bottom:9px';
  root.append(statusNode);

  progressNode = document.createElement('div');
  progressNode.style.cssText = 'font-weight:850;margin-bottom:5px;color:#ffe7a5';
  root.append(progressNode);

  timeNode = document.createElement('div');
  timeNode.style.cssText = 'margin-bottom:7px;color:#d7eaf0';
  root.append(timeNode);

  cargoNode = document.createElement('div');
  cargoNode.textContent = 'CARGO CONDITION';
  cargoNode.style.cssText = 'font-size:11px;font-weight:900;letter-spacing:.08em;margin-bottom:5px';
  root.append(cargoNode);

  const track = document.createElement('div');
  track.style.cssText = 'height:12px;border-radius:99px;background:#14313d;overflow:hidden;margin-bottom:10px';
  cargoFill = document.createElement('div');
  cargoFill.style.cssText = 'height:100%;width:100%;border-radius:99px;background:#7de0ae;transition:width .12s linear';
  track.append(cargoFill);
  root.append(track);

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  deliverButton = makeButton('DELIVER CARGO (E)', () => deliverFn?.());
  cancelButton = makeButton('CANCEL RUN (X)', () => cancelFn?.());
  controls.append(deliverButton, cancelButton);
  root.append(controls);

  resultNode = document.createElement('div');
  resultNode.hidden = true;
  resultNode.style.cssText = 'white-space:pre-line;line-height:1.6;margin:8px 0 12px;color:#e8faff';
  root.append(resultNode);
  resultClose = makeButton('CLOSE', () => closeFn?.());
  resultClose.hidden = true;
  root.append(resultClose);
  document.body.append(root);
}

export function showHarborCourierPanel(session, { deliver, cancel } = {}) {
  if (!root) setup();
  resultMode = false;
  deliverFn = deliver;
  cancelFn = cancel;
  closeFn = null;
  statusNode.hidden = false;
  progressNode.hidden = false;
  timeNode.hidden = false;
  cargoNode.hidden = false;
  cargoFill.parentElement.hidden = false;
  deliverButton.hidden = false;
  cancelButton.hidden = false;
  resultNode.hidden = true;
  resultClose.hidden = true;
  root.style.display = 'block';
  updateHarborCourierPanel(session, null);
}

export function updateHarborCourierPanel(session, boat) {
  if (!root || !session || resultMode) return;
  const status = getHarborCourierDeliveryStatus(session, boat);
  const stop = status.stop || HARBOR_COURIER_STOPS[session.index];
  progressNode.textContent = 'DELIVERY ' + (session.score + 1) + '/3 · ' + (stop?.label || 'Route complete');
  timeNode.textContent = 'Time remaining: ' + Math.ceil(session.timeLeft) + 's · Speed: ' +
    Math.round(Math.abs(Number(boat?.speed) || 0) * 10) / 10 + ' m/s';
  const condition = Math.max(0, Math.min(100, Number(session.cargoCondition) || 0));
  cargoFill.style.width = condition + '%';
  cargoFill.style.background = condition > 65 ? '#7de0ae' : condition > 30 ? '#ffd27d' : '#ff7c78';
  cargoNode.textContent = 'CARGO CONDITION · ' + Math.round(condition) + '%';
  if (status.ready) {
    statusNode.textContent = 'Docking window clear. Stop here and deliver the package.';
  } else if (status.reason === 'slow-down') {
    statusNode.textContent = 'You are in the delivery zone. Reduce speed below 1.8 m/s to unload safely.';
  } else if (status.reason === 'too-far') {
    statusNode.textContent = 'Navigate to ' + (stop?.label || 'the next relay') + '. Distance: ' +
      (Number.isFinite(status.distance) ? Math.round(status.distance) + ' m' : 'unknown') + '.';
  } else {
    statusNode.textContent = 'Stay aboard and follow the highlighted Harbor buoy.';
  }
  deliverButton.disabled = !status.ready;
  deliverButton.style.opacity = status.ready ? '1' : '.45';
}

export function showHarborCourierResultPanel(result, { close } = {}) {
  if (!root) setup();
  resultMode = true;
  deliverFn = null;
  cancelFn = null;
  closeFn = close;
  statusNode.hidden = true;
  progressNode.hidden = true;
  timeNode.hidden = true;
  cargoNode.hidden = true;
  cargoFill.parentElement.hidden = true;
  deliverButton.hidden = true;
  cancelButton.hidden = true;
  resultNode.hidden = false;
  resultClose.hidden = false;
  resultNode.textContent = (result.success ? 'COURIER RUN COMPLETE' : 'COURIER RUN FAILED') +
    '\n\nDeliveries: ' + result.score + '/3' +
    '\nCargo condition: ' + Math.round(result.cargoCondition) + '%' +
    '\nQuality: ' + result.quality + '/100' +
    '\nCollisions: ' + result.collisions +
    '\n\n' + (result.success ? 'Wages: ' + result.payout + ' DreamBucks' :
      'No wages earned. Return tomorrow with a serviced boat and a safer route.');
  root.style.display = 'block';
}

export function hideHarborCourierPanel() {
  if (root) root.style.display = 'none';
  deliverFn = null;
  cancelFn = null;
  closeFn = null;
  resultMode = false;
}
