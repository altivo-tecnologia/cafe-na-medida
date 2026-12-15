import { enableAudio, stopAudio, tone } from './audio';
import { message, scaleWeight, setAction, moveHand, drawDial } from './display';
import { createBarista } from './barista';
import { type Phase, batchSize, clock, schedule } from '../../utils/brew';
import { type FilterMethod, dose } from '../../utils/coffee';

import { el } from '../../utils/element';
const dialog = el<HTMLDialogElement>('brew');
const moveBarista = createBarista(dialog.querySelector<SVGSVGElement>('.barista')!);
const pourSelect = el<HTMLSelectElement>('pours');
const run = el<HTMLButtonElement>('run');
const restart = el<HTMLButtonElement>('restart');
const preparationSeconds = 10;
let lock: WakeLockSentinel | null = null;
let interval: number;
let recipe: { method: FilterMethod; ml: number; ratio: number };
let phases: Phase[];
let batch: number, volume: number, count: number;
let state: 'closed' | 'ready' | 'running' | 'paused' | 'finished' = 'closed';
let origin: number, elapsed: number, active: number | null;

async function keepAwake() {
  if (!navigator.wakeLock || document.hidden || state !== 'running' || lock) return;
  try {
    const handle = await navigator.wakeLock.request('screen');
    if (state !== 'running' || lock) await handle.release();
    else {
      lock = handle;
      handle.onrelease = () => {
        if (lock === handle) lock = null;
      };
    }
  } catch {
    /* O cronômetro continua mesmo sem permissão para manter a tela ativa. */
  }
}
function stop(finished = false) {
  stopAudio(finished);
  clearInterval(interval);
  lock?.release().catch(() => {});
  lock = null;
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state === 'running') {
    enableAudio();
    tick();
    keepAwake();
  }
});
function prepare() {
  stop();
  delete el('stage').dataset.kind;
  moveBarista(false, true);
  state = 'ready';
  elapsed = -preparationSeconds;
  active = null;
  volume = batchSize(recipe.ml, batch);
  phases = schedule(recipe.method.slug, volume, recipe.ratio, Number(pourSelect.value));
  updatePourOptions();
  el('brew-title').textContent = recipe.method.name;
  el('batch').textContent = count > 1 ? 'Lote ' + (batch + 1) + ' de ' + count : '';
  el('brew-coffee').textContent = dose(volume, recipe.ratio) + ' g';
  el('brew-water').textContent = volume + ' ml';
  el('phase').textContent = 'Antes de começar';
  el('countdown').textContent = clock(phases.at(-1)!.end);
  message('Tempo estimado', 'Escalde o filtro, descarte a água, coloque o café e zere a balança.');
  drawDial(phases);
  dialog.style.setProperty('--pours', String(phases.length / 2));
  dialog.style.setProperty('--done', '0');
  setAction(run, 'start');
  setAction(restart, 'back');
  dialog.scrollTop = 0;
}
function finish() {
  state = 'finished';
  if (endDialog.open) endDialog.close('back');
  pourSelect.disabled = true;
  stop(true);
  el('stage').dataset.kind = 'drain';
  moveBarista(false);
  dialog.style.setProperty('--done', String(phases.length / 2));
  el('phase').textContent = 'Tempo de preparo';
  el('countdown').textContent = clock(Math.min(elapsed, phases.at(-1)!.end));
  message('Confira o filtro', 'Quando terminar de escorrer, retire o filtro e sirva.');
  moveHand(Math.min(elapsed, phases.at(-1)!.end), phases);
  setAction(run, batch + 1 < count ? 'next' : 'done');
}
function pourLabel(number: number) {
  return (number === 1 ? 'Hidratação · 1' : 'Despejo ' + number) + ' de ' + phases.length / 2;
}
function tick() {
  elapsed = (performance.now() - origin) / 1000;
  const index = phases.findIndex((p) => elapsed < p.end);
  if (index === -1) return finish();
  const p =
    elapsed < 0 ? { start: -preparationSeconds, end: 0, kind: 'ready' as const } : phases[index];
  if (active !== p.start) {
    updatePourOptions();
    active = p.start;
    const pouring = p.kind === 'pour';
    const ready = p.kind === 'ready';
    const drain = p.kind === 'drain';
    if (!ready) tone(pouring);
    el('stage').dataset.kind = p.kind;
    moveBarista(pouring);
    el('phase').textContent = ready
      ? 'Prepare a chaleira'
      : drain
        ? 'Escoamento'
        : pourLabel(p.index + 1);
    if (ready)
      message(
        'Prepare-se',
        'Comece com ' + phases[0].amount + ' ml quando a contagem chegar a zero.',
      );
    else if (pouring)
      message('Despeje ' + p.amount + ' ml', 'Em círculos até ', scaleWeight(p.target), '.');
    else if (drain) message('Pare de despejar', 'Deixe escorrer. Se terminar antes, conclua.');
    else message('Pare de despejar', 'Aguarde com ', scaleWeight(p.target), ' na balança.');
    dialog.style.setProperty('--done', String(ready ? 0 : p.index + 1));
    setAction(run, drain ? 'finish' : 'pause');
  }
  el('countdown').textContent = clock(Math.ceil(p.end - elapsed));
  moveHand(elapsed, phases);
}
function updatePourOptions() {
  const started = phases.filter((p) => p.kind === 'pour' && p.start <= elapsed).length;
  const remaining = volume - (phases[2 * started - 1]?.target ?? 0);
  for (const option of pourSelect.options) {
    const future = Number(option.value) - started;
    option.disabled = !option.selected && (future < 1 || future > remaining);
  }
  pourSelect.disabled =
    state === 'finished' ||
    !Array.from(pourSelect.options).some((option) => !option.selected && !option.disabled);
  return started;
}

pourSelect.addEventListener('change', () => {
  if (state === 'ready') return prepare();
  if (state === 'running') tick();
  const started = updatePourOptions();
  const count = Number(pourSelect.value);
  const locked = phases.slice(0, started * 2);
  const remaining = volume - (locked.at(-1)?.target ?? 0);
  if (state === 'finished' || count <= started || count - started > remaining) {
    pourSelect.value = String(phases.length / 2);
    updatePourOptions();
    return;
  }
  phases = schedule(recipe.method.slug, volume, recipe.ratio, count, locked);
  dialog.style.setProperty('--pours', String(count));
  drawDial(phases);
  moveHand(elapsed, phases);
  updatePourOptions();
  if (state === 'running') {
    if (elapsed < 0) {
      active = null;
      tick();
    } else {
      el('phase').textContent = pourLabel(started);
    }
  }
});

function resume() {
  const starting = state === 'ready';
  state = 'running';
  enableAudio(starting);
  keepAwake();
  origin = performance.now() - elapsed * 1000;
  setAction(restart, 'restart');
  interval = window.setInterval(tick, 100);
  tick();
}
run.onclick = () => {
  if (state === 'finished') {
    if (batch + 1 < count) {
      batch++;
      prepare();
    } else dialog.close();
  } else if (state === 'running') {
    if (active === phases.at(-1)!.start) return finish();
    stop();
    state = 'paused';
    el('stage').dataset.kind = 'paused';
    moveBarista(false);
    el('phase').textContent = 'Tempo restante';
    message('Preparo pausado', 'Retome quando estiver pronto.');
    active = null;
    setAction(run, 'resume');
  } else resume();
};
restart.onclick = () => (state === 'ready' ? dialog.close() : prepare());
const endDialog = el<HTMLDialogElement>('end-brew');
function requestClose() {
  if (state !== 'running' && state !== 'paused') return dialog.close();
  endDialog.returnValue = 'back';
  endDialog.showModal();
}
el('close-brew').onclick = requestClose;
dialog.oncancel = (event) => {
  event.preventDefault();
  requestClose();
};
endDialog.onclose = () => {
  if (endDialog.returnValue === 'end') dialog.close();
};
dialog.onclose = () => {
  state = 'closed';
  moveBarista(false, true);
  stop();
};
export function openBrew(method: FilterMethod, ml: number, ratio: number) {
  recipe = { method, ml, ratio };
  count = Math.ceil(ml / 500);
  batch = 0;
  prepare();
  dialog.showModal();
  dialog.scrollTop = 0;
}
