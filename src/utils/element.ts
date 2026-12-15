export const el = <T extends Element = HTMLElement>(id: string) =>
  document.querySelector<T>(`#${id}`)!;
