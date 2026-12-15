import { chevrons } from '../shared/chevrons';
import { el } from '../../utils/element';
import type { Phase } from '../../utils/brew';
const actions = {
  back: ['Voltar', chevrons.left],
  start: ['Iniciar', 'M6 4L20 12L6 20Z'],
  restart: ['Reiniciar', 'M11 5l-7 7 7 7M20 5l-7 7 7 7'],
  pause: ['Pausar', 'M8 5V19M16 5V19'],
  resume: ['Continuar', 'M6 4L20 12L6 20Z'],
  finish: ['Finalizar', 'M5 21V4Q9 1 13 4T21 4V14Q17 17 13 14T5 14'],
  next: ['Próximo lote', chevrons.right],
  done: ['Concluir', 'M4 12L10 18L20 6'],
};
export function setAction(button: HTMLButtonElement, action: keyof typeof actions) {
  const [label, path] = actions[action];
  button.querySelector('span')!.textContent = label;
  button.querySelector('path')!.setAttribute('d', path);
}

export function message(title: string, ...detail: (string | Node)[]) {
  el('instruction').textContent = title;
  el('target').replaceChildren(...detail);
}
export function scaleWeight(grams: number) {
  const weight = document.createElement('strong');
  weight.textContent = grams + ' g';
  return weight;
}
export function drawDial(phases: Phase[]) {
  const total = phases.at(-1)!.end;
  el('arcs').replaceChildren(
    ...phases.map((p) => {
      const arc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      const length = (100 * (p.end - p.start)) / total;
      const gap = Math.min(0.55, length / 4);
      for (const [key, value] of Object.entries({
        cx: 140,
        cy: 140,
        r: 126,
        pathLength: 100,
        'stroke-dasharray': length - gap + ' 100',
        'stroke-dashoffset': (-100 * p.start) / total - gap / 2,
        'data-kind': p.kind,
      }))
        arc.setAttribute(key, String(value));
      return arc;
    }),
  );
  moveHand(0, phases);
}
export function moveHand(seconds: number, phases: Phase[]) {
  const rotation = (360 * Math.max(0, seconds)) / phases.at(-1)!.end;
  el('hand').setAttribute('transform', 'rotate(' + rotation + ' 140 140)');
}
