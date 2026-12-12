const exercisesByEquipment = (equipment, muscle, entries) =>
  entries.map(entry => ({ equipment, muscle, ...entry }));

const cableCurls = exercisesByEquipment('Polea', 'Bíceps', [
  {
    id: 'curl-polea-barra', name: 'Curl en polea baja con barra recta', image: 'cable-bar', accessory: 'Barra recta',
    keywords: 'curl bíceps supino bilateral',
    guide: 'Coloca la polea abajo y agarra la barra con las palmas hacia arriba. Flexiona los codos junto al cuerpo y baja la barra con control.',
  },
  {
    id: 'curl-polea-z', name: 'Curl en polea baja con barra Z', image: 'cable-ez', accessory: 'Barra Z para polea',
    keywords: 'barra ez curl bíceps',
    guide: 'Acopla la barra Z a la polea baja y sujeta sus tramos oblicuos. Flexiona los codos manteniéndolos cerca del torso.',
  },
  {
    id: 'curl-polea-martillo', name: 'Curl martillo en polea con cuerda', image: 'cable-hammer', accessory: 'Cuerda',
    keywords: 'curl neutro bíceps',
    guide: 'Conecta la cuerda abajo y sujeta ambos extremos con las palmas enfrentadas. Dobla los codos sin balancear el tronco.',
  },
  {
    id: 'curl-polea-unilateral', name: 'Curl unilateral en polea baja', image: 'cable-single', accessory: 'Asa individual',
    keywords: 'curl a una mano supino bíceps',
    guide: 'Ponte frente a la polea baja con un asa en una mano. Flexiona el codo con la palma hacia arriba y repite con el otro brazo.',
  },
  {
    id: 'curl-bayesiano', name: 'Curl bayesiano en polea', image: 'cable-bayesian', accessory: 'Asa individual',
    keywords: 'bayesian curl de espaldas',
    guide: 'Ponte de espaldas a la polea baja y adelanta un pie. Con el brazo ligeramente detrás del torso, flexiona el codo y vuelve despacio.',
  },
  {
    id: 'curl-polea-alta', name: 'Curl de bíceps en polea alta', image: 'cable-high', accessory: 'Dos asas individuales',
    keywords: 'doble bíceps crucifijo cable alto',
    guide: 'Colócate entre dos poleas a la altura de los hombros. Con los brazos abiertos, flexiona los codos para acercar las manos a la cabeza.',
  },
  {
    id: 'curl-polea-inverso', name: 'Curl invertido en polea baja', image: 'cable-reverse', accessory: 'Barra recta',
    keywords: 'curl prono antebrazo bíceps',
    guide: 'Agarra la barra con las palmas hacia abajo. Flexiona los codos con las muñecas alineadas. Este agarre también carga el antebrazo.',
  },
  {
    id: 'curl-polea-predicador', name: 'Curl predicador en polea', image: 'cable-preacher', accessory: 'Banco Scott y barra',
    keywords: 'curl scott bíceps banco inclinado',
    guide: 'Sitúa el banco frente a una polea baja. Apoya la parte posterior de los brazos en el cojín y flexiona los codos sin levantar los brazos del apoyo.',
  },
]);

const cableExtensions = exercisesByEquipment('Polea', 'Tríceps', [
  {
    id: 'triceps-polea-cuerda', name: 'Extensión de tríceps en polea con cuerda', image: 'cable-push-rope', accessory: 'Cuerda',
    keywords: 'pushdown jalón tríceps polea alta',
    guide: 'Conecta la cuerda a la polea alta. Mantén los codos junto al cuerpo y empuja los extremos hacia los muslos.',
  },
  {
    id: 'triceps-polea-v', name: 'Extensión de tríceps en polea con barra V', image: 'cable-push-v', accessory: 'Barra en V',
    keywords: 'pushdown jalón agarre v',
    guide: 'Acopla la barra en V arriba. Sujeta ambas empuñaduras y extiende los codos con los hombros estables.',
  },
  {
    id: 'triceps-polea-unilateral', name: 'Extensión unilateral de tríceps en polea', image: 'cable-push-one', accessory: 'Asa individual',
    keywords: 'pushdown a una mano polea alta',
    guide: 'Frente a la polea alta, sujeta un asa y coloca el codo cerca del torso. Extiende el brazo hacia abajo y luego cambia de lado.',
  },
  {
    id: 'triceps-polea-inversa', name: 'Extensión de tríceps en polea con agarre invertido', image: 'cable-push-reverse', accessory: 'Asa individual',
    keywords: 'pushdown supino jalón inverso',
    guide: 'Con la polea alta, toma el asa con la palma hacia arriba. Mantén el codo junto al cuerpo y extiende el antebrazo hacia abajo.',
  },
  {
    id: 'triceps-polea-sobre-cabeza', name: 'Extensión de tríceps sobre la cabeza con cuerda', image: 'cable-overhead', accessory: 'Cuerda',
    keywords: 'overhead extensión francesa polea',
    guide: 'Colócate de espaldas a la polea, con la cuerda detrás de la cabeza y los codos cerca de las orejas. Extiende los antebrazos hacia delante y arriba.',
  },
  {
    id: 'triceps-polea-sobre-cabeza-unilateral', name: 'Extensión unilateral de tríceps sobre la cabeza en polea', image: 'cable-overhead-one', accessory: 'Asa individual',
    keywords: 'overhead francés tríceps a una mano',
    guide: 'Con la polea detrás, lleva un asa detrás de la cabeza. Mantén la parte superior del brazo orientada hacia arriba y extiende el codo.',
  },
  {
    id: 'triceps-polea-patada', name: 'Patada de tríceps en polea baja', image: 'cable-kickback', accessory: 'Asa individual',
    keywords: 'kickback extensión atrás',
    guide: 'Frente a la polea baja, inclina el tronco desde la cadera. Sujeta el asa y extiende el codo hacia atrás manteniendo el brazo junto al torso.',
  },
  {
    id: 'triceps-polea-cruzado', name: 'Extensión cruzada de tríceps en polea', image: 'cable-cross', accessory: 'Asa individual',
    keywords: 'crossbody diagonal cable tríceps',
    guide: 'Sitúa la polea frente al hombro contrario al brazo que trabaja. Lleva el asa en diagonal hacia la cadera del lado activo, manteniendo el codo cerca del cuerpo.',
  },
  {
    id: 'triceps-polea-tumbado', name: 'Extensión de tríceps tumbado en polea', image: 'cable-lying', accessory: 'Banco plano y barra',
    keywords: 'press francés cable skullcrusher',
    guide: 'Coloca un banco plano con el cabecero cerca de la polea baja. Tumbado boca arriba, flexiona y extiende los codos con los brazos orientados hacia arriba.',
  },
]);

const multipower = exercisesByEquipment('Multipower', 'Pecho', [
  {
    id: 'multipower-sentadilla', name: 'Sentadilla trasera en multipower', image: 'smith-squat', muscle: 'Pierna',
    keywords: 'smith barra guiada back squat',
    guide: 'Coloca la barra en la parte alta de la espalda y ajusta los topes. Flexiona caderas y rodillas y vuelve a subir manteniendo los pies apoyados.',
  },
  {
    id: 'multipower-sentadilla-frontal', name: 'Sentadilla frontal en multipower', image: 'smith-front-squat', muscle: 'Pierna',
    keywords: 'front squat front squad smith barra guiada',
    guide: 'Coloca la barra sobre la parte delantera de los hombros y ajusta los topes. Mantén los codos hacia delante mientras bajas y subes.',
  },
  {
    id: 'multipower-press-militar', name: 'Press militar sentado en multipower', image: 'smith-overhead', muscle: 'Hombro', accessory: 'Banco con respaldo',
    keywords: 'smith press hombro barra guiada',
    guide: 'Centra el banco y ajusta los topes. Lleva la barra por delante de la cara, desde la altura de los hombros hasta por encima de la cabeza.',
  },
  {
    id: 'multipower-press-banca', name: 'Press de banca en multipower', image: 'smith-bench', accessory: 'Banco plano',
    keywords: 'bench press banca plana smith barra guiada',
    guide: 'Centra el banco respecto a las guías y ajusta los topes. Baja la barra hacia el pecho y empuja hacia arriba con los pies apoyados.',
  },
  {
    id: 'multipower-press-inclinado', name: 'Press de banca inclinado en multipower', image: 'smith-incline', accessory: 'Banco inclinado',
    keywords: 'incline bench press smith barra guiada',
    guide: 'Centra el banco inclinado bajo la barra. Ajusta los topes, baja hacia la parte alta del pecho y empuja siguiendo las guías.',
  },
]);

const dumbbells = exercisesByEquipment('Mancuernas', 'Hombro', [
  {
    id: 'aperturas-banco', name: 'Aperturas con mancuernas en banco plano', image: 'db-fly', muscle: 'Pecho', accessory: 'Banco plano',
    keywords: 'flyes aperturas de pecho',
    guide: 'Túmbate en el banco con las mancuernas sobre el pecho. Abre los brazos con los codos suavemente flexionados y vuelve a juntar las manos.',
  },
  {
    id: 'pajaros-mancuernas', name: 'Pájaros de hombro con mancuernas', image: 'db-reverse-fly',
    keywords: 'aperturas inversas reverse fly deltoides posterior',
    guide: 'Inclina el tronco desde la cadera con las rodillas ligeramente flexionadas. Abre los brazos hacia los lados y vuelve a bajar con control.',
  },
  {
    id: 'press-militar-mancuernas-sentado', name: 'Press militar sentado con mancuernas', image: 'db-overhead-seated', accessory: 'Banco con respaldo',
    keywords: 'press de hombros sentado',
    guide: 'Siéntate con los pies apoyados. Desde la altura de los hombros, lleva las mancuernas sobre la cabeza y vuelve a bajar con control.',
  },
  {
    id: 'press-militar-mancuernas-de-pie', name: 'Press militar de pie con mancuernas', image: 'db-overhead',
    keywords: 'press de hombros de pie',
    guide: 'De pie y con el tronco estable, lleva ambas mancuernas desde los hombros hasta por encima de la cabeza. Baja sin ayudarte con las piernas.',
  },
  {
    id: 'press-banca-mancuernas', name: 'Press de banca con mancuernas', image: 'db-bench', muscle: 'Pecho', accessory: 'Banco plano',
    keywords: 'press plano de pecho dumbbell bench press',
    guide: 'Tumbado en el banco, sitúa las mancuernas a ambos lados del pecho. Empuja hacia arriba y baja despacio manteniendo los pies apoyados.',
  },
  {
    id: 'curl-martillo-mancuernas', name: 'Curl martillo de pie con mancuernas', image: 'db-hammer', muscle: 'Bíceps',
    keywords: 'hammer curl agarre neutro',
    guide: 'Sujeta las mancuernas con las palmas enfrentadas. Dobla los codos manteniéndolos junto al torso y baja las mancuernas sin balancearte.',
  },
  {
    id: 'curl-martillo-alterno', name: 'Curl martillo alterno con mancuernas', image: 'db-hammer-alternate', muscle: 'Bíceps', dumbbells: 2, repsPerArm: true,
    keywords: 'curl bíceps alternado alterno agarre neutro hammer curl braquial braquiorradial',
    guide: 'Sujeta una mancuerna a cada lado con las palmas hacia el cuerpo. Eleva una con el codo pegado al torso, bájala con control y cambia de brazo.',
  },
  {
    id: 'curl-martillo-simultaneo', name: 'Curl martillo simultáneo con mancuernas', image: 'db-hammer', muscle: 'Bíceps', dumbbells: 2,
    keywords: 'curl bíceps a la vez dos mancuernas ambos brazos bilateral agarre neutro',
    guide: 'Sujeta una mancuerna en cada mano con las palmas enfrentadas. Flexiona ambos codos a la vez y baja las dos mancuernas sin balancear el tronco.',
  },
  {
    id: 'curl-mancuerna-dos-manos', name: 'Curl con una mancuerna a dos manos', image: 'db-two-hand-curl', muscle: 'Bíceps', accessory: 'Una mancuerna',
    keywords: 'curl martillo dos manos agarre copa goblet curl bíceps mancuerna vertical',
    guide: 'Sujeta una mancuerna vertical con ambas manos por debajo de un extremo. Mantén los codos cerca del cuerpo, eleva el peso flexionándolos y desciende con control.',
  },
]);

const otherExercises = [
  {
    id: 'dominadas-barra', name: 'Dominadas en barra', muscle: 'Espalda', equipment: 'Barra fija', image: 'bar-pullup', bodyweight: true,
    keywords: 'dominadas pronas pull up multipower dorsal',
    guide: 'Agarra la barra con las palmas hacia delante. Eleva el cuerpo flexionando los codos sin impulso y baja con control.',
  },
  {
    id: 'fondos-paralelas', name: 'Fondos de tríceps en barras paralelas', muscle: 'Tríceps', equipment: 'Paralelas', image: 'bar-dip', bodyweight: true,
    keywords: 'dips fondos multipower',
    guide: 'Apóyate en ambas barras con el tronco erguido. Flexiona los codos en un recorrido cómodo y empuja hasta recuperar la posición inicial.',
  },
  {
    id: 'remo-sentado-polea', name: 'Remo sentado en polea baja', muscle: 'Espalda', equipment: 'Polea', image: 'cable-row', accessory: 'Agarre de remo',
    keywords: 'remo pies estirados piernas extendidas cable row',
    guide: 'Siéntate con los pies en los apoyos y las piernas extendidas, con las rodillas ligeramente flexionadas. Lleva el agarre hacia las costillas bajas y vuelve con control.',
  },
  {
    id: 'hip-thrust-maquina', name: 'Hip thrust en máquina', muscle: 'Glúteos', equipment: 'Máquina', image: 'machine-hip-thrust',
    keywords: 'hiptrust hip trust empuje de cadera glúteo',
    guide: 'Ajusta el apoyo y la almohadilla sobre las caderas. Con los pies firmes, eleva las caderas y baja con control.',
  },
  {
    id: 'triceps-tumbado-barra-z', name: 'Extensión de tríceps tumbado con barra Z', muscle: 'Tríceps', equipment: 'Barra Z', image: 'ez-skullcrusher', accessory: 'Banco plano',
    keywords: 'press francés rompecráneos skullcrusher barra ez',
    guide: 'Túmbate en el banco con la barra sobre el pecho. Flexiona los codos para bajar hacia la frente y vuelve a extenderlos de forma controlada.',
  },
  {
    id: 'curl-barra-z', name: 'Curl de bíceps de pie con barra Z', muscle: 'Bíceps', equipment: 'Barra Z', image: 'ez-curl',
    keywords: 'curl barra ez',
    guide: 'Agarra los tramos angulados de la barra y deja los codos cerca del cuerpo. Sube la barra flexionando los codos y baja sin balancear el tronco.',
  },
  {
    id: 'press-hombros-mg3500', name: 'Press de hombros en máquina MG3500', muscle: 'Hombro', equipment: 'Máquina', image: 'machine-shoulder',
    keywords: 'shoulder press pure strength press hombro sentado discos',
    guide: 'Ajusta el asiento para que los agarres queden aproximadamente a la altura de los hombros. Con la espalda apoyada, empuja los agarres hacia arriba.',
  },
  {
    id: 'press-pecho-maquina-discos', name: 'Press de pecho en máquina de discos', muscle: 'Pecho', equipment: 'Máquina', image: 'machine-chest-plates',
    accessory: 'Máquina de carga con discos', keywords: 'chest press palanca prensa de pecho',
    guide: 'Sitúa los agarres a la altura del pecho ajustando el asiento. Con la espalda apoyada, empuja las palancas hacia delante y vuelve con control.',
  },
];

const initialExercises = [
  {
    id: 'press', name: 'Press de pecho en máquina', muscle: 'Pecho', equipment: 'Máquina', image: '0', load: 70, reps: 8,
    guide: 'Ajusta el asiento para situar las empuñaduras a la altura del pecho. Empuja con la espalda apoyada y vuelve de forma controlada.',
  },
  {
    id: 'curl', name: 'Curl de bíceps de pie con mancuernas', muscle: 'Bíceps', equipment: 'Mancuernas', image: '1', load: 18, reps: 12,
    keywords: 'curl con mancuernas supino',
    guide: 'De pie, flexiona los codos y gira las palmas hacia arriba durante la subida. Baja las mancuernas manteniendo los brazos cerca del cuerpo.',
  },
  {
    id: 'jalon', name: 'Jalón al pecho', muscle: 'Espalda', equipment: 'Polea', image: '2', load: 62.5, reps: 10, accessory: 'Barra de jalón',
    guide: 'Ajusta el apoyo de muslos y sujeta la barra. Baja los codos para llevarla hacia la parte alta del pecho y vuelve con control.',
  },
  {
    id: 'prensa', name: 'Prensa de piernas inclinada', muscle: 'Pierna', equipment: 'Máquina', image: '3', load: 145, reps: 10,
    accessory: 'Trineo inclinado de discos', keywords: 'prensa 45 grados leg press cuádriceps',
    guide: 'Apoya la espalda y coloca los pies sobre la plataforma. Flexiona las rodillas con la pelvis apoyada y empuja la plataforma de vuelta.',
  },
  {
    id: 'laterales', name: 'Elevaciones laterales', muscle: 'Hombro', equipment: 'Mancuernas', image: '4', load: 12, reps: 12,
    guide: 'Con los codos ligeramente flexionados, levanta las mancuernas hacia los lados hasta una altura cómoda y bájalas despacio.',
  },
  {
    id: 'triceps', name: 'Extensión de tríceps en polea con barra recta', muscle: 'Tríceps', equipment: 'Polea', image: '5', load: 32.5, reps: 12, accessory: 'Barra recta para polea',
    keywords: 'pushdown extensión tríceps polea alta',
    guide: 'Sujeta la barra corta de la polea alta. Mantén los codos cerca del torso mientras empujas la barra hacia los muslos.',
  },
];

const technogymExercises = [
  {
    id: 'jalon-maquina-pull-down', name: 'Jalón en máquina Pull Down', muscle: 'Espalda', image: 'technogym-pull-down', machine: 'Pull Down',
    keywords: 'pulldown lat dorsal jalón de palancas discos bíceps',
    guide: 'Ajusta el asiento y apoya los muslos bajo el rodillo. Baja las empuñaduras llevando los codos hacia los costados y vuelve con control.',
  },
  {
    id: 'fondos-maquina-sentado', name: 'Fondos de tríceps sentado en máquina', muscle: 'Tríceps', image: 'technogym-seated-dip', machine: 'Seated Dip',
    keywords: 'fondos sentado dip extensión palancas tríceps discos',
    guide: 'Ajusta el asiento y apoya los pies. Empuja las empuñaduras hacia abajo extendiendo los codos y vuelve despacio con el tronco estable.',
  },
  {
    id: 'patada-gluteo-maquina', name: 'Patada de glúteo en máquina', muscle: 'Glúteos', image: 'technogym-rear-kick', machine: 'Rear Kick',
    keywords: 'kickback extensión de cadera glúteos patada unilateral discos',
    guide: 'Apoya los antebrazos y coloca el pie de trabajo en la palanca. Empuja hacia atrás desde la cadera, manteniendo la pelvis estable, y repite con la otra pierna.',
  },
  {
    id: 'sentadilla-hack', name: 'Sentadilla hack en máquina', muscle: 'Pierna', image: 'technogym-hack-squat', machine: 'Hack Squat',
    keywords: 'hack squat sentadilla guiada trineo cuádriceps glúteos discos',
    guide: 'Apoya la espalda y coloca los hombros bajo las almohadillas. Desbloquea el trineo con los pies firmes en la plataforma, flexiona las rodillas y vuelve a subir con control.',
  },
  {
    id: 'extension-piernas-maquina', name: 'Extensión de piernas en máquina', muscle: 'Pierna', image: 'technogym-leg-extension', machine: 'Leg Extension',
    keywords: 'extensión de rodilla cuádriceps extension piernas discos',
    guide: 'Alinea las rodillas con el eje de giro de la máquina y coloca el rodillo delante de la parte baja de las tibias. Extiende ambas rodillas y baja con control.',
  },
  {
    id: 'curl-biceps-maquina', name: 'Curl de bíceps sentado en máquina', muscle: 'Bíceps', image: 'technogym-biceps', machine: 'Biceps',
    keywords: 'curl predicador banco scott curl sentado palancas discos',
    guide: 'Ajusta el asiento para apoyar la parte posterior de los brazos en el cojín. Flexiona los codos sin despegar los brazos del apoyo y baja despacio.',
  },
  {
    id: 'remo-maquina-low-row', name: 'Remo bajo en máquina Low Row', muscle: 'Espalda', image: 'technogym-low-row', machine: 'Low Row',
    keywords: 'remo sentado máquina palancas dorsal trapecio discos',
    guide: 'Ajusta el asiento y apoya el pecho en la almohadilla. Lleva las empuñaduras hacia las costillas bajas y vuelve con control, manteniendo el torso apoyado.',
  },
  {
    id: 'remo-maquina-t-row', name: 'Remo en T con apoyo de pecho', muscle: 'Espalda', image: 'technogym-t-row', machine: 'T-Row Bar',
    keywords: 'remo barra t t bar row dorsal trapecio discos',
    guide: 'Apoya el pecho en el cojín y coloca los pies en la plataforma. Tira de las empuñaduras hacia el torso y baja la palanca con control.',
  },
].map(exercise => ({ ...exercise, equipment: 'Máquina', machine: `Technogym · ${exercise.machine}` }));

const freeExercises = [
  {
    id: 'dominadas-supinas', name: 'Dominadas supinas (chin-ups)', muscle: 'Bíceps', equipment: 'Barra fija', image: 'bar-chinup', bodyweight: true,
    keywords: 'chin up chin ups chinup agarre supino dominadas bíceps dorsal',
    guide: 'Agarra la barra con las palmas hacia ti, a una anchura cómoda. Sube flexionando los codos sin impulso y baja con control. También trabaja la espalda.',
  },
  {
    id: 'flexiones', name: 'Flexiones de brazos', muscle: 'Pecho', equipment: 'Peso corporal', image: 'body-pushup', bodyweight: true,
    keywords: 'flexiones push up push ups lagartijas suelo tríceps',
    guide: 'Apoya las manos cerca de la altura de los hombros y mantén el cuerpo alineado. Dobla los codos para acercar el pecho al suelo y empuja para volver.',
  },
  {
    id: 'peso-muerto-barra', name: 'Peso muerto convencional con barra', muscle: 'Pierna', equipment: 'Barra', image: 'bar-deadlift',
    keywords: 'peso muerto deadlift barra recta glúteos isquiotibiales espalda cadena posterior',
    guide: 'Empieza con la barra cerca de las tibias. Sujétala flexionando caderas y rodillas, y sube extendiendo ambas articulaciones con la barra cerca del cuerpo. Baja con control.',
  },
  {
    id: 'swing-pesa-rusa', name: 'Swing con pesa rusa', muscle: 'Glúteos', equipment: 'Pesa rusa', image: 'kettlebell-swing',
    keywords: 'kettlebell kettbel swings swins swimng swing ruso balanceo de pesa rusa isquiotibiales',
    guide: 'Sujeta la pesa con ambas manos y llévala entre las piernas flexionando la cadera. Extiende la cadera para impulsarla hasta la altura del pecho y acompaña la bajada.',
  },
  {
    id: 'clean-barra', name: 'Clean con barra (cargada completa)', muscle: 'Pierna', equipment: 'Barra', image: 'bar-clean',
    accessory: 'Barra olímpica y discos', keywords: 'cleans squat clean cargadas halterofilia sentadilla frontal cuádriceps glúteos',
    guide: 'Desde el suelo, impulsa la barra extendiendo caderas y rodillas. Mantén la barra cerca del cuerpo y gira los codos hacia delante para recibirla sobre los hombros en una sentadilla frontal profunda. Ponte de pie para terminar.',
  },
  {
    id: 'power-clean-barra', name: 'Power clean con barra', muscle: 'Pierna', equipment: 'Barra', image: 'bar-power-clean',
    accessory: 'Barra olímpica y discos', keywords: 'cleans powerclean cargada de potencia cargadas halterofilia cuádriceps glúteos',
    guide: 'Desde el suelo, impulsa la barra extendiendo caderas y rodillas. Recíbela sobre los hombros con los codos hacia delante y las caderas por encima de las rodillas. Ponte de pie para terminar.',
  },
  {
    id: 'clean-pesa-rusa', name: 'Clean a una mano con pesa rusa', muscle: 'Glúteos', equipment: 'Pesa rusa', image: 'kettlebell-clean',
    keywords: 'cleans kettlebell clean cargada unilateral a un brazo',
    guide: 'Impulsa la pesa desde la cadera y mantenla cerca del tronco. Desliza la mano por el asa para recibirla junto al hombro, apoyada suavemente en el antebrazo. Registra cada brazo como una serie.',
  },
  {
    id: 'muscle-up-barra', name: 'Muscle-up en barra', muscle: 'Espalda', equipment: 'Barra fija', image: 'bar-muscle-up', bodyweight: true,
    keywords: 'bar muscle up muscle ups muscleups musclups dominada con fondo tríceps',
    guide: 'Desde el cuelgue, tira llevando la barra hacia el pecho. Pasa el torso por encima y empuja hasta alcanzar el apoyo. Baja de forma controlada.',
  },
  {
    id: 'sentadilla-peso-corporal', name: 'Sentadilla con peso corporal', muscle: 'Pierna', equipment: 'Peso corporal', image: 'body-squat', bodyweight: true,
    keywords: 'sentadillas squat air squat libre sin peso cuádriceps glúteos',
    guide: 'Coloca los pies firmes en el suelo. Flexiona caderas y rodillas, baja con control y vuelve a levantarte empujando con ambos pies.',
  },
  {
    id: 'zancadas', name: 'Zancadas con peso corporal', muscle: 'Pierna', equipment: 'Peso corporal', image: 'body-lunge', bodyweight: true, alternating: true,
    keywords: 'lunge lunges estocadas desplantes alternas cuádriceps glúteos',
    guide: 'Da un paso hacia delante y flexiona ambas rodillas con el tronco erguido. Empuja con el pie delantero para volver y alterna de pierna.',
  },
  {
    id: 'zancadas-mancuernas', name: 'Zancadas con mancuernas', muscle: 'Pierna', equipment: 'Mancuernas', image: 'db-lunge', dumbbells: 2, alternating: true,
    keywords: 'lunge lunges dumbbell estocadas desplantes alternas cuádriceps glúteos',
    guide: 'Sujeta una mancuerna a cada lado del cuerpo. Da un paso hacia delante y flexiona ambas rodillas. Empuja con el pie delantero para volver y alterna de pierna.',
  },
];

const legMachines = exercisesByEquipment('Máquina', 'Pierna', [
  {
    id: 'prensa-horizontal', name: 'Prensa de piernas horizontal', image: 'machine-horizontal-leg-press',
    accessory: 'Carro horizontal con selector de peso', keywords: 'prensa sentada horizontal leg press cuádriceps selector',
    guide: 'Ajusta el asiento para que los pies queden firmes sobre la plataforma. Empuja con ambos pies manteniendo la pelvis en el respaldo y vuelve flexionando las rodillas con control.',
  },
  {
    id: 'curl-femoral-tumbado', name: 'Curl femoral tumbado en máquina', image: 'machine-lying-leg-curl',
    machine: 'Lying Leg Curl', keywords: 'femoral acostado prono isquiotibiales flexión de rodilla',
    guide: 'Túmbate boca abajo con la pelvis apoyada. Alinea las rodillas con el eje de la máquina y coloca el rodillo por detrás de las piernas, justo por encima de los tobillos. Acerca los talones a los glúteos y baja con control.',
  },
  {
    id: 'curl-femoral-sentado', name: 'Curl femoral sentado en máquina', image: 'machine-seated-leg-curl',
    machine: 'Seated Leg Curl', keywords: 'isquiotibiales flexión de rodilla femoral sentado',
    guide: 'Ajusta el respaldo y alinea las rodillas con el eje de giro. Sujeta los muslos con la almohadilla y coloca el rodillo por detrás de los tobillos. Lleva los talones hacia abajo y atrás y regresa despacio.',
  },
  {
    id: 'abductores-maquina', name: 'Abductores en máquina', muscle: 'Glúteos', image: 'machine-hip-abduction',
    machine: 'Hip Abduction', keywords: 'abducción de cadera apertura de piernas glúteo medio',
    guide: 'Siéntate con la espalda apoyada y coloca las almohadillas por fuera de las rodillas. Separa las piernas con la pelvis estable y vuelve al centro con control.',
  },
  {
    id: 'aductores-maquina', name: 'Aductores en máquina', image: 'machine-hip-adduction',
    machine: 'Hip Adduction', keywords: 'adducción aducción de cadera cierre de piernas muslo interno',
    guide: 'Siéntate con las almohadillas en la cara interna de los muslos. Elige una apertura cómoda y acerca las piernas manteniendo la espalda apoyada. Regresa despacio.',
  },
]);

export const exerciseList = [
  ...initialExercises, ...cableCurls, ...cableExtensions, ...multipower, ...dumbbells, ...otherExercises,
  ...technogymExercises, ...freeExercises, ...legMachines,
];
export const exercises = Object.fromEntries(exerciseList.map(exercise => [exercise.id, exercise]));

function normalize(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function exerciseMatches(exercise, query) {
  const terms = normalize(query).trim().split(/\s+/);
  const text = normalize([exercise.name, exercise.muscle, exercise.equipment, exercise.machine, exercise.accessory, exercise.keywords].join(' '));
  return terms.every(term => text.includes(term));
}
