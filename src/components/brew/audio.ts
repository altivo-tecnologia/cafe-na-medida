import { el } from '../../utils/element';

const sound = el<HTMLInputElement>('sound');
const warning = el('audio-warning');
const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
let previousType: string | undefined;
let audio: AudioContext | undefined;
let releaseTimer: number;
let attempt = 0;
let running = false;

function playback(enabled: boolean) {
  if (!session) return;
  try {
    if (enabled && previousType === undefined) {
      previousType = session.type;
      session.type = 'playback';
    } else if (!enabled && previousType !== undefined) {
      session.type = previousType;
      previousType = undefined;
    }
  } catch {
    // A seleção de sessão é opcional. O Web Audio ainda pode funcionar.
  }
}

function release() {
  clearTimeout(releaseTimer);
  attempt++;
  audio?.close().catch(() => {});
  audio = undefined;
  playback(false);
}

export function stopAudio(finished = false) {
  running = false;
  warning.hidden = true;
  if (finished && sound.checked) tone(false);
  else release();
}

export function enableAudio(starting = false) {
  running = true;
  clearTimeout(releaseTimer);
  if (sound.checked) void play(starting ? true : undefined);
}

export function tone(high: boolean) {
  if (!sound.checked) return;
  void play(high);
  if (!running) {
    clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(release, 1200);
  }
}

async function play(high?: boolean) {
  const id = ++attempt;
  const timeout = window.setTimeout(() => {
    if (id === attempt) {
      warning.hidden = false;
      release();
    }
  }, 1000);
  try {
    playback(true);
    const context = (audio ??= new AudioContext());
    if (context.state !== 'running') await context.resume();
    if (id !== attempt) return;
    warning.hidden = context.state === 'running';
    if (!warning.hidden || high === undefined) return;

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const t = context.currentTime;
    oscillator.frequency.value = high ? 880 : 440;
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(t);
    oscillator.stop(t + 0.45);
  } catch {
    if (id === attempt) {
      warning.hidden = false;
      release();
    }
  } finally {
    clearTimeout(timeout);
  }
}

function soundHint() {
  sound.title = sound.checked ? 'Silenciar avisos' : 'Ativar avisos sonoros';
}
soundHint();
sound.onchange = () => {
  soundHint();
  warning.hidden = true;
  if (sound.checked) tone(true);
  else release();
};
