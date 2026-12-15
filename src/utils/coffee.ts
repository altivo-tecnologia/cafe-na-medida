export const grinderSource =
  'https://www.reddit.com/r/cafebrasil/comments/1x1bjnd/necessito_de_dicas_no_icoffe_c3/';
// Volumes da tabela da Moka Express (manual 01/2021). Faixas de café
// aproximadas de torrefações e medições de cestos, com fontes no guia.
export const mokaSizes = [
  { cups: 1, water: 63, yieldMl: 60, min: 5, max: 7 },
  { cups: 2, water: 103, yieldMl: 90, min: 10, max: 14 },
  { cups: 3, water: 150, yieldMl: 130, min: 13, max: 18 },
  { cups: 4, water: 220, yieldMl: 190, min: 20, max: 28 },
  { cups: 6, water: 300, yieldMl: 270, min: 26, max: 33 },
  { cups: 9, water: 460, yieldMl: 420, min: 38, max: 48 },
  { cups: 12, water: 670, yieldMl: 600, min: 50, max: 60 },
  { cups: 18, water: 885, yieldMl: 800, min: 70, max: 80 },
];

// Ponto de partida para um cesto nivelado, independente da diluição.
export function suggestedMokaDose({ min, max }: (typeof mokaSizes)[number]) {
  return Math.round((min + max) / 2);
}

export function mokaSize(cups: number) {
  return mokaSizes.find((size) => size.cups === cups) ?? mokaSizes.find((size) => size.cups === 3)!;
}

// A diluição usa o rendimento da bebida, nunca o volume da caldeira.
export function mokaDilution(yieldMl: number, totalMl: number) {
  if (
    !Number.isInteger(yieldMl) ||
    yieldMl <= 0 ||
    !Number.isInteger(totalMl) ||
    totalMl < yieldMl ||
    totalMl > 2 * yieldMl
  )
    return null;
  return { extraMl: totalMl - yieldMl, totalMl };
}

export const methods = [
  {
    slug: 'melitta',
    name: 'Melitta',
    title: 'Café no Melitta',
    ratio: 15,
    grind: 'Média-grossa',
    clicks: 22,
    time: '3 a 4 min',
    intro:
      'O porta-filtro Melitta tem uma saída estreita. Uma moagem um pouco mais grossa que a do V60 ajuda a água a escoar.',
    tip: 'Se a água empoçar e o café ficar amargo, abra um clique por vez. Há relatos de bons resultados até no clique 25. Se o café sair ralo e passar rápido, experimente um clique a menos.',
    source:
      'https://www.reddit.com/r/cafebrasil/comments/1p2e3qk/dominei_o_melittão_e_desisti_de_comprar_uma_v60/',
    steps: [
      'Encaixe o filtro de papel no Melitta, molhe com água quente e descarte essa água.',
      'Nivele o pó e molhe por igual com cerca de três vezes o peso do café em água. Comece o segundo despejo aos 35 segundos do início.',
      'Divida o restante em dois despejos iguais, com 20 segundos de pausa entre eles. Deixe escorrer.',
    ],
  },
  {
    slug: 'v60',
    name: 'V60',
    title: 'Café no Hario V60',
    ratio: 16.5,
    grind: 'Média',
    clicks: 20,
    time: '3 a 3½ min',
    intro:
      'O cone do V60 tem uma abertura grande. Uma chaleira de bico fino ajuda a controlar a velocidade da água.',
    tip: 'Nos coados simples, há relatos de bons resultados com 19 ou 20 cliques. Se o café passar rápido e ficar ácido demais, tente um clique a menos. Receitas com mais despejos podem pedir moagem mais grossa.',
    source:
      'https://www.reddit.com/r/cafebrasil/comments/1vepak3/acabei_de_comprar_um_v60_por_favor_me_recomendem/',
    steps: [
      'Dobre a costura do filtro, encaixe no cone e escalde. Descarte a água.',
      'Divida a água em cinco partes iguais. Use a primeira para hidratar o pó por igual. Comece a segunda aos 45 segundos do início.',
      'Após o segundo despejo, pause 15 segundos. Faça os três últimos com pausas de 10 segundos entre eles. Deixe escorrer.',
    ],
  },
  {
    slug: 'moka',
    name: 'Moka',
    title: 'Café na Moka italiana',
    ratio: null,
    grind: 'Média-fina',
    clicks: 16,
    time: 'Fogo baixo',
    intro:
      'Use o número de xícaras indicado na sua cafeteira. Ele identifica o tamanho da Moka e corresponde a pequenas doses de café.',
    tip: 'Comece com uma moagem mais grossa que a de espresso. Há sugestões de 14 a 16 cliques e um relato de bom resultado com 21. Se o café amargar, teste um clique a mais, mantendo o fogo baixo.',
    source:
      'https://www.reddit.com/r/cafebrasil/comments/1oqgdz1/comprei_o_icoffee_c3_e_vou_usar_com_uma_moka_dicas/',
    steps: [
      'Coloque água em temperatura ambiente até a borda inferior da válvula, sem cobri-la.',
      'Encha o cesto com café próprio para Moka e nivele sem pressionar. Limpe a borda e rosqueie bem a cafeteira.',
      'Aqueça em fogo baixo. Retire do fogo assim que o fluxo começar a borbulhar. Espere esfriar antes de abrir.',
    ],
  },
] as const;

export type Method = (typeof methods)[number];
export type FilterMethod = Exclude<Method, { slug: 'moka' }>;

export const format = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
}).format;
export function dose(water: number, ratio: number) {
  if (
    !Number.isInteger(water) ||
    water < 1 ||
    water > 9999 ||
    !Number.isFinite(ratio) ||
    ratio < 8 ||
    ratio > 22
  )
    return null;
  return water / ratio < 0.1 ? '< 0,1' : format(water / ratio);
}
