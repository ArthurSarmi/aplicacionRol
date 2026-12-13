export const ATRIBUTOS_DND = [
  { id: 'FUE', nombre: 'Fuerza' },
  { id: 'DES', nombre: 'Destreza' },
  { id: 'CON', nombre: 'Constitución' },
  { id: 'INT', nombre: 'Inteligencia' },
  { id: 'SAB', nombre: 'Sabiduría' },
  { id: 'CAR', nombre: 'Carisma' },
];

export const HABILIDADES_DND = [
  { id: 'acrobacias', nombre: 'Acrobacias', atributo: 'DES' },
  { id: 'atletismo', nombre: 'Atletismo', atributo: 'FUE' },
  { id: 'arcano', nombre: 'C. Arcano', atributo: 'INT' },
  { id: 'engano', nombre: 'Engaño', atributo: 'CAR' },
  { id: 'historia', nombre: 'Historia', atributo: 'INT' },
  { id: 'interpretacion', nombre: 'Interpretación', atributo: 'CAR' },
  { id: 'intimidacion', nombre: 'Intimidación', atributo: 'CAR' },
  { id: 'investigacion', nombre: 'Investigación', atributo: 'INT' },
  { id: 'juego_manos', nombre: 'Juego de Manos', atributo: 'DES' },
  { id: 'medicina', nombre: 'Medicina', atributo: 'SAB' },
  { id: 'naturaleza', nombre: 'Naturaleza', atributo: 'INT' },
  { id: 'percepcion', nombre: 'Percepción', atributo: 'SAB' },
  { id: 'perspicacia', nombre: 'Perspicacia', atributo: 'SAB' },
  { id: 'persuasion', nombre: 'Persuasión', atributo: 'CAR' },
  { id: 'religion', nombre: 'Religión', atributo: 'INT' },
  { id: 'sigilo', nombre: 'Sigilo', atributo: 'DES' },
  { id: 'supervivencia', nombre: 'Supervivencia', atributo: 'SAB' },
  { id: 'trato_animales', nombre: 'Trato con Animales', atributo: 'SAB' },
];

export const ESTADOS_DND_COMUNES = [
  'Agarrado',
  'Asustado',
  'Aturdido',
  'Cegado',
  'Derribado',
  'Envenenado',
  'Hechizado',
  'Incapacitado',
  'Inconsciente',
  'Invisible',
  'Paralizado',
  'Petrificado',
  'Restrictivo',
  'Sordo',
];

export const ANILLOS_L5R_META = [
  {
    id: 'tierra',
    nombre: 'Tierra',
    enfoque: 'Resistencia física y entereza mental',
    rasgos: [
      { id: 'resistencia', nombre: 'Resistencia' },
      { id: 'voluntad', nombre: 'Voluntad' },
    ],
  },
  {
    id: 'agua',
    nombre: 'Agua',
    enfoque: 'Fuerza bruta y percepción aguda',
    rasgos: [
      { id: 'fuerza', nombre: 'Fuerza' },
      { id: 'percepcion', nombre: 'Percepción' },
    ],
  },
  {
    id: 'fuego',
    nombre: 'Fuego',
    enfoque: 'Destreza marcial e ingenio',
    rasgos: [
      { id: 'agilidad', nombre: 'Agilidad' },
      { id: 'inteligencia', nombre: 'Inteligencia' },
    ],
  },
  {
    id: 'aire',
    nombre: 'Aire',
    enfoque: 'Reflejos en combate y gracia cortesana',
    rasgos: [
      { id: 'reflejos', nombre: 'Reflejos' },
      { id: 'consciencia', nombre: 'Consciencia' },
    ],
  },
  {
    id: 'vacio',
    nombre: 'Vacío',
    enfoque: 'Intuición, misticismo e iluminación',
    rasgos: [],
  },
];

export const RASGOS_L5A_LISTA = [
  { id: 'resistencia', nombre: 'Resistencia', anillo: 'tierra' },
  { id: 'voluntad', nombre: 'Voluntad', anillo: 'tierra' },
  { id: 'fuerza', nombre: 'Fuerza', anillo: 'agua' },
  { id: 'percepcion', nombre: 'Percepción', anillo: 'agua' },
  { id: 'agilidad', nombre: 'Agilidad', anillo: 'fuego' },
  { id: 'inteligencia', nombre: 'Inteligencia', anillo: 'fuego' },
  { id: 'reflejos', nombre: 'Reflejos', anillo: 'aire' },
  { id: 'consciencia', nombre: 'Consciencia', anillo: 'aire' },
  { id: 'vacio', nombre: 'Vacío', anillo: 'vacio' },
];

export const HABILIDADES_L5A_4E_CATALOGO = [
  // Nobles
  { id: 'hab-actuacion', nombre: 'Actuación', categoria: 'Noble', rasgo: 'consciencia' },
  { id: 'hab-caligrafia', nombre: 'Caligrafía', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-lore-bushido', nombre: 'Conocimiento: Bushido', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-lore-heraldica', nombre: 'Conocimiento: Heráldica', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-lore-historia', nombre: 'Conocimiento: Historia', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-lore-leyes', nombre: 'Conocimiento: Leyes', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-lore-naturaleza', nombre: 'Conocimiento: Naturaleza', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-lore-sombras', nombre: 'Conocimiento: Tierras Sombrías', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-lore-teologia', nombre: 'Conocimiento: Teología', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-cortesano', nombre: 'Cortesano', categoria: 'Noble', rasgo: 'consciencia' },
  { id: 'hab-etiqueta', nombre: 'Etiqueta', categoria: 'Noble', rasgo: 'consciencia' },
  { id: 'hab-investigacion', nombre: 'Investigación', categoria: 'Noble', rasgo: 'percepcion' },
  { id: 'hab-juegos', nombre: 'Juegos', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-medicina', nombre: 'Medicina', categoria: 'Noble', rasgo: 'inteligencia' },
  { id: 'hab-meditacion', nombre: 'Meditación', categoria: 'Noble', rasgo: 'vacio' },
  { id: 'hab-sinceridad', nombre: 'Sinceridad', categoria: 'Noble', rasgo: 'consciencia' },
  { id: 'hab-batalla', nombre: 'Batalla', categoria: 'Noble', rasgo: 'percepcion' },
  // Bugei
  { id: 'hab-armas-asta', nombre: 'Armas de Asta', categoria: 'Bugei', rasgo: 'agilidad' },
  { id: 'hab-armas-cadena', nombre: 'Armas de Cadena', categoria: 'Bugei', rasgo: 'agilidad' },
  { id: 'hab-armas-pesadas', nombre: 'Armas Pesadas', categoria: 'Bugei', rasgo: 'agilidad' },
  { id: 'hab-atletismo', nombre: 'Atletismo', categoria: 'Bugei', rasgo: 'fuerza' },
  { id: 'hab-caza', nombre: 'Caza', categoria: 'Bugei', rasgo: 'percepcion' },
  { id: 'hab-cuchillos', nombre: 'Cuchillos', categoria: 'Bugei', rasgo: 'agilidad' },
  { id: 'hab-defensa', nombre: 'Defensa', categoria: 'Bugei', rasgo: 'reflejos' },
  { id: 'hab-equitacion', nombre: 'Equitación', categoria: 'Bugei', rasgo: 'agilidad' },
  { id: 'hab-iaijutsu', nombre: 'Iaijutsu', categoria: 'Bugei', rasgo: 'reflejos' },
  { id: 'hab-jiujutsu', nombre: 'Jiujutsu', categoria: 'Bugei', rasgo: 'agilidad' },
  { id: 'hab-kenjutsu', nombre: 'Kenjutsu', categoria: 'Bugei', rasgo: 'agilidad' },
  { id: 'hab-kyujutsu', nombre: 'Kyujutsu (Arco)', categoria: 'Bugei', rasgo: 'reflejos' },
  { id: 'hab-lanzas', nombre: 'Lanzas', categoria: 'Bugei', rasgo: 'agilidad' },
  { id: 'hab-ninjutsu', nombre: 'Ninjutsu', categoria: 'Bugei', rasgo: 'agilidad' },
  // Mercader
  { id: 'hab-comercio', nombre: 'Comercio', categoria: 'Mercader', rasgo: 'inteligencia' },
  { id: 'hab-ingenieria', nombre: 'Ingeniería', categoria: 'Mercader', rasgo: 'inteligencia' },
  { id: 'hab-navegacion', nombre: 'Navegación', categoria: 'Mercader', rasgo: 'inteligencia' },
  { id: 'hab-oficio', nombre: 'Oficio', categoria: 'Mercader', rasgo: 'inteligencia' },
  { id: 'hab-trato-animales', nombre: 'Trato con Animales', categoria: 'Mercader', rasgo: 'consciencia' },
  // Bajas
  { id: 'hab-falsificacion', nombre: 'Falsificación', categoria: 'Baja', rasgo: 'inteligencia' },
  { id: 'hab-intimidacion', nombre: 'Intimidación', categoria: 'Baja', rasgo: 'consciencia' },
  { id: 'hab-juego-manos', nombre: 'Juego de Manos', categoria: 'Baja', rasgo: 'agilidad' },
  { id: 'hab-sigilo', nombre: 'Sigilo', categoria: 'Baja', rasgo: 'agilidad' },
  { id: 'hab-tentacion', nombre: 'Tentación', categoria: 'Baja', rasgo: 'consciencia' },
  { id: 'hab-venenos', nombre: 'Venenos', categoria: 'Baja', rasgo: 'inteligencia' },
];

export function calcularModificadorDnd(valor = 10) {
  return Math.floor((Number(valor || 10) - 10) / 2);
}

export function formatearModificador(mod = 0) {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function calcularCompetenciaDnd(nivel = 1) {
  return Math.ceil(Math.max(1, Number(nivel || 1)) / 4) + 1;
}

export function calcularCostePxRasgo4e(valorActual = 2) {
  return (Number(valorActual || 2) + 1) * 4;
}

export function calcularCostePxVacio4e(valorActual = 2) {
  return (Number(valorActual || 2) + 1) * 6;
}

export function calcularCostePxHabilidad4e(rangoActual = 0) {
  return Number(rangoActual || 0) + 1;
}

// Mantenidos por compatibilidad
export function calcularCostePxAnillo(rangoActual = 1) {
  return (Number(rangoActual || 1) + 1) * 4;
}

export function calcularCostePxHabilidad(rangoActual = 0) {
  return Number(rangoActual || 0) + 1;
}

/**
 * Calcula estadísticas derivadas completas de D&D 5e (ficha estándar).
 */
export function calcularEstadisticasDnd(personaje) {
  const atributos = personaje?.atributos_json || {};
  const recursos = personaje?.recursos_json || {};
  const habilidadesJson = personaje?.habilidades_json || {};
  const objetos = personaje?.inventario_json?.objetos || [];
  const nivel = Math.max(1, Math.min(20, Number(personaje?.nivel_o_rango || 1)));

  const modificadores = {};
  ATRIBUTOS_DND.forEach(({ id }) => {
    modificadores[id] = calcularModificadorDnd(atributos[id] ?? 10);
  });

  const competencia = calcularCompetenciaDnd(nivel);
  const salvacionesRaw = atributos.salvaciones || {};
  const salvaciones = {};
  ATRIBUTOS_DND.forEach(({ id }) => {
    const competente = Boolean(salvacionesRaw[id]);
    salvaciones[id] = {
      competente,
      bono: modificadores[id] + (competente ? competencia : 0),
    };
  });

  const compHabRaw =
    atributos.habilidades_competencias ||
    (!Array.isArray(habilidadesJson) ? habilidadesJson.habilidades_competencias : null) ||
    {};
  const habilidades = HABILIDADES_DND.map((hab) => {
    const nivelComp = compHabRaw[hab.id] || 'ninguna';
    const mult = nivelComp === 'pericia' ? 2 : nivelComp === 'competente' ? 1 : 0;
    return {
      ...hab,
      nivelCompetencia: nivelComp,
      bono: (modificadores[hab.atributo] ?? 0) + mult * competencia,
    };
  });

  const percepcionHab = habilidades.find((h) => h.id === 'percepcion');
  const percepcionPasiva = 10 + (percepcionHab?.bono ?? modificadores.SAB ?? 0);

  const equipados = objetos.filter((o) => o.equipado);

  // Cálculo automático de Clase de Armadura (CA)
  const armaduraEquipada = equipados.find((o) => o.tipo === 'armadura');
  let caBase = 10 + modificadores.DES;
  if (armaduraEquipada) {
    const base = Number(armaduraEquipada.ca_base || 10);
    const maxDes =
      armaduraEquipada.max_mod_des !== undefined
        ? Number(armaduraEquipada.max_mod_des)
        : 99;
    caBase = base + Math.min(modificadores.DES, maxDes);
  }

  const bonosCa = equipados
    .filter((o) => o.tipo !== 'armadura')
    .reduce((acc, o) => acc + Number(o.bonificador_ca || 0), 0);

  const caTotal = caBase + bonosCa + Number(atributos.bono_ca_extra || 0);

  // Botones de ataque y daño rápido desde armas equipadas
  const ataquesRapidos = equipados
    .filter((o) => o.tipo === 'arma')
    .map((arma) => {
      const atr = arma.atributo === 'DES' ? 'DES' : 'FUE';
      const modAtr = modificadores[atr] ?? 0;
      const bonoAtaque =
        competencia + modAtr + Number(arma.bonificador_ataque || 0);
      const dadoDano = arma.dado_dano || '1d6';
      const formulaAtaque = `1d20${formatearModificador(bonoAtaque)}`;
      const formulaDano =
        modAtr !== 0 ? `${dadoDano}${formatearModificador(modAtr)}` : dadoDano;

      return {
        id: arma.id,
        nombre: arma.nombre,
        atributo: atr,
        bonoAtaque,
        formulaAtaque,
        formulaDano,
        tipoDano: arma.tipo_dano || 'físico',
      };
    });

  // Aptitud mágica
  const aptitudMagica = atributos.aptitud_magica || 'INT';
  const modMagia = modificadores[aptitudMagica] ?? 0;
  const cdConjuros = 8 + competencia + modMagia;
  const bonoAtaqueConjuros = competencia + modMagia;

  const pvActual = Number(recursos.pv_actual ?? 10);
  const pvMax = Math.max(1, Number(recursos.pv_max ?? 10));
  const pvTemporal = Math.max(0, Number(recursos.pv_temporal ?? 0));
  const alertaCritica = pvActual / pvMax <= 0.3;

  return {
    sistema: 'dnd5e',
    nivel,
    competencia,
    inspiracion: Boolean(recursos.inspiracion),
    modificadores,
    salvaciones,
    habilidades,
    percepcionPasiva,
    caTotal,
    armaduraEquipada: armaduraEquipada?.nombre || 'Sin armadura',
    bonosCa,
    iniciativa: modificadores.DES + Number(atributos.bono_iniciativa || 0),
    velocidad: Number(atributos.velocidad || 30),
    pvActual,
    pvMax,
    pvTemporal,
    dadosGolpeTipo: recursos.dados_golpe_tipo || 'd8',
    dadosGolpeActual: Number(recursos.dados_golpe_actual ?? nivel),
    dadosGolpeMax: Number(recursos.dados_golpe_max ?? nivel),
    muerteExitos: Math.min(3, Math.max(0, Number(recursos.muerte_exitos ?? 0))),
    muerteFallos: Math.min(3, Math.max(0, Number(recursos.muerte_fallos ?? 0))),
    estados: Array.isArray(recursos.estados) ? recursos.estados : [],
    aptitudMagica,
    cdConjuros,
    bonoAtaqueConjuros,
    alertaCritica,
    ataquesRapidos,
  };
}

/**
 * Calcula estadísticas derivadas completas para La Leyenda de los 5 Anillos (4ª Edición).
 */
export function calcularEstadisticasL5r(personaje) {
  const atributos = personaje?.atributos_json || {};
  const recursos = personaje?.recursos_json || {};
  const habilidadesJson = personaje?.habilidades_json || {};
  const objetos = personaje?.inventario_json?.objetos || [];

  const rasgosRaw = atributos.rasgos || {};
  const anillosLegacy = atributos.anillos || {};

  const rasgos = {
    resistencia: Number(rasgosRaw.resistencia ?? anillosLegacy.tierra ?? 2),
    voluntad: Number(rasgosRaw.voluntad ?? anillosLegacy.tierra ?? 2),
    fuerza: Number(rasgosRaw.fuerza ?? anillosLegacy.agua ?? 2),
    percepcion: Number(rasgosRaw.percepcion ?? anillosLegacy.agua ?? 2),
    agilidad: Number(rasgosRaw.agilidad ?? anillosLegacy.fuego ?? 2),
    inteligencia: Number(rasgosRaw.inteligencia ?? anillosLegacy.fuego ?? 2),
    reflejos: Number(rasgosRaw.reflejos ?? anillosLegacy.aire ?? 2),
    consciencia: Number(rasgosRaw.consciencia ?? anillosLegacy.aire ?? 2),
    vacio: Number(rasgosRaw.vacio ?? anillosLegacy.vacio ?? 2),
  };

  const anillos = {
    tierra: Math.min(rasgos.resistencia, rasgos.voluntad),
    agua: Math.min(rasgos.fuerza, rasgos.percepcion),
    fuego: Math.min(rasgos.agilidad, rasgos.inteligencia),
    aire: Math.min(rasgos.reflejos, rasgos.consciencia),
    vacio: rasgos.vacio,
  };

  const habilidadesLista = Array.isArray(atributos.habilidades_lista)
    ? atributos.habilidades_lista
    : Array.isArray(habilidadesJson?.habilidades_lista)
      ? habilidadesJson.habilidades_lista
      : Object.entries(atributos.habilidades_rango || {}).map(([nombre, rango]) => ({
          id: `hab-${nombre.toLowerCase().replace(/\s+/g, '-')}`,
          nombre,
          rango: Number(rango || 1),
          rasgo: 'agilidad',
          es_escuela: true,
          enfasis: '',
        }));

  const sumaAnillos =
    anillos.tierra + anillos.agua + anillos.fuego + anillos.aire + anillos.vacio;
  const sumaHabilidades = habilidadesLista.reduce(
    (acc, h) => acc + Number(h.rango || 0),
    0
  );
  const reconocimiento =
    sumaAnillos * 10 +
    sumaHabilidades +
    Number(atributos.bono_reconocimiento || 0);

  const rangoReconocimiento =
    reconocimiento < 150
      ? 1
      : 2 + Math.floor((reconocimiento - 150) / 25);

  // Niveles de Heridas L5A 4ª Ed. (basado en Tierra)
  const t = Math.max(1, anillos.tierra);
  const nivelesDefinicion = [
    { nombre: 'Sano', penalizacion: 0, incremento: t * 5 },
    { nombre: 'Rasguñado', penalizacion: 3, incremento: t * 2 },
    { nombre: 'Lisiado', penalizacion: 5, incremento: t * 2 },
    { nombre: 'Herido', penalizacion: 10, incremento: t * 2 },
    { nombre: 'Malherido', penalizacion: 15, incremento: t * 2 },
    { nombre: 'Incapacitado', penalizacion: 20, incremento: t * 2 },
    { nombre: 'Abatido', penalizacion: 40, incremento: t * 2 },
    { nombre: 'Muerto', penalizacion: 99, incremento: t * 2 },
  ];

  let acumulado = 0;
  const nivelesHerida = nivelesDefinicion.map((niv) => {
    acumulado += niv.incremento;
    return { ...niv, umbralMax: acumulado };
  });

  const heridasActuales = Math.max(
    0,
    Number(recursos.heridas_actuales ?? recursos.fatiga_actual ?? 0)
  );
  const heridasMax = acumulado;
  const nivelHeridaActual =
    nivelesHerida.find((n) => heridasActuales <= n.umbralMax) ||
    nivelesHerida[nivelesHerida.length - 1];
  const penalizacionHeridas = nivelHeridaActual.penalizacion;

  // Defensa (NO de Armadura)
  const equipados = objetos.filter((o) => o.equipado);
  const bonoArmadura = equipados.reduce(
    (acc, o) =>
      acc +
      Number(o.bonificador_defensa || o.resistencia_fisica || o.bonificador_ca || 0),
    0
  );
  const reduccionArmadura = equipados.reduce(
    (acc, o) => acc + Number(o.reduccion_dano || 0),
    0
  );
  const noArmaduraBase = rasgos.reflejos * 5 + 5;
  const bonoNoExtra = Number(atributos.bono_no_armadura || 0);
  const noArmaduraTotal = noArmaduraBase + bonoArmadura + bonoNoExtra;

  // Iniciativa L5A 4e: (Rango de Reconocimiento + Reflejos)g(Reflejos)
  const iniciativaTirar = rangoReconocimiento + rasgos.reflejos;
  const iniciativaGuardar = rasgos.reflejos;

  const ritmoCuracion = rasgos.resistencia * 2 + rangoReconocimiento;

  const vacioMax = anillos.vacio;
  const vacioActual = Math.min(
    vacioMax,
    Math.max(0, Number(recursos.vacio_actual ?? vacioMax))
  );

  const alertaCritica = penalizacionHeridas >= 15;

  const armasEquipadas = equipados
    .filter((o) => o.tipo === 'arma')
    .map((arma) => {
      const dmgRoll = Number(arma.dano_base ?? 3) + (arma.es_arco ? 0 : rasgos.fuerza);
      const dmgKeep = Number(arma.letalidad ?? 2);
      return {
        id: arma.id,
        nombre: arma.nombre,
        danoBase: Number(arma.dano_base ?? 3),
        letalidad: dmgKeep,
        danoTirar: dmgRoll,
        danoGuardar: dmgKeep,
        formulaDano: `${dmgRoll}g${dmgKeep}`,
        alcance: Number(arma.alcance ?? 1),
      };
    });

  return {
    sistema: 'l5r',
    rango: Number(personaje?.nivel_o_rango || rangoReconocimiento || 1),
    rasgos,
    anillos,
    habilidadesLista,
    reconocimiento,
    rangoReconocimiento,
    honor: Number(atributos.honor ?? 5.0),
    gloria: Number(atributos.gloria ?? 1.0),
    estatus: Number(atributos.estatus ?? 1.0),
    mancha: Number(atributos.mancha ?? 0.0),
    vacioActual,
    vacioMax,
    noArmaduraBase,
    bonoArmadura,
    bonoNoExtra,
    noArmaduraTotal,
    reduccionArmadura,
    iniciativaTirar,
    iniciativaGuardar,
    heridasActuales,
    heridasMax,
    nivelesHerida,
    nivelHeridaActual,
    penalizacionHeridas,
    ritmoCuracion,
    alertaCritica,
    armasEquipadas,
    // Alias de compatibilidad
    aguanteMax: heridasMax,
    composturaMax: anillos.tierra * 5,
    concentracion: iniciativaTirar,
    vigilancia: Math.ceil((anillos.aire + anillos.agua) / 2),
    defensaFisica: noArmaduraTotal,
    fatigaActual: heridasActuales,
    confusionActual: Number(recursos.confusion_actual ?? 0),
  };
}

/**
 * Simula una tirada Roll & Keep (XgG) de L5A 4ª Edición con d10 explosivos.
 */
export function lanzarDadosL5a4e(
  tirar = 3,
  guardar = 2,
  explosivoEn = 10,
  modificador = 0
) {
  const numTirar = Math.max(1, Math.min(15, Number(tirar || 1)));
  const numGuardar = Math.max(1, Math.min(numTirar, Number(guardar || 1)));
  const umbral = Math.max(8, Math.min(10, Number(explosivoEn || 10)));

  const dados = [];
  let explosiones = 0;

  for (let i = 0; i < numTirar; i += 1) {
    let sumaDado = 0;
    let ultimo = 10;
    let iter = 0;
    do {
      ultimo = Math.floor(Math.random() * 10) + 1;
      sumaDado += ultimo;
      if (ultimo >= umbral) explosiones += 1;
      iter += 1;
    } while (ultimo >= umbral && iter < 8);
    dados.push(sumaDado);
  }

  const ordenados = [...dados].sort((a, b) => b - a);
  const guardados = ordenados.slice(0, numGuardar);
  const totalDados = guardados.reduce((acc, v) => acc + v, 0);
  const total = totalDados + Number(modificador || 0);

  return {
    formula: `${numTirar}g${numGuardar}${modificador ? formatearModificador(modificador) : ''}`,
    dados,
    guardados,
    modificador: Number(modificador || 0),
    total,
    explosiones,
    esCritico: explosiones >= 2,
    esPifia: total <= numGuardar * 2,
  };
}

/**
 * Simula una tirada de dados de Anillo (d6) + Habilidad (d12) (usado en lanzador genérico).
 */
export function lanzarDadosL5r(dadosAnillo = 2, dadosHabilidad = 1) {
  const carasAnillo = [
    { texto: 'Vacío', exitos: 0, oportunidad: 0, confusion: 0 },
    { texto: 'Oportunidad + Confusión', exitos: 0, oportunidad: 1, confusion: 1 },
    { texto: 'Oportunidad', exitos: 0, oportunidad: 1, confusion: 0 },
    { texto: 'Éxito + Confusión', exitos: 1, oportunidad: 0, confusion: 1 },
    { texto: 'Éxito', exitos: 1, oportunidad: 0, confusion: 0 },
    { texto: 'Éxito Explosivo + Confusión', exitos: 1, oportunidad: 0, confusion: 1, explosivo: true },
  ];

  const carasHabilidad = [
    { texto: 'Vacío', exitos: 0, oportunidad: 0, confusion: 0 },
    { texto: 'Vacío', exitos: 0, oportunidad: 0, confusion: 0 },
    { texto: 'Oportunidad', exitos: 0, oportunidad: 1, confusion: 0 },
    { texto: 'Oportunidad', exitos: 0, oportunidad: 1, confusion: 0 },
    { texto: 'Oportunidad', exitos: 0, oportunidad: 1, confusion: 0 },
    { texto: 'Éxito + Confusión', exitos: 1, oportunidad: 0, confusion: 1 },
    { texto: 'Éxito + Confusión', exitos: 1, oportunidad: 0, confusion: 1 },
    { texto: 'Éxito', exitos: 1, oportunidad: 0, confusion: 0 },
    { texto: 'Éxito', exitos: 1, oportunidad: 0, confusion: 0 },
    { texto: 'Éxito + Oportunidad', exitos: 1, oportunidad: 1, confusion: 0 },
    { texto: 'Éxito Explosivo + Confusión', exitos: 1, oportunidad: 0, confusion: 1, explosivo: true },
    { texto: 'Éxito Explosivo', exitos: 1, oportunidad: 0, confusion: 0, explosivo: true },
  ];

  const resultados = [];
  for (let i = 0; i < Math.max(1, dadosAnillo); i += 1) {
    const cara = carasAnillo[Math.floor(Math.random() * carasAnillo.length)];
    resultados.push({ tipo: 'Anillo', ...cara });
  }
  for (let i = 0; i < Math.max(0, dadosHabilidad); i += 1) {
    const cara = carasHabilidad[Math.floor(Math.random() * carasHabilidad.length)];
    resultados.push({ tipo: 'Habilidad', ...cara });
  }

  return {
    formula: `${dadosAnillo} Anillo + ${dadosHabilidad} Habilidad`,
    resultados,
    exitos: resultados.reduce((acc, r) => acc + r.exitos, 0),
    oportunidades: resultados.reduce((acc, r) => acc + r.oportunidad, 0),
    confusion: resultados.reduce((acc, r) => acc + r.confusion, 0),
    explosivos: resultados.filter((r) => r.explosivo).length,
  };
}

/**
 * Convierte una entrada de equipo de manuales_entradas en objeto estructurado de inventario.
 */
export function construirObjetoDesdeManual(entrada) {
  const m = entrada?.datos_mecanicos_json || {};
  const tipo =
    m.tipo_equipo ||
    (m.ca_base ? 'armadura' : m.dado_dano || m.dano_base ? 'arma' : 'objeto');

  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    entrada_id: entrada.id,
    nombre: entrada.titulo,
    tipo,
    equipado: false,
    dado_dano: m.dado_dano || undefined,
    tipo_dano: m.tipo_dano || undefined,
    atributo: m.atributo || 'FUE',
    bonificador_ataque: m.bonificador_ataque ?? 0,
    ca_base: m.ca_base !== undefined ? Number(m.ca_base) : undefined,
    max_mod_des: m.max_mod_des !== undefined ? Number(m.max_mod_des) : undefined,
    bonificador_ca:
      m.bonificador_ca !== undefined ? Number(m.bonificador_ca) : undefined,
    bonificador_defensa:
      m.bonificador_defensa !== undefined
        ? Number(m.bonificador_defensa)
        : m.resistencia_fisica !== undefined
          ? Number(m.resistencia_fisica)
          : undefined,
    reduccion_dano:
      m.reduccion_dano !== undefined ? Number(m.reduccion_dano) : undefined,
    dano_base: m.dano_base !== undefined ? Number(m.dano_base) : undefined,
    letalidad: m.letalidad !== undefined ? Number(m.letalidad) : undefined,
    alcance: m.alcance !== undefined ? Number(m.alcance) : undefined,
  };
}
