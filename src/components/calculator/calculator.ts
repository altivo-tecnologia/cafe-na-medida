import { createMokaControls } from './moka';
import { read, save } from '../../utils/storage';

import '../shared/popover';
import { pourCount } from '../../utils/brew';
import { parseRecipe } from '../../utils/recipe';
import { openBrew } from '../brew/timer';
import {
  type Method,
  methods,
  dose,
  format,
  mokaSize,
  mokaDilution,
  suggestedMokaDose,
} from '../../utils/coffee';
import { el as byId } from '../../utils/element';
const cups = byId<HTMLSelectElement>('cups');
const water = byId<HTMLInputElement>('water');
const ratio = byId<HTMLInputElement>('ratio');
const strength = ratio.parentElement!;
const brew = byId<HTMLButtonElement>('open-brew');
const pours = byId<HTMLSelectElement>('pours');
const draftPours = new Map<string, number>();
pours.onchange = () => {
  draftPours.set(method.slug, Number(pours.value));
  clearFeedback();
};
brew.onclick = () => {
  if (method.slug !== 'moka') openBrew(method, +water.value, +ratio.value);
};
const radios = document.querySelectorAll<HTMLInputElement>('[name=method]');
const resetRatio = byId<HTMLButtonElement>('defaultRatio');

const { volumes, configureVolume } = createMokaControls(cups, ratio, update);
const ratios = methods.map((m) => {
  const saved = Number(read('ratio:' + m.slug));
  return m.slug !== 'moka' &&
    saved >= +ratio.min &&
    saved <= +ratio.max &&
    Number.isInteger((saved - +ratio.min) / +ratio.step)
    ? saved
    : m.ratio;
});
let method: Method = methods[0];

const saveRecipe = byId<HTMLButtonElement>('saveRecipe');
const status = byId('saveStatus');
let feedbackTimer: number;
function clearFeedback() {
  clearTimeout(feedbackTimer);
  status.textContent = '';
  saveRecipe.removeAttribute('data-saved');
}
saveRecipe.onclick = () => {
  const recipe =
    method.slug === 'moka'
      ? { cups: Number(cups.value), totalMl: ratio.valueAsNumber }
      : { water: Number(water.value), ratio: ratio.valueAsNumber, pours: Number(pours.value) };
  const ok = save('recipe:' + method.slug, JSON.stringify(recipe));
  saveRecipe.toggleAttribute('data-saved', ok);
  status.textContent = ok ? 'Receita salva!' : 'Não foi possível salvar neste navegador.';
  clearTimeout(feedbackTimer);
  feedbackTimer = window.setTimeout(clearFeedback, ok ? 1500 : 2500);
};

function update() {
  clearFeedback();
  saveRecipe.disabled = false;
  saveRecipe.title = 'Salvar receita de ' + method.name;
  saveRecipe.setAttribute('aria-label', saveRecipe.title);
  const isMoka = method.slug === 'moka';
  byId('waterGroup').inert = isMoka;
  byId('mokaSize').inert = !isMoka;
  water.disabled = isMoka;
  brew.hidden = isMoka;
  byId('moka-guide').hidden = !isMoka;
  byId('minimum').hidden = true;
  byId('setting').textContent = method.grind;
  byId('clicks').textContent = 'iCoffee C3 · ' + method.clicks + ' cliques';
  byId('tip').textContent = method.tip;
  byId('timeLabel').textContent = isMoka ? 'Aquecimento' : 'Tempo sugerido';
  byId('kicker').hidden = isMoka;
  byId('doseInfo').hidden = !isMoka;
  byId('time').textContent = method.time;
  const position = (ratio.valueAsNumber - +ratio.min) / (+ratio.max - +ratio.min);
  strength.style.setProperty('--position', position * 100 + '%');
  byId('dilution').hidden = !isMoka;
  if (method.slug === 'moka') {
    const size = mokaSize(Number(cups.value));
    byId('grams').textContent = String(suggestedMokaDose(size));
    byId('doseRange').textContent = size.min + ' a ' + size.max + ' g';
    const { extraMl, totalMl } = mokaDilution(size.yieldMl, ratio.valueAsNumber)!;
    byId('ratioValue').textContent = totalMl + ' ml';
    ratio.setAttribute(
      'aria-valuetext',
      totalMl +
        ' ml para a Moka inteira, ' +
        (extraMl ? extraMl + ' ml de água após a extração' : 'café puro'),
    );
    resetRatio.hidden = extraMl === 0;
    resetRatio.setAttribute('aria-label', 'Voltar ao café puro');
    byId('summary').textContent = size.water + ' ml na base · Extrai ≈ ' + size.yieldMl + ' ml';
    byId('dilution').textContent = extraMl
      ? 'Após extrair, +' + extraMl + ' ml de água quente'
      : 'Café puro, sem água extra';
    return;
  }

  const ml = /^\d{1,4}$/.test(water.value) ? Number(water.value) : 0;
  const grams = dose(ml, +ratio.value);
  const proportion = '1:' + format(+ratio.value);
  byId('ratioValue').textContent = proportion;
  ratio.setAttribute('aria-valuetext', '1 para ' + format(ratio.valueAsNumber));
  byId('error').hidden = !!grams;
  water.setAttribute('aria-invalid', String(!grams));
  byId('grams').textContent = grams ?? '-';
  byId('summary').textContent = grams
    ? 'de café para ' + ml + ' ml de água'
    : 'Confira a quantidade de água';
  resetRatio.hidden = ratio.valueAsNumber === method.ratio;
  resetRatio.setAttribute('aria-label', 'Restaurar proporção 1 para ' + format(method.ratio));
  saveRecipe.disabled = !grams;
  brew.disabled = !grams || ml < 5;
  byId('minimum').hidden = !grams || ml >= 5;
  if (ml > 500) {
    byId('time').textContent = Math.ceil(ml / 500) + ' lotes';
    byId('timeLabel').textContent = 'Preparo';
  }
}
function choose(i: number) {
  method = methods[i];
  radios[i].checked = true;
  const moka = method.slug === 'moka';
  const recipe = parseRecipe(method.slug, read('recipe:' + method.slug));
  if (method.slug === 'moka') {
    if (recipe && 'cups' in recipe) {
      cups.value = String(recipe.cups);
      volumes.set(recipe.cups, recipe.totalMl);
    }
    configureVolume();
  } else {
    pours.value = String(
      recipe && 'pours' in recipe
        ? recipe.pours
        : pourCount(method.slug, draftPours.get(method.slug)),
    );
    ratio.min = '8';
    ratio.max = '22';
    ratio.step = '0.5';
    if (recipe && 'water' in recipe) {
      water.value = String(recipe.water);
      ratio.value = String(recipe.ratio);
    } else {
      water.value = lastWater;
      ratio.value = String(ratios[i]);
    }
  }
  byId('ratioLabel').textContent = moka ? 'Volume final · Moka inteira' : 'Intensidade do café';
  byId('strongEnd').textContent = moka ? 'Puro' : 'Mais forte';
  update();
}
radios.forEach((radio, i) => {
  radio.onchange = () => {
    choose(i);
    save('method', method.slug);
    const url = new URL(location.href);
    if (url.searchParams.has('metodo')) {
      url.searchParams.delete('metodo');
      history.replaceState(history.state, '', url);
    }
  };
});

function changeWater() {
  update();
  if (water.getAttribute('aria-invalid') === 'false') {
    lastWater = water.value;
    save('water', lastWater);
  }
}

function changeRatio() {
  if (method.slug === 'moka') {
    volumes.set(Number(cups.value), ratio.valueAsNumber);
    save('mokaVolume:' + cups.value, ratio.value);
  } else {
    ratios[methods.indexOf(method)] = ratio.valueAsNumber;
    save('ratio:' + method.slug, ratio.value);
  }
  update();
}
resetRatio.onclick = () => {
  ratio.value = method.slug === 'moka' ? ratio.min : String(method.ratio);
  changeRatio();
  ratio.focus();
};
for (const [id, step] of [
  ['less', -50],
  ['more', 50],
] as const) {
  byId(id).onclick = () => {
    water.value = String(Math.min(9999, Math.max(1, (Number(water.value) || 0) + step)));
    changeWater();
  };
}
const validWater = /^[1-9]\d{0,3}$/;
let previousWater = water.value;
water.onfocus = () => {
  previousWater = water.value;
  water.select();
};
water.onbeforeinput = (event) => {
  if (!event.data || !event.inputType.startsWith('insert')) return;
  const next =
    water.value.slice(0, water.selectionStart!) +
    event.data +
    water.value.slice(water.selectionEnd!);
  if (!validWater.test(next)) event.preventDefault();
};
water.oninput = () => {
  if (water.value && !validWater.test(water.value)) {
    water.value = previousWater;
  }
  if (water.value) previousWater = water.value;
  changeWater();
};
water.onblur = () => {
  if (!water.value) {
    water.value = previousWater;
    changeWater();
  }
};
ratio.oninput = changeRatio;

const savedWater = read('water');
let lastWater =
  savedWater && /^\d{1,4}$/.test(savedWater) && +savedWater > 0 ? savedWater : water.value;
const slug = new URLSearchParams(location.search).get('metodo');
const linked = methods.findIndex((m) => m.slug === slug);
const saved = methods.findIndex((m) => m.slug === read('method'));
choose(linked >= 0 ? linked : Math.max(0, saved));
if (linked >= 0) save('method', method.slug);
