import type { HskLevel } from '../types/curriculum';

export interface SkillQuestion {
  id: string;
  promptEs: string;
  options: string[];
  correctIndex: number;
  explanationEs: string;
}

export interface ListeningSkillExam {
  id: string;
  level: HskLevel;
  titleEs: string;
  titleZh: string;
  scenarioEs: string;
  audioScriptHanzi: string;
  audioScriptPinyin: string;
  questions: SkillQuestion[];
}

export interface SpeakingSkillTask {
  id: string;
  promptEs: string;
  targetHanzi: string;
  targetPinyin: string;
  phoneticTipEs: string;
}

export interface SpeakingSkillExam {
  id: string;
  level: HskLevel;
  titleEs: string;
  titleZh: string;
  scenarioEs: string;
  tasks: SpeakingSkillTask[];
}

export interface WritingWordBlock {
  hanzi: string;
  pinyin: string;
  es: string;
}

export interface WritingSkillExam {
  id: string;
  level: HskLevel;
  titleEs: string;
  titleZh: string;
  scenarioEs: string;
  promptEs: string;
  minChars: number;
  targetHints: string[];
  targetHintsPinyin: string[];
  starterTemplateEs: string;
  wordBlocks: WritingWordBlock[];
  sampleAnswerHanzi: string;
  sampleAnswerPinyin: string;
  checklistEs: string[];
}

export interface ReadingSkillExam {
  id: string;
  level: HskLevel;
  titleEs: string;
  titleZh: string;
  genreEs: string;
  passageHanzi: string;
  passagePinyin: string;
  questions: SkillQuestion[];
}

export const LISTENING_EXAMS: ListeningSkillExam[] = [
  // HSK0 (2)
  {
    id: 'clst-0-1',
    level: 'HSK0',
    titleEs: 'Presentación en clase',
    titleZh: '课堂自我介绍',
    scenarioEs: 'Escucha a un alumno presentarse y responde 3 preguntas.',
    audioScriptHanzi: '你好！我叫大卫，我是西班牙人。我今年三十岁，住在马德里。很高兴认识你！',
    audioScriptPinyin: 'Nǐ hǎo! Wǒ jiào Dàwèi, wǒ shì Xībānyárén. Wǒ jīnnián sānshí suì, zhù zài Mǎdélǐ. Hěn gāoxìng rènshi nǐ!',
    questions: [
      { id: 'clst-0-1-q1', promptEs: '¿Cómo se llama?', options: ['Lin', 'David (大卫)', 'Ana', 'Wang'], correctIndex: 1, explanationEs: 'Dice 我叫大卫.' },
      { id: 'clst-0-1-q2', promptEs: '¿De dónde es?', options: ['De China', 'De Francia', 'De España', 'De Italia'], correctIndex: 2, explanationEs: '我是西班牙人.' },
      { id: 'clst-0-1-q3', promptEs: '¿Cuántos años tiene?', options: ['20', '25', '30', '40'], correctIndex: 2, explanationEs: '三十岁 = 30 años.' },
    ],
  },
  {
    id: 'clst-0-2',
    level: 'HSK0',
    titleEs: 'Pidiendo bebidas',
    titleZh: '咖啡馆点单',
    scenarioEs: 'Escucha un pedido real de café y té.',
    audioScriptHanzi: '你好，我要一杯冰咖啡和两杯热茶。一共五十块钱，谢谢！',
    audioScriptPinyin: 'Nǐ hǎo, wǒ yào yì bēi bīng kāfēi hé liǎng bēi rè chá. Yígòng wǔshí kuài qián, xièxie!',
    questions: [
      { id: 'clst-0-2-q1', promptEs: '¿Cómo quiere el café?', options: ['Caliente', 'Con hielo', 'Con leche', 'No pide café'], correctIndex: 1, explanationEs: '冰咖啡 = café helado.' },
      { id: 'clst-0-2-q2', promptEs: '¿Cuántos tés pide?', options: ['Uno', 'Dos', 'Tres', 'Ninguno'], correctIndex: 1, explanationEs: '两杯热茶 = dos tés calientes.' },
      { id: 'clst-0-2-q3', promptEs: '¿Cuál es el total?', options: ['15 yuanes', '30 yuanes', '50 yuanes', '60 yuanes'], correctIndex: 2, explanationEs: '一共五十块.' },
    ],
  },
  // HSK1 (2)
  {
    id: 'clst-1-1',
    level: 'HSK1',
    titleEs: 'Rutina de entre semana',
    titleZh: '日常作息',
    scenarioEs: 'Escucha los horarios de Xiaomei.',
    audioScriptHanzi: '我每天七点半起床，坐地铁去公司。晚上我在家做饭，十一点睡觉。',
    audioScriptPinyin: 'Wǒ měitiān qī diǎn bàn qǐchuáng, zuò dìtiě qù gōngsī. Wǎnshang wǒ zài jiā zuòfàn, shíyī diǎn shuìjiào.',
    questions: [
      { id: 'clst-1-1-q1', promptEs: '¿A qué hora se levanta?', options: ['7:00', '7:30', '8:00', '8:30'], correctIndex: 1, explanationEs: '七点半 = 7:30.' },
      { id: 'clst-1-1-q2', promptEs: '¿Cómo va al trabajo?', options: ['En taxi', 'En bici', 'En metro', 'Andando'], correctIndex: 2, explanationEs: '坐地铁去公司.' },
      { id: 'clst-1-1-q3', promptEs: '¿Qué hace por la noche en casa?', options: ['Estudia', 'Cocina', 'Ve cine', 'Corre'], correctIndex: 1, explanationEs: '在家做饭.' },
    ],
  },
  {
    id: 'clst-1-2',
    level: 'HSK1',
    titleEs: 'En el restaurante',
    titleZh: '在饭馆点菜',
    scenarioEs: 'Escucha un pedido con restricciones de picante.',
    audioScriptHanzi: '服务员，我要一碗牛肉面条，不要辣，还要一盘饺子。可以用支付宝付款吗？',
    audioScriptPinyin: 'Fúwùyuán, wǒ yào yì wǎn niúròu miàntiáo, bú yào là, hái yào yì pán jiǎozi. Kěyǐ yòng Zhīfùbǎo fùkuǎn ma?',
    questions: [
      { id: 'clst-1-2-q1', promptEs: '¿Cómo quiere los fideos?', options: ['Muy picantes', 'Sin picante', 'Fríos', 'Con azúcar'], correctIndex: 1, explanationEs: '不要辣 = sin picante.' },
      { id: 'clst-1-2-q2', promptEs: '¿Qué pide además?', options: ['Arroz', 'Un plato de jiaozi', 'Café', 'Sopa'], correctIndex: 1, explanationEs: '一盘饺子.' },
      { id: 'clst-1-2-q3', promptEs: '¿Cómo pregunta si puede pagar?', options: ['Tarjeta', 'Efectivo', 'Alipay', 'WeChat'], correctIndex: 2, explanationEs: '支付宝 = Alipay.' },
    ],
  },
  // HSK2 (2)
  {
    id: 'clst-2-1',
    level: 'HSK2',
    titleEs: 'Viaje en tren bala',
    titleZh: '坐高铁去上海',
    scenarioEs: 'Escucha la anécdota de viaje a Shanghái.',
    audioScriptHanzi: '上周末我坐高铁去了上海，只要四个小时，比飞机方便多了。天气有点冷，但是我吃过好吃的火锅。',
    audioScriptPinyin: 'Shàng zhōumò wǒ zuò gāotiě qù le Shànghǎi, zhǐ yào sì gè xiǎoshí, bǐ fēijī fāngbiàn duō le. Tiānqì yǒudiǎn lěng, dànshì wǒ chī guo hǎochī de huǒguō.',
    questions: [
      { id: 'clst-2-1-q1', promptEs: '¿Cuánto duró el viaje en 高铁?', options: ['2 horas', '3 horas', '4 horas', '5 horas'], correctIndex: 2, explanationEs: '四个小时.' },
      { id: 'clst-2-1-q2', promptEs: '¿Qué tiempo hacía?', options: ['Muy caluroso', 'Un poco frío', 'Nevaba mucho', 'Hacía viento'], correctIndex: 1, explanationEs: '天气有点冷.' },
      { id: 'clst-2-1-q3', promptEs: '¿Qué comió?', options: ['Pato', 'Hotpot', 'Pizza', 'Sushi'], correctIndex: 1, explanationEs: '火锅 = hotpot.' },
    ],
  },
  {
    id: 'clst-2-2',
    level: 'HSK2',
    titleEs: 'Consejo del médico',
    titleZh: '看医生听建议',
    scenarioEs: 'Escucha las instrucciones médicas.',
    audioScriptHanzi: '你发烧三十八度，感冒了。这个药一天吃三次，回家多休息，多喝热水，别太累了。',
    audioScriptPinyin: 'Nǐ fāshāo sānshíbā dù, gǎnmào le. Zhège yào yì tiān chī sān cì, huíjiā duō xiūxi, duō hē rèshuǐ, bié tài lèi le.',
    questions: [
      { id: 'clst-2-2-q1', promptEs: '¿Qué temperatura tiene?', options: ['36°C', '37°C', '38°C', '39°C'], correctIndex: 2, explanationEs: '三十八度.' },
      { id: 'clst-2-2-q2', promptEs: '¿Cuántas veces al día toma la medicina?', options: ['1 vez', '2 veces', '3 veces', '4 veces'], correctIndex: 2, explanationEs: '一天吃三次.' },
      { id: 'clst-2-2-q3', promptEs: '¿Qué bebida recomienda?', options: ['Agua helada', 'Agua caliente', 'Café', 'Zumo'], correctIndex: 1, explanationEs: '多喝热水.' },
    ],
  },
  // HSK3 (2)
  {
    id: 'clst-3-1',
    level: 'HSK3',
    titleEs: 'Devolución de paquete',
    titleZh: '快递与退货',
    scenarioEs: 'Escucha una conversación sobre compras online.',
    audioScriptHanzi: '我的快递今天到了，外套质量非常好，可是尺码有点小。我联系了客服，决定换大一号的，不用退货。',
    audioScriptPinyin: 'Wǒ de kuàidì jīntiān dào le, wàitào zhìliàng fēicháng hǎo, kěshì chǐcùn yǒudiǎn xiǎo. Wǒ liánxì le kèfú, juédìng huàn dà yí hào de, bú yòng tuìhuò.',
    questions: [
      { id: 'clst-3-1-q1', promptEs: '¿Qué opina de la calidad?', options: ['Muy mala', 'Muy buena', 'Regular', 'No dice'], correctIndex: 1, explanationEs: '质量非常好.' },
      { id: 'clst-3-1-q2', promptEs: '¿Qué problema tiene?', options: ['El color', 'Llegó rota', 'La talla es pequeña', 'Llegó tarde'], correctIndex: 2, explanationEs: '尺码有点小.' },
      { id: 'clst-3-1-q3', promptEs: '¿Qué decide hacer?', options: ['Devolverla', 'Cambiar por una talla mayor', 'Tirarla', 'Venderla'], correctIndex: 1, explanationEs: '换大一号的.' },
    ],
  },
  {
    id: 'clst-3-2',
    level: 'HSK3',
    titleEs: 'Opinión sobre aprender chino',
    titleZh: '学中文的心得',
    scenarioEs: 'Escucha el balance de aprendizaje de un estudiante.',
    audioScriptHanzi: '虽然声调和汉字开始很难，但是我每天坚持学习十五分钟。现在我的同事说我说中文说得越来越清楚了！',
    audioScriptPinyin: 'Suīrán shēngdiào hé hànzì kāishǐ hěn nán, dànshì wǒ měitiān jiānchí xuéxí shíwǔ fēnzhōng. Xiànzài wǒ de tóngshì shuō wǒ shuō Zhōngwén shuō de yuèláiyuè qīngchu le!',
    questions: [
      { id: 'clst-3-2-q1', promptEs: '¿Cuántos minutos estudia cada día?', options: ['5 min', '10 min', '15 min', '60 min'], correctIndex: 2, explanationEs: '十五分钟.' },
      { id: 'clst-3-2-q2', promptEs: '¿Quién nota su mejora?', options: ['Su médico', 'Sus compañeros', 'El taxista', 'Su casero'], correctIndex: 1, explanationEs: '我的同事.' },
      { id: 'clst-3-2-q3', promptEs: '¿Cómo habla ahora según ellos?', options: ['Más claro', 'Más bajo', 'Más despacio', 'Con miedo'], correctIndex: 0, explanationEs: '越来越清楚了.' },
    ],
  },
];

export const SPEAKING_EXAMS: SpeakingSkillExam[] = [
  // HSK0 (2)
  {
    id: 'cspk-0-1',
    level: 'HSK0',
    titleEs: 'Saludos y presentación',
    titleZh: '问候与自我介绍',
    scenarioEs: 'Pronuncia 3 frases esenciales de primer encuentro.',
    tasks: [
      { id: 'cspk-0-1-t1', promptEs: 'Saluda y di tu nombre.', targetHanzi: '你好，我叫大卫。', targetPinyin: 'Nǐ hǎo, wǒ jiào Dàwèi.', phoneticTipEs: '你好 suena ní hǎo.' },
      { id: 'cspk-0-1-t2', promptEs: 'Di que eres español.', targetHanzi: '我是西班牙人。', targetPinyin: 'Wǒ shì Xībānyárén.', phoneticTipEs: 'x suena suave sonriendo.' },
      { id: 'cspk-0-1-t3', promptEs: 'Da las gracias y despídete.', targetHanzi: '谢谢，不客气，再见！', targetPinyin: 'Xièxie, bú kèqi, zàijiàn!', phoneticTipEs: '不 delante de 4.º tono sube a bú.' },
    ],
  },
  {
    id: 'cspk-0-2',
    level: 'HSK0',
    titleEs: 'Pedir café y preguntar precio',
    titleZh: '点咖啡与问价',
    scenarioEs: 'Practica 3 frases de cafetería.',
    tasks: [
      { id: 'cspk-0-2-t1', promptEs: 'Pide un café helado.', targetHanzi: '我要一杯冰咖啡。', targetPinyin: 'Wǒ yào yì bēi bīng kāfēi.', phoneticTipEs: '一 delante de 1.º tono baja a yì.' },
      { id: 'cspk-0-2-t2', promptEs: 'Pregunta el precio.', targetHanzi: '请问，这个多少钱？', targetPinyin: 'Qǐngwèn, zhège duōshao qián?', phoneticTipEs: '请问 lleva aire en q.' },
      { id: 'cspk-0-2-t3', promptEs: 'Di que no tienes perro.', targetHanzi: '我没有狗，我有猫。', targetPinyin: 'Wǒ méiyǒu gǒu, wǒ yǒu māo.', phoneticTipEs: 'Nunca digas 不有.' },
    ],
  },
  // HSK1 (2)
  {
    id: 'cspk-1-1',
    level: 'HSK1',
    titleEs: 'Rutina diaria con orden STPVO',
    titleZh: '日常作息表达',
    scenarioEs: 'Mantén tiempo y lugar antes del verbo.',
    tasks: [
      { id: 'cspk-1-1-t1', promptEs: 'Di a qué hora te levantas.', targetHanzi: '我每天七点半起床。', targetPinyin: 'Wǒ měitiān qī diǎn bàn qǐchuáng.', phoneticTipEs: '起 tiene 3.er tono claro.' },
      { id: 'cspk-1-1-t2', promptEs: 'Di que estudias chino en casa.', targetHanzi: '晚上我在家学习中文。', targetPinyin: 'Wǎnshang wǒ zài jiā xuéxí Zhōngwén.', phoneticTipEs: '在家 antes de 学习.' },
      { id: 'cspk-1-1-t3', promptEs: 'Pide fideos sin picante.', targetHanzi: '我要一碗面条，不要辣。', targetPinyin: 'Wǒ yào yì wǎn miàntiáo, bú yào là.', phoneticTipEs: '碗 = bol.' },
    ],
  },
  {
    id: 'cspk-1-2',
    level: 'HSK1',
    titleEs: 'Pagos, metro y compras',
    titleZh: '付款问路购物',
    scenarioEs: 'Frases de supervivencia urbana en China.',
    tasks: [
      { id: 'cspk-1-2-t1', promptEs: 'Pregunta si puedes pagar con WeChat.', targetHanzi: '可以用微信付款吗？', targetPinyin: 'Kěyǐ yòng Wēixìn fùkuǎn ma?', phoneticTipEs: '可以 suena kéyǐ.' },
      { id: 'cspk-1-2-t2', promptEs: 'Pregunta si el metro está cerca.', targetHanzi: '地铁站离这里很近吗？', targetPinyin: 'Dìtiězhàn lí zhèlǐ hěn jìn ma?', phoneticTipEs: '离 une dos lugares.' },
      { id: 'cspk-1-2-t3', promptEs: 'Pide probarte una prenda.', targetHanzi: '这件衣服我可以试一下吗？', targetPinyin: 'Zhè jiàn yīfu wǒ kěyǐ shì yíxià ma?', phoneticTipEs: '一下 = yíxià.' },
    ],
  },
  // HSK2 (2)
  {
    id: 'cspk-2-1',
    level: 'HSK2',
    titleEs: 'Pasado y experiencias',
    titleZh: '过去经历口语',
    scenarioEs: 'Contrasta 了, 没 y 过 en voz alta.',
    tasks: [
      { id: 'cspk-2-1-t1', promptEs: 'Di que ayer no fuiste a la oficina.', targetHanzi: '昨天我没去公司。', targetPinyin: 'Zuótiān wǒ méi qù gōngsī.', phoneticTipEs: 'Sin 了 detrás de 没去.' },
      { id: 'cspk-2-1-t2', promptEs: 'Di que has estado en China dos veces.', targetHanzi: '我去过两次中国。', targetPinyin: 'Wǒ qù guo liǎng cì Zhōngguó.', phoneticTipEs: '过 siempre tono neutro.' },
      { id: 'cspk-2-1-t3', promptEs: 'Compara el metro y el taxi.', targetHanzi: '地铁比出租车方便多了。', targetPinyin: 'Dìtiě bǐ chūzūchē fāngbiàn duō le.', phoneticTipEs: 'No añadas 很.' },
    ],
  },
  {
    id: 'cspk-2-2',
    level: 'HSK2',
    titleEs: 'Salud, clima y viajes',
    titleZh: '健康天气旅行',
    scenarioEs: 'Conversaciones reales en viajes.',
    tasks: [
      { id: 'cspk-2-2-t1', promptEs: 'Describe dolor de cabeza y fiebre.', targetHanzi: '医生，我头疼，有点发烧。', targetPinyin: 'Yīshēng, wǒ tóuténg, yǒudiǎn fāshāo.', phoneticTipEs: '发烧 = dos primeros tonos.' },
      { id: 'cspk-2-2-t2', promptEs: 'Di que mañana puede llover.', targetHanzi: '明天可能会下雨，带雨伞吧。', targetPinyin: 'Míngtiān kěnéng huì xiàyǔ, dài yǔsǎn ba.', phoneticTipEs: 'Cuida ü en 雨.' },
      { id: 'cspk-2-2-t3', promptEs: 'Habla de tu progreso.', targetHanzi: '我的中文越来越好，加油！', targetPinyin: 'Wǒ de Zhōngwén yuèláiyuè hǎo, jiāyóu!', phoneticTipEs: '越来越 = 4-2-4.' },
    ],
  },
  // HSK3 (2)
  {
    id: 'cspk-3-1',
    level: 'HSK3',
    titleEs: 'Estructuras 得, 把 y 被',
    titleZh: '高级核心句型',
    scenarioEs: 'Demuestra precisión sintáctica.',
    tasks: [
      { id: 'cspk-3-1-t1', promptEs: 'Elogia con complemento de grado.', targetHanzi: '你说中文说得很流利。', targetPinyin: 'Nǐ shuō Zhōngwén shuō de hěn liúlì.', phoneticTipEs: '得 ligero entre verbo y adjetivo.' },
      { id: 'cspk-3-1-t2', promptEs: 'Pide cerrar la puerta con 把.', targetHanzi: '请把门关上，空调打开。', targetPinyin: 'Qǐng bǎ mén guānshàng, kōngtiáo dǎkāi.', phoneticTipEs: 'Resultado obligatorio.' },
      { id: 'cspk-3-1-t3', promptEs: 'Cuenta un imprevisto con 被.', targetHanzi: '桌上的蛋糕被猫吃了。', targetPinyin: 'Zhuōshang de dàngāo bèi māo chī le.', phoneticTipEs: '被 en 4.º tono firme.' },
    ],
  },
  {
    id: 'cspk-3-2',
    level: 'HSK3',
    titleEs: 'Opiniones y Año Nuevo',
    titleZh: '观点与春节祝福',
    scenarioEs: 'Habla con naturalidad cultural.',
    tasks: [
      { id: 'cspk-3-2-t1', promptEs: 'Da tu opinión con 虽然……但是……', targetHanzi: '虽然汉字很难，但是很有趣。', targetPinyin: 'Suīrán hànzì hěn nán, dànshì hěn yǒuqù.', phoneticTipEs: 'Ambos conectores en pareja.' },
      { id: 'cspk-3-2-t2', promptEs: 'Describe un barrio con 又……又……', targetHanzi: '这个小区又安静又方便。', targetPinyin: 'Zhège xiǎoqū yòu ānjìng yòu fāngbiàn.', phoneticTipEs: 'Ritmo parejo.' },
      { id: 'cspk-3-2-t3', promptEs: 'Felicita el Año Nuevo Chino.', targetHanzi: '新年快乐，祝你身体健康！', targetPinyin: 'Xīnnián kuàilè, zhù nǐ shēntǐ jiànkāng!', phoneticTipEs: '身体 = 1+3.' },
    ],
  },
];

export const WRITING_EXAMS: WritingSkillExam[] = [
  // HSK0 (2)
  {
    id: 'cwrt-0-1',
    level: 'HSK0',
    titleEs: 'Tarjeta de presentación',
    titleZh: '自我介绍小卡片',
    scenarioEs: 'Te acabas de unir a un grupo de intercambio en WeChat.',
    promptEs: 'Saluda, di tu nombre, nacionalidad y cuánta gente hay en tu familia.',
    minChars: 10,
    targetHints: ['你好', '我叫', '西班牙', '家'],
    targetHintsPinyin: ['nǐ hǎo', 'wǒ jiào', 'Xībānyá', 'jiā'],
    starterTemplateEs: 'Saludo: nǐ hǎo! · Nombre: wǒ jiào [tu nombre]. · País: wǒ shì Xībānyárén. · Familia: wǒ jiā yǒu [n.º] kǒu rén.',
    wordBlocks: [
      { hanzi: '你好！', pinyin: 'nǐ hǎo!', es: '¡Hola!' },
      { hanzi: '我叫', pinyin: 'wǒ jiào', es: 'Me llamo' },
      { hanzi: '大卫', pinyin: 'Dàwèi', es: 'David' },
      { hanzi: '我是', pinyin: 'wǒ shì', es: 'Yo soy' },
      { hanzi: '西班牙人。', pinyin: 'Xībānyárén.', es: 'español/a.' },
      { hanzi: '我家', pinyin: 'wǒ jiā', es: 'Mi familia' },
      { hanzi: '有', pinyin: 'yǒu', es: 'tiene' },
      { hanzi: '三口人。', pinyin: 'sān kǒu rén.', es: '3 personas.' },
      { hanzi: '两口人。', pinyin: 'liǎng kǒu rén.', es: '2 personas.' },
      { hanzi: '很高兴认识你！', pinyin: 'hěn gāoxìng rènshi nǐ!', es: '¡Mucho gusto!' },
    ],
    sampleAnswerHanzi: '你好！我叫大卫，我是西班牙人。我家有三口人，很高兴认识你！',
    sampleAnswerPinyin: 'Nǐ hǎo! Wǒ jiào Dàwèi, wǒ shì Xībānyárén. Wǒ jiā yǒu sān kǒu rén, hěn gāoxìng rènshi nǐ!',
    checklistEs: ['Incluiste saludo (你好 / nǐ hǎo)', 'Usaste 我叫 / wǒ jiào para tu nombre', 'Dijiste 西班牙人 / Xībānyárén', 'Mencionaste 家 / jiā (familia)'],
  },
  {
    id: 'cwrt-0-2',
    level: 'HSK0',
    titleEs: 'Mensaje para quedar a tomar café',
    titleZh: '约咖啡微信消息',
    scenarioEs: 'Escribes a un amigo chino para quedar mañana.',
    promptEs: 'Pregunta si tiene tiempo mañana, propón hora y qué beber.',
    minChars: 10,
    targetHints: ['明天', '时间', '咖啡', '茶'],
    targetHintsPinyin: ['míngtiān', 'shíjiān', 'kāfēi', 'chá'],
    starterTemplateEs: 'nǐ hǎo! nǐ míngtiān [hora] yǒu shíjiān ma? wǒmen yìqǐ hē kāfēi huòzhě chá ba!',
    wordBlocks: [
      { hanzi: '你好！', pinyin: 'nǐ hǎo!', es: '¡Hola!' },
      { hanzi: '你明天', pinyin: 'nǐ míngtiān', es: '¿tú mañana' },
      { hanzi: '下午三点', pinyin: 'xiàwǔ sān diǎn', es: '3 de la tarde' },
      { hanzi: '上午十点', pinyin: 'shàngwǔ shí diǎn', es: '10 de la mañana' },
      { hanzi: '有时间吗？', pinyin: 'yǒu shíjiān ma?', es: 'tienes tiempo?' },
      { hanzi: '我们', pinyin: 'wǒmen', es: 'nosotros' },
      { hanzi: '一起', pinyin: 'yìqǐ', es: 'juntos' },
      { hanzi: '喝咖啡', pinyin: 'hē kāfēi', es: 'tomar café' },
      { hanzi: '或者', pinyin: 'huòzhě', es: 'o' },
      { hanzi: '喝茶吧！', pinyin: 'hē chá ba!', es: 'tomar té!' },
    ],
    sampleAnswerHanzi: '你好！你明天下午三点有时间吗？我们一起喝咖啡或者茶吧！',
    sampleAnswerPinyin: 'Nǐ hǎo! Nǐ míngtiān xiàwǔ sān diǎn yǒu shíjiān ma? Wǒmen yìqǐ hē kāfēi huòzhě chá ba!',
    checklistEs: ['Indicaste día y hora (明天 / míngtiān)', 'Usaste 有时间吗 / yǒu shíjiān ma', 'Propusiste bebida (咖啡 / 茶)'],
  },
  // HSK1 (2)
  {
    id: 'cwrt-1-1',
    level: 'HSK1',
    titleEs: 'Mi rutina diaria',
    titleZh: '我的一天',
    scenarioEs: 'Describe tu día desde la mañana hasta dormir.',
    promptEs: 'Usa el orden S + Tiempo + Lugar + Verbo y al menos 2 horas exactas.',
    minChars: 20,
    targetHints: ['起床', '在家', '工作', '学习'],
    targetHintsPinyin: ['qǐchuáng', 'zài jiā', 'gōngzuò', 'xuéxí'],
    starterTemplateEs: 'wǒ měitiān [hora] qǐchuáng. shàngwǔ wǒ zài gōngsī gōngzuò, wǎnshang zài jiā xuéxí Zhōngwén.',
    wordBlocks: [
      { hanzi: '我每天', pinyin: 'wǒ měitiān', es: 'yo cada día' },
      { hanzi: '七点半', pinyin: 'qī diǎn bàn', es: '7:30' },
      { hanzi: '起床。', pinyin: 'qǐchuáng.', es: 'me levanto.' },
      { hanzi: '上午', pinyin: 'shàngwǔ', es: 'por la mañana' },
      { hanzi: '我在公司', pinyin: 'wǒ zài gōngsī', es: 'en la oficina' },
      { hanzi: '工作，', pinyin: 'gōngzuò,', es: 'trabajo,' },
      { hanzi: '晚上', pinyin: 'wǎnshang', es: 'por la noche' },
      { hanzi: '在家', pinyin: 'zài jiā', es: 'en casa' },
      { hanzi: '做饭和', pinyin: 'zuòfàn hé', es: 'cocino y' },
      { hanzi: '学习中文，', pinyin: 'xuéxí Zhōngwén,', es: 'estudio chino,' },
      { hanzi: '十一点睡觉。', pinyin: 'shíyī diǎn shuìjiào.', es: 'duermo a las 11.' },
    ],
    sampleAnswerHanzi: '我每天七点半起床。上午我在公司工作，晚上在家做饭和学习中文，十一点睡觉。',
    sampleAnswerPinyin: 'Wǒ měitiān qī diǎn bàn qǐchuáng. Shàngwǔ wǒ zài gōngsī gōngzuò, wǎnshang zài jiā zuòfàn hé xuéxí Zhōngwén, shíyī diǎn shuìjiào.',
    checklistEs: ['Tiempo antes del verbo', 'Lugar (在家 / 在公司) antes del verbo', 'Al menos 2 horas indicadas'],
  },
  {
    id: 'cwrt-1-2',
    level: 'HSK1',
    titleEs: 'Pedido de restaurante y pago',
    titleZh: '餐厅点菜短文',
    scenarioEs: 'Cuenta qué pides en un restaurante chino y cómo pagas.',
    promptEs: 'Menciona platos, picante (不要辣) y WeChat o Alipay.',
    minChars: 20,
    targetHints: ['面条', '饺子', '辣', '微信'],
    targetHintsPinyin: ['miàntiáo', 'jiǎozi', 'là', 'Wēixìn'],
    starterTemplateEs: 'jīntiān wǒ qù fànguǎn chīfàn. wǒ diǎn le miàntiáo hé jiǎozi, bú yào là. wǒ yòng Wēixìn fùkuǎn.',
    wordBlocks: [
      { hanzi: '今天', pinyin: 'jīntiān', es: 'hoy' },
      { hanzi: '我和朋友', pinyin: 'wǒ hé péngyou', es: 'con mi amigo' },
      { hanzi: '去饭馆吃饭。', pinyin: 'qù fànguǎn chīfàn.', es: 'fui al restaurante.' },
      { hanzi: '我点了', pinyin: 'wǒ diǎn le', es: 'pedí' },
      { hanzi: '一碗面条', pinyin: 'yì wǎn miàntiáo', es: 'un bol de fideos' },
      { hanzi: '和一盘饺子，', pinyin: 'hé yì pán jiǎozi,', es: 'y un plato de jiaozi,' },
      { hanzi: '不要辣。', pinyin: 'bú yào là.', es: 'sin picante.' },
      { hanzi: '最后', pinyin: 'zuìhòu', es: 'al final' },
      { hanzi: '我用微信付款，', pinyin: 'wǒ yòng Wēixìn fùkuǎn,', es: 'pago con WeChat,' },
      { hanzi: '非常方便！', pinyin: 'fēicháng fāngbiàn!', es: '¡muy cómodo!' },
    ],
    sampleAnswerHanzi: '今天我和朋友去饭馆吃饭。我点了一碗面条和一盘饺子，不要辣。最后我用微信付款，非常方便！',
    sampleAnswerPinyin: 'Jīntiān wǒ hé péngyou qù fànguǎn chīfàn. Wǒ diǎn le yì wǎn miàntiáo hé yì pán jiǎozi, bú yào là. Zuìhòu wǒ yòng Wēixìn fùkuǎn, fēicháng fāngbiàn!',
    checklistEs: ['Usaste clasificadores (碗/盘/杯)', 'Mencionaste picante (辣 / là)', 'Usaste 用 / yòng para pagar'],
  },
  // HSK2 (2)
  {
    id: 'cwrt-2-1',
    level: 'HSK2',
    titleEs: 'Relato de un viaje pasado',
    titleZh: '难忘的旅行',
    scenarioEs: 'Escribe un mensaje contando una escapada reciente.',
    promptEs: 'Usa 了, 过 y una comparación con 比 sin poner 很.',
    minChars: 24,
    targetHints: ['去了', '吃过', '比', '小时'],
    targetHintsPinyin: ['qù le', 'chī guo', 'bǐ', 'xiǎoshí'],
    starterTemplateEs: 'shàng gè yuè wǒ zuò gāotiě qù le Běijīng, yígòng sì gè xiǎoshí, bǐ fēijī fāngbiàn duō le. wǒ chī guo kǎoyā.',
    wordBlocks: [
      { hanzi: '上个月', pinyin: 'shàng gè yuè', es: 'el mes pasado' },
      { hanzi: '我坐高铁', pinyin: 'wǒ zuò gāotiě', es: 'fui en tren bala' },
      { hanzi: '去了北京，', pinyin: 'qù le Běijīng,', es: 'a Pekín,' },
      { hanzi: '一共四个小时，', pinyin: 'yígòng sì gè xiǎoshí,', es: 'en total 4 horas,' },
      { hanzi: '比飞机', pinyin: 'bǐ fēijī', es: 'que el avión' },
      { hanzi: '方便多了。', pinyin: 'fāngbiàn duō le.', es: 'mucho más cómodo.' },
      { hanzi: '我去过长城，', pinyin: 'wǒ qù guo Chángchéng,', es: 'estuve en la Gran Muralla,' },
      { hanzi: '还吃过', pinyin: 'hái chī guo', es: 'también probé' },
      { hanzi: '北京烤鸭，', pinyin: 'Běijīng kǎoyā,', es: 'pato laqueado,' },
      { hanzi: '非常好吃！', pinyin: 'fēicháng hǎochī!', es: '¡delicioso!' },
    ],
    sampleAnswerHanzi: '上个月我坐高铁去了北京，一共四个小时，比飞机方便多了。我去过长城，还吃过北京烤鸭，非常好吃！',
    sampleAnswerPinyin: 'Shàng gè yuè wǒ zuò gāotiě qù le Běijīng, yígòng sì gè xiǎoshí, bǐ fēijī fāngbiàn duō le. Wǒ qù guo Chángchéng, hái chī guo Běijīng kǎoyā, fēicháng hǎochī!',
    checklistEs: ['Usaste 了 y 过 correctamente', 'Comparación con 比 sin 很', 'Incluiste duración con 小时'],
  },
  {
    id: 'cwrt-2-2',
    level: 'HSK2',
    titleEs: 'Mensaje de salud a un amigo',
    titleZh: '关心生病的朋友',
    scenarioEs: 'Tu amigo está resfriado y le escribes para cuidarlo.',
    promptEs: 'Pregunta síntomas y dale consejos con 应该, 别 y 多喝热水.',
    minChars: 24,
    targetHints: ['感冒', '应该', '热水', '别'],
    targetHintsPinyin: ['gǎnmào', 'yīnggāi', 'rèshuǐ', 'bié'],
    starterTemplateEs: 'tīngshuō nǐ gǎnmào le! nǐ yīnggāi duō xiūxi, duō hē rèshuǐ, bié tài lèi le.',
    wordBlocks: [
      { hanzi: '听说你', pinyin: 'tīngshuō nǐ', es: 'oí que tú' },
      { hanzi: '感冒了，', pinyin: 'gǎnmào le,', es: 'estás resfriado,' },
      { hanzi: '现在好一点了吗？', pinyin: 'xiànzài hǎo yìdiǎn le ma?', es: '¿estás mejor?' },
      { hanzi: '你应该', pinyin: 'nǐ yīnggāi', es: 'deberías' },
      { hanzi: '多休息、', pinyin: 'duō xiūxi,', es: 'descansar más,' },
      { hanzi: '多喝热水，', pinyin: 'duō hē rèshuǐ,', es: 'beber agua caliente,' },
      { hanzi: '记得吃药，', pinyin: 'jìde chī yào,', es: 'recuerda la medicina,' },
      { hanzi: '别太累了！', pinyin: 'bié tài lèi le!', es: '¡no te canses mucho!' },
      { hanzi: '祝你早日康复。', pinyin: 'zhù nǐ zǎorì kāngfù.', es: '¡mejórate pronto!' },
    ],
    sampleAnswerHanzi: '听说你感冒了，现在好一点儿了吗？你应该多休息、多喝热水，记得吃药，别太累了！祝你早日康复。',
    sampleAnswerPinyin: 'Tīngshuō nǐ gǎnmào le, xiànzài hǎo yìdiǎnr le ma? Nǐ yīnggāi duō xiūxi, duō hē rèshuǐ, jìde chī yào, bié tài lèi le! Zhù nǐ zǎorì kāngfù.',
    checklistEs: ['Usaste 应该 para aconsejar', 'Usaste 别 para cuidar', 'Incluiste 多喝热水 o 吃药'],
  },
  // HSK3 (2)
  {
    id: 'cwrt-3-1',
    level: 'HSK3',
    titleEs: 'Correo sobre un pedido online',
    titleZh: '网购客服留言',
    scenarioEs: 'Compraste una chaqueta y te llegó pequeña.',
    promptEs: 'Valora la calidad (质量), explica el problema y pide cambio o devolución.',
    minChars: 28,
    targetHints: ['快递', '质量', '客服', '退货'],
    targetHintsPinyin: ['kuàidì', 'zhìliàng', 'kèfú', 'tuìhuò'],
    starterTemplateEs: 'nín hǎo, wǒ de kuàidì dào le. zhìliàng hěn hǎo, dànshì yǒudiǎn xiǎo. kěyǐ liánxì kèfú huàn huò ma? wǒ bù xiǎng tuìhuò.',
    wordBlocks: [
      { hanzi: '您好，', pinyin: 'nín hǎo,', es: 'hola (usted),' },
      { hanzi: '我的快递', pinyin: 'wǒ de kuàidì', es: 'mi paquete' },
      { hanzi: '今天到了。', pinyin: 'jīntiān dào le.', es: 'llegó hoy.' },
      { hanzi: '这件衣服', pinyin: 'zhè jiàn yīfu', es: 'esta prenda' },
      { hanzi: '质量非常好，', pinyin: 'zhìliàng fēicháng hǎo,', es: 'tiene gran calidad,' },
      { hanzi: '但是尺码有点小。', pinyin: 'dànshì chǐmǎ yǒudiǎn xiǎo.', es: 'pero queda pequeña.' },
      { hanzi: '我联系了客服，', pinyin: 'wǒ liánxì le kèfú,', es: 'contacté a soporte,' },
      { hanzi: '不想退货，', pinyin: 'bù xiǎng tuìhuò,', es: 'no quiero devolverla,' },
      { hanzi: '可以换大一号的吗？', pinyin: 'kěyǐ huàn dà yí hào de ma?', es: '¿cambio una talla mayor?' },
      { hanzi: '谢谢！', pinyin: 'xièxie!', es: '¡gracias!' },
    ],
    sampleAnswerHanzi: '您好，我的快递今天已经到了。这件衣服质量非常好，但是尺码有点小。因为我很喜欢这个颜色，所以我不想退货，请问可以换大一号的吗？谢谢！',
    sampleAnswerPinyin: 'Nín hǎo, wǒ de kuàidì jīntiān yǐjīng dào le. Zhè jiàn yīfu zhìliàng fēicháng hǎo, dànshì chǐcùn yǒudiǎn xiǎo. Yīnwèi wǒ hěn xǐhuan zhège yánsè, suǒyǐ wǒ bù xiǎng tuìhuò, qǐngwèn kěyǐ huàn dà yí hào de ma? Xièxie!',
    checklistEs: ['Mencionaste 快递 y 质量', 'Usaste 因为……所以……', 'Pediste cambio o devolución con educación'],
  },
  {
    id: 'cwrt-3-2',
    level: 'HSK3',
    titleEs: 'Mi experiencia aprendiendo chino',
    titleZh: '我的中文学习故事',
    scenarioEs: 'Publicación breve para un blog de estudiantes.',
    promptEs: 'Usa 虽然……但是……, 因为……所以…… y el complemento de grado 得.',
    minChars: 28,
    targetHints: ['虽然', '但是', '因为', '所以'],
    targetHintsPinyin: ['suīrán', 'dànshì', 'yīnwèi', 'suǒyǐ'],
    starterTemplateEs: 'suīrán hànzì hěn nán, dànshì hěn yǒuqù. yīnwèi wǒ měitiān xuéxí, suǒyǐ wǒ shuō de yuèláiyuè hǎo!',
    wordBlocks: [
      { hanzi: '虽然', pinyin: 'suīrán', es: 'aunque' },
      { hanzi: '声调和汉字', pinyin: 'shēngdiào hé hànzì', es: 'tonos y caracteres' },
      { hanzi: '开始很难，', pinyin: 'kāishǐ hěn nán,', es: 'son difíciles al inicio,' },
      { hanzi: '但是', pinyin: 'dànshì', es: 'pero' },
      { hanzi: '中国文化非常有趣。', pinyin: 'Zhōngguó wénhuà fēicháng yǒuqù.', es: 'la cultura china mola.' },
      { hanzi: '因为', pinyin: 'yīnwèi', es: 'porque' },
      { hanzi: '我每天坚持学习，', pinyin: 'wǒ měitiān jiānchí xuéxí,', es: 'estudio a diario,' },
      { hanzi: '所以', pinyin: 'suǒyǐ', es: 'por eso' },
      { hanzi: '我已经习惯了，', pinyin: 'wǒ yǐjīng xíguàn le,', es: 'ya me acostumbré,' },
      { hanzi: '说得越来越流利了！', pinyin: 'shuō de yuèláiyuè liúlì le!', es: '¡hablo más fluido!' },
    ],
    sampleAnswerHanzi: '虽然声调和汉字开始很难，但是我觉得中国文化非常有趣。因为我每天坚持学习，所以我已经习惯了。现在我的朋友说我说中文说得越来越流利了！',
    sampleAnswerPinyin: 'Suīrán shēngdiào hé hànzì kāishǐ hěn nán, dànshì wǒ juéde Zhōngguó wénhuà fēicháng yǒuqù. Yīnwèi wǒ měitiān jiānchí xuéxí, suǒyǐ wǒ yǐjīng xíguàn le. Xiànzài wǒ de péngyou shuō wǒ shuō Zhōngwén shuō de yuèláiyuè liúlì le!',
    checklistEs: ['Conectores en pareja (虽然…但是… y 因为…所以…)', 'Complemento con 得', 'Frase completa (Pinyin o Hanzi)'],
  },
];

export const READING_EXAMS: ReadingSkillExam[] = [
  // HSK0 (2)
  {
    id: 'crdg-0-1',
    level: 'HSK0',
    titleEs: 'Horario de biblioteca',
    titleZh: '图书馆时间牌',
    genreEs: 'Cartel informativo',
    passageHanzi: '图书馆：星期一到星期五，上午九点到晚上八点。星期六，十点到两点。星期天不开放。',
    passagePinyin: 'Túshūguǎn: xīngqīyī dào xīngqīwǔ, shàngwǔ jiǔ diǎn dào wǎnshang bā diǎn. Xīngqīliù, shí diǎn dào liǎng diǎn. Xīngqītiān bù kāifàng.',
    questions: [
      { id: 'crdg-0-1-q1', promptEs: '¿Qué día está cerrada?', options: ['Lunes', 'Viernes', 'Sábado', 'Domingo'], correctIndex: 3, explanationEs: '星期天不开放 = domingo cerrado.' },
      { id: 'crdg-0-1-q2', promptEs: '¿A qué hora abre el sábado?', options: ['9:00', '10:00', '12:00', '14:00'], correctIndex: 1, explanationEs: '十点到两点 = de 10:00 a 2:00.' },
      { id: 'crdg-0-1-q3', promptEs: '¿A qué hora cierra entre semana?', options: ['18:00', '19:00', '20:00', '21:00'], correctIndex: 2, explanationEs: '晚上八点 = 20:00.' },
    ],
  },
  {
    id: 'crdg-0-2',
    level: 'HSK0',
    titleEs: 'Nota en la mesa',
    titleZh: '桌上的留言条',
    genreEs: 'Nota personal',
    passageHanzi: '你好！我今天七点回家。桌上有水果，冰箱里有牛奶。可以买两杯热茶吗？谢谢！',
    passagePinyin: 'Nǐ hǎo! Wǒ jīntiān qī diǎn huíjiā. Zhuōshang yǒu shuǐguǒ, bīngxiāng lǐ yǒu niúnǎi. Kěyǐ mǎi liǎng bēi rè chá ma? Xièxie!',
    questions: [
      { id: 'crdg-0-2-q1', promptEs: '¿A qué hora vuelve a casa?', options: ['6:00', '7:00', '8:00', '9:00'], correctIndex: 1, explanationEs: '七点回家 = vuelve a las 7.' },
      { id: 'crdg-0-2-q2', promptEs: '¿Qué hay en la mesa?', options: ['Leche', 'Fruta', 'Té', 'Café'], correctIndex: 1, explanationEs: '桌上有水果.' },
      { id: 'crdg-0-2-q3', promptEs: '¿Qué pide comprar?', options: ['Dos tés calientes', 'Un café', 'Manzanas', 'Agua'], correctIndex: 0, explanationEs: '两杯热茶.' },
    ],
  },
  // HSK1 (2)
  {
    id: 'crdg-1-1',
    level: 'HSK1',
    titleEs: 'Menú del día',
    titleZh: '今日特价菜单',
    genreEs: 'Anuncio restaurante',
    passageHanzi: '欢迎光临！牛肉面三十块，饺子二十五块，冰绿茶十块。支持微信、支付宝付款，不收现金。',
    passagePinyin: 'Huānyíng guānglín! Niúròumiàn sānshí kuài, jiǎozi èrshíwǔ kuài, bīng lǜchá shí kuài. Zhīchí Wēixìn, Zhīfùbǎo fùkuǎn, bù shōu xiànjīn.',
    questions: [
      { id: 'crdg-1-1-q1', promptEs: '¿Cuánto cuestan los jiaozi?', options: ['10', '20', '25', '30'], correctIndex: 2, explanationEs: '二十五块 = 25 yuanes.' },
      { id: 'crdg-1-1-q2', promptEs: '¿Qué método NO aceptan?', options: ['WeChat', 'Alipay', 'Efectivo', 'Todos valen'], correctIndex: 2, explanationEs: '不收现金 = no aceptan efectivo.' },
      { id: 'crdg-1-1-q3', promptEs: '¿Cuánto cuestan fideos + té verde?', options: ['35', '40', '45', '55'], correctIndex: 1, explanationEs: '30 + 10 = 40.' },
    ],
  },
  {
    id: 'crdg-1-2',
    level: 'HSK1',
    titleEs: 'Ubicación del hotel',
    titleZh: '酒店位置介绍',
    genreEs: 'Guía rápida',
    passageHanzi: '我们的酒店离地铁站很近，走路五分钟。出门往右拐就是超市，后面有公园。入住需要护照。',
    passagePinyin: 'Wǒmen de jiǔdiàn lí dìtiězhàn hěn jìn, zǒulù wǔ fēnzhōng. Chūmén wǎng yòu guǎi jiù shì chāoshì, hòumiàn yǒu gōngyuán. Rùzhù xūyào hùzhào.',
    questions: [
      { id: 'crdg-1-2-q1', promptEs: '¿Cuánto se tarda andando al metro?', options: ['2 min', '5 min', '10 min', '15 min'], correctIndex: 1, explanationEs: '走路五分钟.' },
      { id: 'crdg-1-2-q2', promptEs: '¿Qué hay girando a la derecha al salir?', options: ['Un hospital', 'Un banco', 'Un supermercado', 'El aeropuerto'], correctIndex: 2, explanationEs: '往右拐就是超市.' },
      { id: 'crdg-1-2-q3', promptEs: '¿Qué documento piden para el check-in?', options: ['Tarjeta', 'Pasaporte', 'Foto', 'Ticket'], correctIndex: 1, explanationEs: '需要护照.' },
    ],
  },
  // HSK2 (2)
  {
    id: 'crdg-2-1',
    level: 'HSK2',
    titleEs: 'Planes de vacaciones',
    titleZh: '假期旅行邮件',
    genreEs: 'Correo personal',
    passageHanzi: '下周五我要和老婆坐高铁去西安，我已经买好两张票了。听说西安比北京暖和一点儿，我们打算吃很多好吃的，还去看看兵马俑。',
    passagePinyin: 'Xià zhōuwǔ wǒ yào hé lǎopó zuò gāotiě qù Xī ān, wǒ yǐjīng mǎihǎo liǎng zhāng piào le. Tīngshuō Xī ān bǐ Běijīng nuǎnhuo yìdiǎnr, wǒmen dǎsuàn chī hěn duō hǎochī de, hái qù kànkan Bīngmǎyǒng.',
    questions: [
      { id: 'crdg-2-1-q1', promptEs: '¿Con quién viaja?', options: ['Con su jefe', 'Con su mujer', 'Solo', 'Con sus padres'], correctIndex: 1, explanationEs: '和老婆 = con su mujer.' },
      { id: 'crdg-2-1-q2', promptEs: '¿Cómo viajan?', options: ['En avión', 'En bus', 'En tren bala', 'En coche'], correctIndex: 2, explanationEs: '坐高铁.' },
      { id: 'crdg-2-1-q3', promptEs: '¿Cómo es el clima de Xi an respecto a Pekín?', options: ['Más frío', 'Un poco más templado', 'Igual', 'Más lluvioso'], correctIndex: 1, explanationEs: '比北京暖和一点儿.' },
    ],
  },
  {
    id: 'crdg-2-2',
    level: 'HSK2',
    titleEs: 'Aviso del gimnasio',
    titleZh: '健身房通知',
    genreEs: 'Comunicado',
    passageHanzi: '大家好：本周六上午游泳池休息，下午两点以后可以来。跑步机和别的运动地方都正常开放。祝大家身体健康！',
    passagePinyin: 'Dàjiā hǎo: běn zhōuliù shàngwǔ yóuyǒngchí xiūxi, xiàwǔ liǎng diǎn yǐhòu kěyǐ lái. Pǎobùjī hé bié de yùndòng dìfang dōu zhèngcháng kāifàng. Zhù dàjiā shēntǐ jiànkāng!',
    questions: [
      { id: 'crdg-2-2-q1', promptEs: '¿Cuándo cierra la piscina?', options: ['El sábado por la mañana', 'El domingo', 'Toda la semana', 'Por la noche'], correctIndex: 0, explanationEs: '本周六上午.' },
      { id: 'crdg-2-2-q2', promptEs: '¿Desde qué hora abre el sábado?', options: ['10:00', '12:00', '14:00', '16:00'], correctIndex: 2, explanationEs: '下午两点以后.' },
      { id: 'crdg-2-2-q3', promptEs: '¿Están abiertas las cintas de correr?', options: ['No', 'Sí, con normalidad', 'Solo tarde', 'No menciona'], correctIndex: 1, explanationEs: '正常开放.' },
    ],
  },
  // HSK3 (2)
  {
    id: 'crdg-3-1',
    level: 'HSK3',
    titleEs: 'Cultura de los descuentos y 快递',
    titleZh: '中国网购文化',
    genreEs: 'Artículo breve',
    passageHanzi: '在中国网购非常方便，很多东西今天买明天就能送到。但是看打折时要注意：“打八折”不是减百分之八十，而是付百分之八十，也就是便宜百分之二十。',
    passagePinyin: 'Zài Zhōngguó wǎnggòu fēicháng fāngbiàn, hěn duō dōngxi jīntiān mǎi míngtiān jiù néng sòngdào. Dànshì kàn dǎzhé shí yào zhùyì: “dǎ bā zhé” bú shì jiǎn bǎifēnzhī bāshí, érshì fù bǎifēnzhī bāshí, yě jiù shì piányi bǎifēnzhī èrshí.',
    questions: [
      { id: 'crdg-3-1-q1', promptEs: '¿Qué ventaja destaca del comercio online?', options: ['Solo vende ropa', 'Entrega muy rápida (a veces día siguiente)', 'No hay reseñas', 'Es gratis todo'], correctIndex: 1, explanationEs: '今天买明天就能送到.' },
      { id: 'crdg-3-1-q2', promptEs: '¿Qué significa realmente 打八折?', options: ['Descuento del 80%', 'Descuento del 20%', 'Precio doble', '8% menos'], correctIndex: 1, explanationEs: 'Pagas el 80%, ahorras 20%.' },
      { id: 'crdg-3-1-q3', promptEs: '¿Qué recomienda vigilar?', options: ['La forma de leer descuentos', 'El clima', 'El metro', 'La hora'], correctIndex: 0, explanationEs: '看打折时要注意.' },
    ],
  },
  {
    id: 'crdg-3-2',
    level: 'HSK3',
    titleEs: 'Aprender chino en pareja',
    titleZh: '跨国情侣学语言',
    genreEs: 'Entrada de foro',
    passageHanzi: '很多人觉得有中国伴侣就会自动学会中文，其实不是。最重要的是把日常练习安排好：每天学十五分钟词汇和语法，再跟伴侣用中文聊十分钟，不要马换回西班牙语！',
    passagePinyin: 'Hěn duō rén juéde yǒu Zhōngguó bànlǚ jiù huì zìdòng xuéhuì Zhōngwén, qíshí bú shì. Zuì zhòngyào de shì bǎ rìcháng liànxí ānpáihǎo: měitiān xué shíwǔ fēnzhōng cíhuì hé yǔfǎ, zài gēn bànlǚ yòng Zhōngwén liáo shí fēnzhōng, bú yào mǎshàng huànhuí Xībānyáyǔ!',
    questions: [
      { id: 'crdg-3-2-q1', promptEs: '¿Qué creencia falsa menciona?', options: ['El chino es imposible', 'Aprenderás solo por tener pareja china', 'Nadie usa pinyin', 'No hace falta escuchar'], correctIndex: 1, explanationEs: '会觉得自动学会，其实不是.' },
      { id: 'crdg-3-2-q2', promptEs: '¿Qué rutina propone?', options: ['5 horas los domingos', '15 min estudio + 10 min charla diaria', 'Solo leer libros', 'No hablar español nunca'], correctIndex: 1, explanationEs: '每天学十五分钟 + 聊十分钟.' },
      { id: 'crdg-3-2-q3', promptEs: '¿Qué error pide evitar al hablar?', options: ['Hablar muy rápido', 'Cambiar enseguida al español', 'Usar tonos', 'Preguntar dudas'], correctIndex: 1, explanationEs: '不要马上换回西班牙语.' },
    ],
  },
];

export const ALL_SKILL_EXAMS_COUNT =
  LISTENING_EXAMS.length + SPEAKING_EXAMS.length + WRITING_EXAMS.length + READING_EXAMS.length;
