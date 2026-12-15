import { pourCount } from './brew';
import { type Method, mokaSize, mokaDilution } from './coffee';

type Recipe = { cups: number; totalMl: number } | { water: number; ratio: number; pours: number };

export function parseRecipe(slug: Method['slug'], raw: string | null): Recipe | null {
  if (!raw) return null;
  let recipe: unknown;
  try {
    recipe = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!recipe || typeof recipe !== 'object') return null;

  if (slug === 'moka') {
    if (!('cups' in recipe && 'totalMl' in recipe)) return null;
    const { cups, totalMl } = recipe;
    if (typeof cups !== 'number' || typeof totalMl !== 'number') return null;
    const size = mokaSize(cups);
    return size.cups === cups && totalMl % 5 === 0 && mokaDilution(size.yieldMl, totalMl)
      ? { cups, totalMl }
      : null;
  }

  if (!('water' in recipe && 'ratio' in recipe)) return null;
  const { water, ratio } = recipe;
  const pours = 'pours' in recipe && typeof recipe.pours === 'number' ? recipe.pours : undefined;
  return typeof water === 'number' &&
    Number.isInteger(water) &&
    water >= 1 &&
    water <= 9999 &&
    typeof ratio === 'number' &&
    ratio >= 8 &&
    ratio <= 22 &&
    Number.isInteger(ratio * 2)
    ? { water, ratio, pours: pourCount(slug, pours) }
    : null;
}
