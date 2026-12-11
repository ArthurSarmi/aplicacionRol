export const ATRIBUTOS_DND = [
  { id: 'FUE', nombre: 'Fuerza' },
  { id: 'DES', nombre: 'Destreza' },
  { id: 'CON', nombre: 'Constitución' },
  { id: 'INT', nombre: 'Inteligencia' },
  { id: 'SAB', nombre: 'Sabiduría' },
  { id: 'CAR', nombre: 'Carisma' },
];

export const ANILLOS_L5R_META = [
  { id: 'tierra', nombre: 'Tierra', enfoque: 'Resistencia, defensa y aplomo' },
  { id: 'agua', nombre: 'Agua', enfoque: 'Adaptación, curación y fluidez' },
  { id: 'fuego', nombre: 'Fuego', enfoque: 'Pasión, precisión e ingenio' },
  { id: 'aire', nombre: 'Aire', enfoque: 'Gracia, sigilo y sutileza cortesana' },
  { id: 'vacio', nombre: 'Vacío', enfoque: 'Intuición, misticismo e iluminación' },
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

export function calcularCostePxAnillo(rangoActual = 1) {
  return (Number(rangoActual || 1) + 1) * 3;
}

export function calcularCostePxHabilidad(rangoActual = 0) {
  return (Number(rangoActual || 0) + 1) * 2;
}

/**
 * Calcula estadísticas derivadas en vivo para D&D 5e en función del equipo equipado.
 */
export function calcularEstadisticasDnd(personaje) {
  const atributos = personaje?.atributos_json || {};
  const recursos = personaje?.recursos_json || {};
  const objetos = personaje?.inventario_json?.objetos || [];
  const nivel = Number(personaje?.nivel_o_rango || 1);

  const modificadores = {};
  ATRIBUTOS_DND.forEach(({ id }) => {
    modificadores[id] = calcularModificadorDnd(atributos[id] ?? 10);
  });

  const competencia = calcularCompetenciaDnd(nivel);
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

  const caTotal = caBase + bonosCa;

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

  const pvActual = Number(recursos.pv_actual ?? 10);
  const pvMax = Math.max(1, Number(recursos.pv_max ?? 10));
  const alertaCritica = pvActual / pvMax <= 0.3;

  return {
    sistema: 'dnd5e',
    nivel,
    competencia,
    modificadores,
    caTotal,
    armaduraEquipada: armaduraEquipada?.nombre || 'Sin armadura',
    bonosCa,
    iniciativa: modificadores.DES,
    velocidad: Number(atributos.velocidad || 30),
    pvActual,
    pvMax,
    alertaCritica,
    ataquesRapidos,
  };
}

/**
 * Calcula estadísticas derivadas en vivo para La Leyenda de los 5 Anillos (L5R).
 */
export function calcularEstadisticasL5r(personaje) {
  const atributos = personaje?.atributos_json || {};
  const recursos = personaje?.recursos_json || {};
  const objetos = personaje?.inventario_json?.objetos || [];
  const anillos = {
    tierra: Number(atributos.anillos?.tierra ?? 2),
    agua: Number(atributos.anillos?.agua ?? 2),
    fuego: Number(atributos.anillos?.fuego ?? 2),
    aire: Number(atributos.anillos?.aire ?? 2),
    vacio: Number(atributos.anillos?.vacio ?? 2),
  };

  const aguanteMax = (anillos.tierra + anillos.fuego) * 2;
  const composturaMax = (anillos.tierra + anillos.agua) * 2;
  const concentracion = anillos.tierra + anillos.fuego;
  const vigilancia = Math.ceil((anillos.aire + anillos.agua) / 2);

  const equipados = objetos.filter((o) => o.equipado);
  const defensaFisica = equipados.reduce(
    (acc, o) =>
      acc + Number(o.bonificador_defensa || o.resistencia_fisica || o.bonificador_ca || 0),
    0
  );

  const fatigaActual = Number(recursos.fatiga_actual ?? 0);
  const confusionActual = Number(recursos.confusion_actual ?? 0);
  const alertaCritica =
    fatigaActual >= Math.ceil(aguanteMax * 0.75) ||
    confusionActual >= Math.ceil(composturaMax * 0.75);

  const armasEquipadas = equipados
    .filter((o) => o.tipo === 'arma')
    .map((arma) => ({
      id: arma.id,
      nombre: arma.nombre,
      danoBase: Number(arma.dano_base ?? 4),
      letalidad: Number(arma.letalidad ?? 4),
      alcance: Number(arma.alcance ?? 1),
    }));

  return {
    sistema: 'l5r',
    rango: Number(personaje?.nivel_o_rango || 1),
    anillos,
    aguanteMax,
    composturaMax,
    concentracion,
    vigilancia,
    defensaFisica,
    fatigaActual,
    confusionActual,
    alertaCritica,
    armasEquipadas,
  };
}

/**
 * Simula una tirada de dados de Anillo (d6) + Habilidad (d12) de L5R.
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
    dano_base: m.dano_base !== undefined ? Number(m.dano_base) : undefined,
    letalidad: m.letalidad !== undefined ? Number(m.letalidad) : undefined,
    alcance: m.alcance !== undefined ? Number(m.alcance) : undefined,
  };
}
