export interface RadicalItem {
  radical: string;
  nameZh: string;
  nameEs: string;
  meaningEs: string;
  mnemonicEs: string;
  examples: { hanzi: string; pinyin: string; es: string }[];
}

export interface ClassifierItem {
  classifier: string;
  pinyin: string;
  useEs: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleEs: string;
}

export interface CoreStructureItem {
  id: string;
  titleEs: string;
  formulaEs: string;
  explanationEs: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleEs: string;
}

export const RADICAL_BANK: RadicalItem[] = [
  { radical: '氵', nameZh: '三点水', nameEs: 'Tres gotas de agua', meaningEs: 'Agua, líquidos, ríos', mnemonicEs: 'Parecen tres gotas salpicando a la izquierda.', examples: [{ hanzi: '海', pinyin: 'hǎi', es: 'Mar' }, { hanzi: '河', pinyin: 'hé', es: 'Río' }, { hanzi: '洗', pinyin: 'xǐ', es: 'Lavar' }] },
  { radical: '口', nameZh: '口字旁', nameEs: 'Boca', meaningEs: 'Comer, hablar, sonidos', mnemonicEs: 'Un cuadrado abierto como una boca.', examples: [{ hanzi: '吃', pinyin: 'chī', es: 'Comer' }, { hanzi: '喝', pinyin: 'hē', es: 'Beber' }, { hanzi: '叫', pinyin: 'jiào', es: 'Llamarse' }] },
  { radical: '亻', nameZh: '单人旁', nameEs: 'Persona', meaningEs: 'Personas, acciones humanas', mnemonicEs: 'Una persona vista de perfil a la izquierda.', examples: [{ hanzi: '你', pinyin: 'nǐ', es: 'Tú' }, { hanzi: '他', pinyin: 'tā', es: 'Él' }, { hanzi: '休', pinyin: 'xiū', es: 'Descansar' }] },
  { radical: '女', nameZh: '女字旁', nameEs: 'Mujer', meaningEs: 'Familia femenina, belleza', mnemonicEs: 'Una persona sentada con elegancia.', examples: [{ hanzi: '妈', pinyin: 'mā', es: 'Mamá' }, { hanzi: '好', pinyin: 'hǎo', es: 'Bueno (mujer+hijo)' }, { hanzi: '姐', pinyin: 'jiě', es: 'Hermana mayor' }] },
  { radical: '心', nameZh: '心字底 / 忄', nameEs: 'Corazón', meaningEs: 'Sentimientos, mente', mnemonicEs: 'Un corazón con latidos (o 忄 a la izquierda).', examples: [{ hanzi: '想', pinyin: 'xiǎng', es: 'Pensar / apetecer' }, { hanzi: '忙', pinyin: 'máng', es: 'Ocupado' }, { hanzi: '快', pinyin: 'kuài', es: 'Rápido / feliz' }] },
  { radical: '木', nameZh: '木字旁', nameEs: 'Árbol / madera', meaningEs: 'Plantas, muebles, madera', mnemonicEs: 'Un tronco con ramas y raíces.', examples: [{ hanzi: '杯', pinyin: 'bēi', es: 'Vaso / taza' }, { hanzi: '桌', pinyin: 'zhuō', es: 'Mesa' }, { hanzi: '机', pinyin: 'jī', es: 'Máquina' }] },
  { radical: '日', nameZh: '日字旁', nameEs: 'Sol / día', meaningEs: 'Tiempo, luz, días', mnemonicEs: 'Un sol cuadrado con una raya en medio.', examples: [{ hanzi: '明', pinyin: 'míng', es: 'Brillante / mañana' }, { hanzi: '时', pinyin: 'shí', es: 'Tiempo / hora' }, { hanzi: '早', pinyin: 'zǎo', es: 'Temprano' }] },
  { radical: '月', nameZh: '月字旁', nameEs: 'Luna / carne', meaningEs: 'Meses o partes del cuerpo', mnemonicEs: 'Una media luna; en cuerpo indica carne/órgano.', examples: [{ hanzi: '朋', pinyin: 'péng', es: 'Amigo' }, { hanzi: '期', pinyin: 'qī', es: 'Período' }, { hanzi: '脸', pinyin: 'liǎn', es: 'Cara' }] },
  { radical: '火', nameZh: '火字旁 / 灬', nameEs: 'Fuego', meaningEs: 'Calor, cocinar, energía', mnemonicEs: 'Una llama ardiendo o 4 chispas abajo (灬).', examples: [{ hanzi: '热', pinyin: 'rè', es: 'Caliente' }, { hanzi: '点', pinyin: 'diǎn', es: 'Hora / punto' }, { hanzi: '炒', pinyin: 'chǎo', es: 'Saltear' }] },
  { radical: '土', nameZh: '提土旁', nameEs: 'Tierra', meaningEs: 'Suelo, lugares, ciudad', mnemonicEs: 'Un brote saliendo de la tierra.', examples: [{ hanzi: '地', pinyin: 'dì', es: 'Tierra / suelo' }, { hanzi: '坐', pinyin: 'zuò', es: 'Sentarse' }, { hanzi: '城', pinyin: 'chéng', es: 'Ciudad' }] },
  { radical: '手', nameZh: '提手旁 (扌)', nameEs: 'Mano', meaningEs: 'Acciones con las manos', mnemonicEs: 'Mano alargada agarrando algo.', examples: [{ hanzi: '打', pinyin: 'dǎ', es: 'Golpear / llamar' }, { hanzi: '找', pinyin: 'zhǎo', es: 'Buscar' }, { hanzi: '把', pinyin: 'bǎ', es: 'Agarrar (est. 把)' }] },
  { radical: '言', nameZh: '言字旁 (讠)', nameEs: 'Palabra', meaningEs: 'Hablar, preguntar, idioma', mnemonicEs: 'Ondas de voz saliendo al hablar.', examples: [{ hanzi: '请', pinyin: 'qǐng', es: 'Por favor' }, { hanzi: '说', pinyin: 'shuō', es: 'Hablar' }, { hanzi: '谢', pinyin: 'xiè', es: 'Agradecer' }] },
  { radical: '艹', nameZh: '草字头', nameEs: 'Hierba', meaningEs: 'Plantas, verduras, té', mnemonicEs: 'Dos briznas de hierba arriba.', examples: [{ hanzi: '茶', pinyin: 'chá', es: 'Té' }, { hanzi: '菜', pinyin: 'cài', es: 'Plato / verdura' }, { hanzi: '药', pinyin: 'yào', es: 'Medicina' }] },
  { radical: '钅', nameZh: '金字旁', nameEs: 'Metal', meaningEs: 'Metales, dinero, tren', mnemonicEs: 'Abreviatura de 金 (oro/metal).', examples: [{ hanzi: '钱', pinyin: 'qián', es: 'Dinero' }, { hanzi: '铁', pinyin: 'tiě', es: 'Hierro (metro)' }, { hanzi: '银', pinyin: 'yín', es: 'Plata (banco)' }] },
  { radical: '饣', nameZh: '食字旁', nameEs: 'Comida', meaningEs: 'Alimentos y comidas', mnemonicEs: 'Abreviatura de 食 (comer).', examples: [{ hanzi: '饭', pinyin: 'fàn', es: 'Arroz / comida' }, { hanzi: '饿', pinyin: 'è', es: 'Hambriento' }, { hanzi: '饺', pinyin: 'jiǎo', es: 'Empanadilla' }] },
  { radical: '宀', nameZh: '宝盖头', nameEs: 'Techo', meaningEs: 'Casa, interior, seguridad', mnemonicEs: 'Un tejado cubriendo el carácter.', examples: [{ hanzi: '家', pinyin: 'jiā', es: 'Casa / familia' }, { hanzi: '安', pinyin: 'ān', es: 'Paz / seguro' }, { hanzi: '字', pinyin: 'zì', es: 'Carácter' }] },
  { radical: '辶', nameZh: '走之底', nameEs: 'Caminar', meaningEs: 'Movimiento, distancia, camino', mnemonicEs: 'Parece un patinete/carretera por abajo.', examples: [{ hanzi: '近', pinyin: 'jìn', es: 'Cerca' }, { hanzi: '远', pinyin: 'yuǎn', es: 'Lejos' }, { hanzi: '送', pinyin: 'sòng', es: 'Enviar / regalar' }] },
  { radical: '车', nameZh: '车字旁', nameEs: 'Vehículo', meaningEs: 'Coches, trenes, transporte', mnemonicEs: 'Un carro visto desde arriba.', examples: [{ hanzi: '轻', pinyin: 'qīng', es: 'Ligero' }, { hanzi: '较', pinyin: 'jiào', es: 'Comparar' }, { hanzi: '辆', pinyin: 'liàng', es: 'Clasificador coche' }] },
  { radical: '目', nameZh: '目字旁', nameEs: 'Ojo', meaningEs: 'Ver, mirar, dormir', mnemonicEs: 'Un ojo puesto en vertical.', examples: [{ hanzi: '睡', pinyin: 'shuì', es: 'Dormir' }, { hanzi: '眼', pinyin: 'yǎn', es: 'Ojo' }, { hanzi: '看', pinyin: 'kàn', es: 'Mirar (mano sobre ojo)' }] },
  { radical: '雨', nameZh: '雨字头', nameEs: 'Lluvia', meaningEs: 'Clima, cielo, estaciones', mnemonicEs: 'Una ventana con gotas de lluvia.', examples: [{ hanzi: '雪', pinyin: 'xuě', es: 'Nieve' }, { hanzi: '零', pinyin: 'líng', es: 'Cero' }, { hanzi: '需', pinyin: 'xū', es: 'Necesitar' }] },
  { radical: '门', nameZh: '门字框', nameEs: 'Puerta', meaningEs: 'Espacios, preguntar, tiempo', mnemonicEs: 'Dos hojas de una puerta tradicional.', examples: [{ hanzi: '问', pinyin: 'wèn', es: 'Preguntar (boca en puerta)' }, { hanzi: '间', pinyin: 'jiān', es: 'Espacio / cuarto' }, { hanzi: '开', pinyin: 'kāi', es: 'Abrir' }] },
  { radical: '足', nameZh: '足字旁', nameEs: 'Pie', meaningEs: 'Correr, saltar, carretera', mnemonicEs: 'Una pierna y un pie dando un paso.', examples: [{ hanzi: '路', pinyin: 'lù', es: 'Calle / camino' }, { hanzi: '跑', pinyin: 'pǎo', es: 'Correr' }, { hanzi: '踢', pinyin: 'tī', es: 'Patear' }] },
  { radical: '疒', nameZh: '病字头', nameEs: 'Enfermedad', meaningEs: 'Salud, dolor, cansancio', mnemonicEs: 'Una persona tumbada en una cama.', examples: [{ hanzi: '病', pinyin: 'bìng', es: 'Enfermedad' }, { hanzi: '疼', pinyin: 'téng', es: 'Doler' }, { hanzi: '瘦', pinyin: 'shòu', es: 'Delgado' }] },
  { radical: '纟', nameZh: '绞丝旁', nameEs: 'Seda / hilo', meaningEs: 'Tejidos, dar, colores, conectar', mnemonicEs: 'Un ovillo de seda enroscado.', examples: [{ hanzi: '给', pinyin: 'gěi', es: 'Dar' }, { hanzi: '红', pinyin: 'hóng', es: 'Rojo' }, { hanzi: '练', pinyin: 'liàn', es: 'Practicar' }] },
];

export const CLASSIFIER_BANK: ClassifierItem[] = [
  { classifier: '个', pinyin: 'gè', useEs: 'Uso general: personas, manzanas, preguntas', exampleHanzi: '一个人 / 三个苹果', examplePinyin: 'yí gè rén / sān gè píngguǒ', exampleEs: 'una persona / tres manzanas' },
  { classifier: '杯', pinyin: 'bēi', useEs: 'Bebidas en vaso o taza', exampleHanzi: '一杯咖啡', examplePinyin: 'yì bēi kāfēi', exampleEs: 'un café' },
  { classifier: '瓶', pinyin: 'píng', useEs: 'Botellas', exampleHanzi: '两瓶水', examplePinyin: 'liǎng píng shuǐ', exampleEs: 'dos botellas de agua' },
  { classifier: '碗', pinyin: 'wǎn', useEs: 'Boles y cuencos (arroz, fideos, sopa)', exampleHanzi: '一碗米饭', examplePinyin: 'yì wǎn mǐfàn', exampleEs: 'un bol de arroz' },
  { classifier: '盘', pinyin: 'pán', useEs: 'Platos de comida', exampleHanzi: '一盘饺子', examplePinyin: 'yì pán jiǎozi', exampleEs: 'un plato de jiaozi' },
  { classifier: '口', pinyin: 'kǒu', useEs: 'Miembros de la familia', exampleHanzi: '三口人', examplePinyin: 'sān kǒu rén', exampleEs: 'tres personas en familia' },
  { classifier: '件', pinyin: 'jiàn', useEs: 'Prendas de ropa, asuntos/cosas', exampleHanzi: '一件衣服', examplePinyin: 'yí jiàn yīfu', exampleEs: 'una prenda de ropa' },
  { classifier: '双', pinyin: 'shuāng', useEs: 'Pares (zapatos, calcetines, palillos)', exampleHanzi: '一双鞋', examplePinyin: 'yì shuāng xié', exampleEs: 'un par de zapatos' },
  { classifier: '本', pinyin: 'běn', useEs: 'Libros, revistas, cuadernos', exampleHanzi: '两本书', examplePinyin: 'liǎng běn shū', exampleEs: 'dos libros' },
  { classifier: '张', pinyin: 'zhāng', useEs: 'Objetos planos (billetes, mesas, fotos)', exampleHanzi: '一张票', examplePinyin: 'yì zhāng piào', exampleEs: 'un billete' },
  { classifier: '只', pinyin: 'zhī', useEs: 'Muchos animales pequeños (gatos, pájaros)', exampleHanzi: '一只猫', examplePinyin: 'yì zhī māo', exampleEs: 'un gato' },
  { classifier: '条', pinyin: 'tiáo', useEs: 'Objetos largos y flexibles (pantalones, ríos)', exampleHanzi: '一条裤子', examplePinyin: 'yì tiáo kùzi', exampleEs: 'un pantalón' },
  { classifier: '辆', pinyin: 'liàng', useEs: 'Vehículos con ruedas (coches, bicis)', exampleHanzi: '一辆车', examplePinyin: 'yí liàng chē', exampleEs: 'un coche' },
  { classifier: '家', pinyin: 'jiā', useEs: 'Tiendas, restaurantes, empresas', exampleHanzi: '一家饭馆', examplePinyin: 'yì jiā fànguǎn', exampleEs: 'un restaurante' },
  { classifier: '块', pinyin: 'kuài', useEs: 'Dinero (yuán hablado), trozos', exampleHanzi: '五十块钱', examplePinyin: 'wǔshí kuài qián', exampleEs: 'cincuenta yuanes' },
  { classifier: '次', pinyin: 'cì', useEs: 'Frecuencia: veces', exampleHanzi: '去过两次', examplePinyin: 'qù guo liǎng cì', exampleEs: 'he ido dos veces' },
];

export const CORE_STRUCTURES: CoreStructureItem[] = [
  { id: 'cs-1', titleEs: 'Orden de oro: S + T + L + V + O', formulaEs: 'Sujeto + Tiempo + Lugar + Verbo + Objeto', explanationEs: 'En chino primero colocas cuándo y dónde ocurre la escena, y solo al final la acción.', exampleHanzi: '我明天在家做饭。', examplePinyin: 'Wǒ míngtiān zài jiā zuòfàn.', exampleEs: 'Mañana cocino en casa.' },
  { id: 'cs-2', titleEs: 'Acción completada: 了 (le)', formulaEs: 'Verbo + 了 (+ objeto)', explanationEs: 'Marca un hecho ya realizado o un cambio de estado nuevo.', exampleHanzi: '我买了两本书。', examplePinyin: 'Wǒ mǎi le liǎng běn shū.', exampleEs: 'Compré dos libros.' },
  { id: 'cs-3', titleEs: 'Experiencia de vida: 过 (guo)', formulaEs: 'Verbo + 过 (+次数)', explanationEs: 'Equivale a "¿alguna vez has...?" o "ya he vivido la experiencia". Se niega con 没.', exampleHanzi: '我去过北京。', examplePinyin: 'Wǒ qù guo Běijīng.', exampleEs: 'He estado en Pekín.' },
  { id: 'cs-4', titleEs: 'Comparación: A 比 B + adj.', formulaEs: 'A + 比 + B + adjetivo', explanationEs: '¡No uses 很 dentro de una comparación! Usa 一点儿 / 多了 detrás del adjetivo.', exampleHanzi: '今天比昨天冷得多。', examplePinyin: 'Jīntiān bǐ zuótiān lěng de duō.', exampleEs: 'Hoy hace mucho más frío que ayer.' },
  { id: 'cs-5', titleEs: 'Complemento de grado: 得 (de)', formulaEs: 'Verbo + 得 + (很) + adj.', explanationEs: 'Evalúa cómo se realiza una acción (hablar bien, correr rápido).', exampleHanzi: '她说中文说得很快。', examplePinyin: 'Tā shuō Zhōngwén shuō de hěn kuài.', exampleEs: 'Ella habla chino muy rápido.' },
  { id: 'cs-6', titleEs: 'Estructura 把 (bǎ)', formulaEs: 'S + 把 + Objeto + Verbo + resultado', explanationEs: 'Enfatiza qué hiciste con un objeto concreto y cómo quedó al final.', exampleHanzi: '请把门关上。', examplePinyin: 'Qǐng bǎ mén guānshàng.', exampleEs: 'Por favor cierra la puerta.' },
  { id: 'cs-7', titleEs: 'Voz pasiva: 被 (bèi)', formulaEs: 'Objeto + 被 + (Agente) + Verbo + resultado', explanationEs: 'Frecuente para describir situaciones inesperadas o desafortunadas.', exampleHanzi: '我的蛋糕被猫吃了。', examplePinyin: 'Wǒ de dàngāo bèi māo chī le.', exampleEs: 'Mi tarta se la comió el gato.' },
  { id: 'cs-8', titleEs: 'Causa y efecto: 因为……所以……', formulaEs: '因为 + causa, 所以 + resultado', explanationEs: 'En chino SÍ se ponen ambos conectores juntos en la misma frase (a diferencia del español).', exampleHanzi: '因为下雨，所以我打车了。', examplePinyin: 'Yīnwèi xiàyǔ, suǒyǐ wǒ dǎchē le.', exampleEs: 'Como llovía, cogí un taxi.' },
];
