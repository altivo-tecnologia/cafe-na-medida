// A posição final pode mudar quando o navegador inverte ou desloca a dica.
for (const button of document.querySelectorAll<HTMLButtonElement>(
  'button[popovertarget]:not([popovertargetaction=hide])',
)) {
  const tip = button.popoverTargetElement;
  if (!(tip instanceof HTMLElement)) continue;

  const pointToButton = () => {
    const anchor = button.getBoundingClientRect();
    const box = tip.getBoundingClientRect();
    if (
      box.height >= window.innerHeight * 0.94 - 1 ||
      (box.top < anchor.bottom && box.bottom > anchor.top)
    ) {
      delete tip.dataset.pointer;
      return;
    }
    tip.style.setProperty(
      '--pointer-x',
      `${anchor.left + anchor.width / 2 - box.left - tip.clientLeft}px`,
    );
    tip.dataset.pointer = box.top >= anchor.bottom ? 'up' : 'down';
  };

  const observer = new ResizeObserver(pointToButton);
  tip.addEventListener('toggle', () => {
    if (tip.matches(':popover-open')) {
      pointToButton();
      observer.observe(tip);
      window.addEventListener('resize', pointToButton);
      window.addEventListener('scroll', pointToButton, true);
    } else {
      observer.disconnect();
      window.removeEventListener('resize', pointToButton);
      window.removeEventListener('scroll', pointToButton, true);
      delete tip.dataset.pointer;
    }
  });
}
