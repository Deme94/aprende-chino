export interface ToneGuideItem {
  tone: 1 | 2 | 3 | 4 | 5;
  mark: string;
  nameEs: string;
  nameZh: string;
  contour: string;
  exampleHanzi: string;
  examplePinyin: string;
  meaningEs: string;
  tipForSpanishEs: string;
}

export interface MinimalPairItem {
  aHanzi: string;
  aPinyin: string;
  aEs: string;
  bHanzi: string;
  bPinyin: string;
  bEs: string;
  noteEs: string;
}

export interface MinimalPairSet {
  id: string;
  titleEs: string;
  focusEs: string;
  tipEs: string;
  pairs: MinimalPairItem[];
}

export const TONE_GUIDE: ToneGuideItem[] = [
  {
    tone: 1,
    mark: 'ā',
    nameEs: '1.er tono (Alto y plano)',
    nameZh: '第一声 · 阴平',
    contour: '5 → 5',
    exampleHanzi: '妈',
    examplePinyin: 'mā',
    meaningEs: 'Mamá',
    tipForSpanishEs: 'Imagina que cantas una nota aguda y sostenida sin bajar ni subir.',
  },
  {
    tone: 2,
    mark: 'á',
    nameEs: '2.º tono (Ascendente)',
    nameZh: '第二声 · 阳平',
    contour: '3 → 5',
    exampleHanzi: '麻',
    examplePinyin: 'má',
    meaningEs: 'Cáñamo / adormecido',
    tipForSpanishEs: 'Igual que cuando en español dices "¿eh?" o "¿qué?" con sorpresa.',
  },
  {
    tone: 3,
    mark: 'ǎ',
    nameEs: '3.er tono (Bajo y profundo)',
    nameZh: '第三声 · 上声',
    contour: '2 → 1 → 4',
    exampleHanzi: '马',
    examplePinyin: 'mǎ',
    meaningEs: 'Caballo',
    tipForSpanishEs: 'En frases rápidas suele sonar simplemente muy grave y corto, sin subir del todo al final.',
  },
  {
    tone: 4,
    mark: 'à',
    nameEs: '4.º tono (Descendente firme)',
    nameZh: '第四声 · 去声',
    contour: '5 → 1',
    exampleHanzi: '骂',
    examplePinyin: 'mà',
    meaningEs: 'Regañar',
    tipForSpanishEs: 'Como un "¡no!" seco y cortante o una orden firme en español.',
  },
  {
    tone: 5,
    mark: 'a',
    nameEs: 'Tono neutro (Ligero y breve)',
    nameZh: '轻声',
    contour: 'suave',
    exampleHanzi: '吗',
    examplePinyin: 'ma',
    meaningEs: 'Partícula de pregunta',
    tipForSpanishEs: 'Muy corto y relajado, como una sílaba átona al final de una palabra.',
  },
];

export const TRICKY_SOUNDS_ES = [
  {
    group: 'b / p · d / t · g / k',
    titleEs: 'No son sonoridad: ¡es el AIRE!',
    explanationEs: 'En español distinguimos p/b por vibración. En chino, b/d/g son suaves SIN aire (como p/t/k suaves españolas) y p/t/k llevan una EXPLOSIÓN de aire. ¡Pon un papel delante de la boca: con p/t/k debe moverse!',
    examples: '爸 bà / 怕 pà · 大 dà / 他 tā · 哥 gē / 渴 kě',
  },
  {
    group: 'j / q / x',
    titleEs: 'Sonrisa plana + aire en q',
    explanationEs: 'j suena como una "y/ch" muy suave sonriendo; q es como una "ch" afilada con aire; x es una "sh" sonriente pegando el dorso de la lengua al paladar.',
    examples: '家 jiā · 钱 qián · 谢谢 xièxie',
  },
  {
    group: 'zh / ch / sh / r',
    titleEs: 'Lengua doblada hacia atrás (retroflejas)',
    explanationEs: 'Sube la punta de la lengua hacia el paladar duro (como preparando una "r" inglesa). No las confundas con z/c/s, que van con la lengua plana en los dientes.',
    examples: '中国 Zhōngguó · 吃 chī · 是 shì · 人 rén',
  },
  {
    group: 'z / c / s',
    titleEs: 'Lengua plana detrás de los dientes',
    explanationEs: 'z suena parecido a "dz" sin aire; c suena "ts" con MUCHO aire; s es nuestra "s" limpia.',
    examples: '再见 zàijiàn · 菜 cài · 三 sān',
  },
  {
    group: 'ü (v en teclado)',
    titleEs: 'Di "i" poniendo labios de "u"',
    explanationEs: 'Después de j/q/x/y se escribe "u" pero SIEMPRE se pronuncia "ü" (去 qù = chü4, 女 nǚ = nü3). En el teclado móvil escribe la letra "v" para sacarla.',
    examples: '去 qù · 鱼 yú · 女朋友 nǚpéngyou',
  },
  {
    group: 'Sandhi de 一 y 不',
    titleEs: 'Dos tonos que cambian solos',
    explanationEs: 'Delante de 4.º tono, 不 y 一 suben a 2.º tono (bú shì, yí gè). Delante de 1.º, 2.º o 3.º, 一 baja a 4.º tono (yì bēi, yì píng, yì wǎn).',
    examples: '不是 bú shì · 一个 yí gè · 一杯 yì bēi',
  },
];

export const MINIMAL_PAIR_SETS: MinimalPairSet[] = [
  {
    id: 'mp-tones-ma',
    titleEs: 'Tono 1 vs Tono 4 (Alto vs Seco)',
    focusEs: 'ā / à',
    tipEs: 'El 1.º se mantiene agudo y largo; el 4.º cae rápido y con fuerza.',
    pairs: [
      { aHanzi: '妈', aPinyin: 'mā', aEs: 'Mamá', bHanzi: '骂', bPinyin: 'mà', bEs: 'Regañar', noteEs: 'Clásico ejemplo de los tonos chinos.' },
      { aHanzi: '书', aPinyin: 'shū', aEs: 'Libro', bHanzi: '树', bPinyin: 'shù', bEs: 'Árbol', noteEs: 'Misma sílaba, tono 1 vs 4.' },
    ],
  },
  {
    id: 'mp-tones-23',
    titleEs: 'Tono 2 vs Tono 3 (El reto de todos)',
    focusEs: 'á / ǎ',
    tipEs: 'El 2.º sube con energía; el 3.º se hunde grave.',
    pairs: [
      { aHanzi: '买', aPinyin: 'mǎi', aEs: 'Comprar', bHanzi: '卖', bPinyin: 'mài', bEs: 'Vender', noteEs: '3.º (mǎi comprar) vs 4.º (mài vender).' },
      { aHanzi: '十', aPinyin: 'shí', aEs: 'Diez', bHanzi: '四', bPinyin: 'sì', bEs: 'Cuatro', noteEs: 'Dos números súper fáciles de confundir.' },
    ],
  },
  {
    id: 'mp-bp',
    titleEs: 'Sin aire vs Con aire (b/p)',
    focusEs: 'b / p',
    tipEs: 'Con p debe salir un soplo fuerte de aire; con b es suave.',
    pairs: [
      { aHanzi: '爸', aPinyin: 'bà', aEs: 'Papá', bHanzi: '怕', bPinyin: 'pà', bEs: 'Tener miedo', noteEs: 'Una sola explosión de aire cambia el significado.' },
      { aHanzi: '白', aPinyin: 'bái', aEs: 'Blanco', bHanzi: '排', bPinyin: 'pái', bEs: 'Fila', noteEs: 'Prueba con un papel delante.' },
    ],
  },
  {
    id: 'mp-dt',
    titleEs: 'Sin aire vs Con aire (d/t)',
    focusEs: 'd / t',
    tipEs: 'd suena suave como t española floja; t sopla fuerte.',
    pairs: [
      { aHanzi: '大', aPinyin: 'dà', aEs: 'Grande', bHanzi: '他', bPinyin: 'tā', bEs: 'Él', noteEs: 'Fíjate en la aspiración.' },
      { aHanzi: '读', aPinyin: 'dú', aEs: 'Leer', bHanzi: '图', bPinyin: 'tú', bEs: 'Mapa / dibujo', noteEs: 'Tono 2 en ambas.' },
    ],
  },
  {
    id: 'mp-gk',
    titleEs: 'Sin aire vs Con aire (g/k)',
    focusEs: 'g / k',
    tipEs: 'k lleva aire desde la garganta.',
    pairs: [
      { aHanzi: '哥', aPinyin: 'gē', aEs: 'Hermano mayor', bHanzi: '科', bPinyin: 'kē', bEs: 'Asignatura', noteEs: 'Ambos 1.er tono.' },
      { aHanzi: '狗', aPinyin: 'gǒu', aEs: 'Perro', bHanzi: '口', bPinyin: 'kǒu', bEs: 'Boca', noteEs: 'Ambos 3.er tono.' },
    ],
  },
  {
    id: 'mp-jqx',
    titleEs: 'Palatales (j / q / x)',
    focusEs: 'j / q / x',
    tipEs: 'j suave, q con mucho aire, x silbada sonriendo.',
    pairs: [
      { aHanzi: '鸡', aPinyin: 'jī', aEs: 'Pollo', bHanzi: '七', bPinyin: 'qī', bEs: 'Siete', noteEs: 'q lleva aire fuerte.' },
      { aHanzi: '西', aPinyin: 'xī', aEs: 'Oeste', bHanzi: '洗', bPinyin: 'xǐ', bEs: 'Lavar', noteEs: '1.º vs 3.º tono.' },
    ],
  },
  {
    id: 'mp-zcs',
    titleEs: 'Retroflejas vs Dentales (sh/s · zh/z)',
    focusEs: 'zh/sh vs z/s',
    tipEs: 'En sh/zh dobla la lengua atrás; en s/z mantenla plana.',
    pairs: [
      { aHanzi: '是', aPinyin: 'shì', aEs: 'Ser', bHanzi: '四', bPinyin: 'sì', bEs: 'Cuatro', noteEs: 'Contraste imprescindible en HSK 0.' },
      { aHanzi: '知道', aPinyin: 'zhīdào', aEs: 'Saber', bHanzi: '早', bPinyin: 'zǎo', bEs: 'Temprano', noteEs: 'Escucha la lengua atrás en zh.' },
    ],
  },
  {
    id: 'mp-uv',
    titleEs: 'Vocal u vs vocal ü',
    focusEs: 'u / ü',
    tipEs: 'Pon boca de beso (u) pero intenta decir "i".',
    pairs: [
      { aHanzi: '路', aPinyin: 'lù', aEs: 'Calle / camino', bHanzi: '绿', bPinyin: 'lǜ', bEs: 'Verde', noteEs: 'En el móvil se escribe lv.' },
      { aHanzi: '去', aPinyin: 'qù', aEs: 'Ir', bHanzi: '住', bPinyin: 'zhù', bEs: 'Vivir', noteEs: 'Después de q la u SIEMPRE es ü.' },
    ],
  },
];
