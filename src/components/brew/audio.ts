import { el } from '../../utils/element';
const sound = el<HTMLInputElement>('sound');
let audio: AudioContext | undefined;
export function enableAudio() {
  if (!sound.checked) return;
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => (el('audio-warning').hidden = false));
  } catch {
    el('audio-warning').hidden = false;
  }
}
export function tone(high: boolean) {
  if (!sound.checked || !audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime;
  oscillator.frequency.value = high ? 880 : 440;
  gain.gain.setValueAtTime(0.15, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(t);
  oscillator.stop(t + 0.45);
}
function soundHint() {
  sound.title = sound.checked ? 'Silenciar avisos' : 'Ativar avisos sonoros';
}
soundHint();
sound.onchange = () => {
  soundHint();
  el('audio-warning').hidden = true;
  enableAudio();
  tone(true);
};
