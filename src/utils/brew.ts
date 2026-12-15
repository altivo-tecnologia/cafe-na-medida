import type { FilterMethod } from './coffee';

type Filter = FilterMethod['slug'];

export interface Phase {
  kind: 'pour' | 'wait' | 'drain';
  start: number;
  end: number;
  target: number;
  amount: number;
  index: number;
}

// Cada lote cabe em até 500 ml. Distribua os mililitros extras sem perder água.
export function batchSize(total: number, index: number) {
  const count = Math.ceil(total / 500);
  return Math.floor(total / count) + Number(index < total % count);
}

export const pourOptions = [3, 4, 5];

export function pourCount(method: Filter, value?: number) {
  return value !== undefined && pourOptions.includes(value) ? value : method === 'melitta' ? 3 : 5;
}

export function schedule(
  method: Filter,
  ml: number,
  ratio: number,
  pours?: number,
  locked: Phase[] = [],
) {
  if (ml < 5) return [];
  const count = pourCount(method, pours);
  const standard = pourCount(method);
  const phases = buildPhases(method, ml, ratio, count, locked);
  // Mantenha a duração do escoamento da receita padrão ao mudar o ritmo.
  if (count !== standard || locked.length) {
    const drain = buildPhases(method, ml, ratio, standard, []).at(-1)!;
    const last = phases.at(-1)!;
    last.end = last.start + (drain.end - drain.start);
  }
  return phases;
}

function buildPhases(method: Filter, ml: number, ratio: number, count: number, locked: Phase[]) {
  const melitta = method === 'melitta';
  // Reserve ao menos 1 ml para cada despejo, mesmo no lote mínimo.
  const bloom = Math.min(Math.round((3 * ml) / ratio), ml - count + 1);
  // Cada par preservado inclui o despejo já iniciado e sua pausa.
  const phases = locked.slice();
  const first = phases.length / 2;
  let start = phases.at(-1)?.end ?? 0;
  let previous = phases.at(-1)?.target ?? 0;
  const base = first ? previous : melitta ? bloom : 0;
  const offset = first || (melitta ? 1 : 0);
  for (let i = first; i < count; i++) {
    const target = base + Math.round(((ml - base) * (i + 1 - offset)) / (count - offset));
    const amount = target - previous;
    // Cerca de 5 ml/s. Preserve tempo para hidratar e para o filtro escoar.
    const duration = Math.max(5, Math.round(amount / 5));
    const last = i === count - 1;
    const gap =
      i === 0 ? Math.max(10, (melitta ? 35 : 45) - duration) : melitta ? 20 : i === 1 ? 15 : 10;
    const end = start + duration;
    phases.push({ kind: 'pour', start, end, target, amount, index: i });
    const until = last ? Math.max(180, end + 45) : end + gap;
    phases.push({
      kind: last ? 'drain' : 'wait',
      start: end,
      end: until,
      target,
      amount: 0,
      index: i,
    });
    previous = target;
    start = until;
  }
  return phases;
}
export function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
