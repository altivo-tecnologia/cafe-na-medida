import { mokaSize, mokaDilution } from '../../utils/coffee';
import { read, save } from '../../utils/storage';
export function createMokaControls(
  cups: HTMLSelectElement,
  ratio: HTMLInputElement,
  update: () => void,
) {
  const initialSize = mokaSize(Number(read('mokaCups')));
  cups.value = String(initialSize.cups);
  const volumes = new Map<number, number>();
  const volumeStep = 5;

  function configureVolume() {
    const { cups: count, yieldMl } = mokaSize(Number(cups.value));
    const saved = volumes.get(count) ?? Number(read('mokaVolume:' + count));
    let volume = mokaDilution(yieldMl, saved)?.totalMl ?? yieldMl;
    // Converte a antiga preferência só para a cafeteira que estava selecionada.
    if (!saved && count === initialSize.cups) {
      const previous = Number(read('mokaDilution'));
      if (Number.isInteger(previous) && previous > 0 && previous <= 100) {
        volume += Math.round((yieldMl * previous) / 100 / volumeStep) * volumeStep;
        save('mokaVolume:' + count, String(volume));
        save('mokaDilution', '0');
      }
    }
    ratio.min = String(yieldMl);
    ratio.max = String(2 * yieldMl);
    ratio.step = String(volumeStep);
    ratio.value = String(volume);
    volumes.set(count, ratio.valueAsNumber);
  }

  cups.onchange = () => {
    save('mokaCups', cups.value);
    configureVolume();
    update();
  };
  return { volumes, configureVolume };
}
