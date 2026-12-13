import fs from 'node:fs';
import path from 'node:path';
import {
  COND_ES,
  EQUIP_CAT_ES,
  EQUIP_NAME_ES,
  RACE_INFO_ES,
  RULES_ES,
  SIZE_ES,
  UNIT_ES,
  WEAPON_PROP_ES,
} from './dnd5e-es-dict.mjs';

const workspace = process.cwd();
const srdDir = path.join(workspace, 'docs/fuentes/dnd5e-srd');
const srdEsDir = path.join(workspace, 'docs/fuentes/dnd5e-srd-es');
const outSqlPath = path.join(workspace, 'supabase/migrations/06_manuales_reales_dnd5e.sql');

const loadJson = (name) => JSON.parse(fs.readFileSync(path.join(srdDir, name), 'utf8'));
const loadEsJson = (name) => JSON.parse(fs.readFileSync(path.join(srdEsDir, name), 'utf8'));

const ABILITY_ES = {
  STR: 'FUE',
  DEX: 'DES',
  CON: 'CON',
  INT: 'INT',
  WIS: 'SAB',
  CHA: 'CAR',
};

const CLASS_ES = {
  Barbarian: 'Bárbaro',
  Bard: 'Bardo',
  Cleric: 'Clérigo',
  Druid: 'Druida',
  Fighter: 'Guerrero',
  Monk: 'Monje',
  Paladin: 'Paladín',
  Ranger: 'Explorador',
  Rogue: 'Pícaro',
  Sorcerer: 'Hechicero',
  Warlock: 'Brujo',
  Wizard: 'Mago',
};

const RACE_ES = {
  Dragonborn: 'Dracónido',
  Dwarf: 'Enano',
  Elf: 'Elfo',
  Gnome: 'Gnomo',
  'Half-Elf': 'Semielfo',
  Halfling: 'Mediano',
  'Half-Orc': 'Semiorco',
  Human: 'Humano',
  Tiefling: 'Tiefling',
};

const SCHOOL_ES = {
  Abjuration: 'Abjuración',
  Conjuration: 'Conjuración',
  Divination: 'Adivinación',
  Enchantment: 'Encantamiento',
  Evocation: 'Evocación',
  Illusion: 'Ilusión',
  Necromancy: 'Nigromancia',
  Transmutation: 'Transmutación',
};

const DAMAGE_ES = {
  Acid: 'Ácido',
  Bludgeoning: 'Contundente',
  Cold: 'Frío',
  Fire: 'Fuego',
  Force: 'Fuerza',
  Lightning: 'Relámpago',
  Necrotic: 'Necrótico',
  Piercing: 'Perforante',
  Poison: 'Veneno',
  Psychic: 'Psíquico',
  Radiant: 'Radiante',
  Slashing: 'Cortante',
  Thunder: 'Trueno',
};

const ARMOR_CAT_ES = {
  Light: 'ligera',
  Medium: 'media',
  Heavy: 'pesada',
  Shield: 'escudo',
};

const entries = [];
let seq = 1;
const nextUuid = () => {
  const hex = (seq++).toString(16).padStart(12, '0');
  return `22222222-0000-4000-8000-${hex}`;
};

// 1. CLASES (12) — desde SRD español
for (const c of loadEsJson('5e-SRD-Classes.json')) {
  const nombre = CLASS_ES[c.name] || c.name;
  const salvaciones = (c.saving_throws || []).map((s) => ABILITY_ES[s.name] || s.name);
  const competencias = (c.proficiencies || []).map((p) => p.name);
  const subclases = (c.subclasses || []).map((s) => s.name);
  const resumen = `Clase de D&D 5e (SRD). Dado de golpe d${c.hit_die}. Salvaciones: ${salvaciones.join(', ')}.`;
  const contenido = [
    `### ${nombre} (${c.name})`,
    `* **Dado de golpe:** \`d${c.hit_die}\``,
    `* **Tiradas de salvación:** ${salvaciones.join(', ') || 'Ninguna'}`,
    `* **Competencias iniciales:** ${competencias.join(', ') || 'Ninguna'}`,
    subclases.length ? `* **Subclase SRD:** ${subclases.join(', ')}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  entries.push({
    id: nextUuid(),
    sistema_juego: 'dnd5e',
    categoria: 'clase',
    titulo: `${nombre} (SRD)`,
    resumen,
    contenido_md: contenido,
    datos_mecanicos_json: {
      fuente: 'SRD 5.1',
      nombre_original: c.name,
      dado_golpe: `d${c.hit_die}`,
      pv_base: c.hit_die,
      salvaciones,
    },
  });
}

// 2. RAZAS (9)
for (const r of loadJson('5e-SRD-Races.json')) {
  const nombre = RACE_ES[r.name] || r.name;
  const tamanoEs = SIZE_ES[r.size] || r.size;
  const infoEs = RACE_INFO_ES[r.name] || {};
  const bonos = {};
  for (const ab of r.ability_bonuses || []) {
    const key = ABILITY_ES[ab.ability_score?.name] || ab.ability_score?.name;
    if (key) bonos[key] = ab.bonus;
  }
  const rasgos = infoEs.rasgos || (r.traits || []).map((t) => t.name).join(', ');
  const idiomas = infoEs.idiomas || (r.languages || []).map((l) => l.name).join(', ');
  const bonosTxt = Object.entries(bonos)
    .map(([k, v]) => `${k} +${v}`)
    .join(', ');
  const resumen = `Raza de D&D 5e (SRD). Velocidad ${r.speed} pies, tamaño ${tamanoEs}. Bonos: ${bonosTxt || 'Variable'}.`;
  const contenido = [
    `### ${nombre}`,
    `* **Velocidad:** ${r.speed} pies`,
    `* **Tamaño:** ${tamanoEs}`,
    `* **Bonificadores de característica:** ${bonosTxt || 'Ninguno'}`,
    idiomas ? `* **Idiomas:** ${idiomas}` : null,
    rasgos ? `* **Rasgos raciales:** ${rasgos}` : null,
    infoEs.edad ? `\n**Edad:** ${infoEs.edad}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  entries.push({
    id: nextUuid(),
    sistema_juego: 'dnd5e',
    categoria: 'raza',
    titulo: `${nombre} (SRD)`,
    resumen,
    contenido_md: contenido,
    datos_mecanicos_json: {
      fuente: 'SRD 5.1',
      nombre_original: r.name,
      velocidad: r.speed,
      tamano: tamanoEs,
      bonos_atributos: bonos,
    },
  });
}

// 3. CONJUROS (316) — desde SRD español
for (const sp of loadEsJson('5e-SRD-Spells.json')) {
  const escuelaRaw = typeof sp.school === 'string' ? sp.school : sp.school?.name || 'Evocation';
  const escuela = SCHOOL_ES[escuelaRaw] || escuelaRaw;
  const nivelTxt = sp.level === 0 ? 'Truco' : `Nivel ${sp.level}`;
  const clases = (sp.classes || []).map((c) => CLASS_ES[c.name] || c.name);
  const comps = (sp.components || []).join(', ');
  const desc = (sp.desc || []).join('\n\n');
  const higher = (sp.higher_level || []).join('\n\n');

  let formulaDano = null;
  let tipoDano = null;
  if (Array.isArray(sp.damage) && sp.damage.length > 0) {
    const d0 = sp.damage[0];
    tipoDano = DAMAGE_ES[d0.damage_type?.name] || d0.damage_type?.name || null;
    const slots = d0.damage_at_slot_level || d0.damage_at_character_level || {};
    const firstKey = Object.keys(slots)[0];
    if (firstKey) formulaDano = slots[firstKey];
  } else if (sp.damage && typeof sp.damage === 'object') {
    tipoDano = DAMAGE_ES[sp.damage.damage_type?.name] || sp.damage.damage_type?.name || null;
    const slots = sp.damage.damage_at_slot_level || sp.damage.damage_at_character_level || {};
    const firstKey = Object.keys(slots)[0];
    if (firstKey) formulaDano = slots[firstKey];
  }

  let formulaCuracion = null;
  if (sp.heal_at_slot_level) {
    const firstKey = Object.keys(sp.heal_at_slot_level)[0];
    if (firstKey) formulaCuracion = sp.heal_at_slot_level[firstKey];
  }

  const resumen = `${nivelTxt} de ${escuela}. Tiempo: ${sp.casting_time}. Alcance: ${sp.range}.`;
  const contenido = [
    `* **Nivel:** ${nivelTxt} (${escuela})`,
    `* **Tiempo de lanzamiento:** ${sp.casting_time}`,
    `* **Alcance:** ${sp.range}`,
    `* **Componentes:** ${comps}${sp.material ? ` (${sp.material})` : ''}`,
    `* **Duración:** ${sp.concentration ? 'Concentración, ' : ''}${sp.duration}`,
    clases.length ? `* **Clases:** ${clases.join(', ')}` : null,
    '',
    desc,
    higher ? `\n**A niveles superiores:** ${higher}` : null,
  ]
    .filter((x) => x !== null)
    .join('\n');

  const mech = {
    fuente: 'SRD 5.1',
    nivel_conjuro: sp.level,
    escuela,
    concentracion: Boolean(sp.concentration),
    ritual: Boolean(sp.ritual),
  };
  if (formulaDano) mech.formula_dano = formulaDano;
  if (tipoDano) mech.tipo_dano = tipoDano;
  if (formulaCuracion) mech.formula_curacion = formulaCuracion;

  entries.push({
    id: nextUuid(),
    sistema_juego: 'dnd5e',
    categoria: 'conjuro',
    titulo: sp.name,
    resumen,
    contenido_md: contenido,
    datos_mecanicos_json: mech,
  });
}

// 4. EQUIPO (237)
for (const eq of loadJson('5e-SRD-Equipment.json')) {
  const catIdx = eq.equipment_category?.index || 'adventuring-gear';
  const unitEs = eq.cost ? UNIT_ES[eq.cost.unit] || eq.cost.unit : '';
  const coste = eq.cost ? `${eq.cost.quantity} ${unitEs}` : 'Variable';
  const peso = eq.weight != null ? `${eq.weight} lb` : '—';
  const mech = {
    fuente: 'SRD 5.1',
    coste,
    peso: eq.weight ?? 0,
  };
  const nombreEq = EQUIP_NAME_ES[eq.name] || eq.name;
  const catEq = EQUIP_CAT_ES[eq.equipment_category?.name] || eq.equipment_category?.name || 'Equipo';
  const lines = [`* **Categoría:** ${catEq}`, `* **Coste:** ${coste} · **Peso:** ${peso}`];

  if (catIdx === 'weapon') {
    mech.tipo_equipo = 'arma';
    mech.categoria_arma = eq.weapon_category === 'Martial' ? 'marcial' : 'simple';
    if (eq.damage?.damage_dice) {
      mech.dado_dano = eq.damage.damage_dice;
      mech.tipo_dano = (DAMAGE_ES[eq.damage.damage_type?.name] || eq.damage.damage_type?.name || '').toLowerCase();
      lines.push(`* **Daño:** \`${mech.dado_dano}\` ${mech.tipo_dano}`);
    }
    if (eq.two_handed_damage?.damage_dice) {
      mech.dado_versatil = eq.two_handed_damage.damage_dice;
      lines.push(`* **A dos manos:** \`${mech.dado_versatil}\``);
    }
    const props = (eq.properties || []).map((p) => {
      const pName = typeof p === 'string' ? p : p.name;
      return WEAPON_PROP_ES[pName] || pName;
    });
    if (props.length) lines.push(`* **Propiedades:** ${props.join(', ')}`);
  } else if (catIdx === 'armor') {
    const isShield = eq.armor_category === 'Shield';
    if (isShield) {
      mech.tipo_equipo = 'escudo';
      mech.bonificador_ca = eq.armor_class?.base ?? 2;
      lines.push(`* **Bonificador CA:** +${mech.bonificador_ca}`);
    } else {
      mech.tipo_equipo = 'armadura';
      mech.categoria_armadura = ARMOR_CAT_ES[eq.armor_category] || eq.armor_category?.toLowerCase() || 'ligera';
      mech.ca_base = eq.armor_class?.base ?? 10;
      mech.max_mod_des = eq.armor_class?.dex_bonus ? eq.armor_class?.max_bonus ?? null : 0;
      lines.push(`* **Clase de Armadura (CA):** ${mech.ca_base}${eq.armor_class?.dex_bonus ? (eq.armor_class.max_bonus ? ` + DES (máx. ${eq.armor_class.max_bonus})` : ' + DES') : ''}`);
      if (eq.str_minimum) lines.push(`* **Fuerza mínima:** ${eq.str_minimum}`);
      if (eq.stealth_disadvantage) lines.push(`* **Sigilo:** Desventaja`);
    }
  } else {
    mech.tipo_equipo = 'equipo';
  }

  const resumen =
    mech.tipo_equipo === 'arma'
      ? `Arma ${mech.categoria_arma} (${mech.dado_dano || 'especial'} ${mech.tipo_dano || ''}). Coste: ${coste}.`.trim()
      : mech.tipo_equipo === 'armadura'
        ? `Armadura ${mech.categoria_armadura} (CA ${mech.ca_base}). Coste: ${coste}.`
        : mech.tipo_equipo === 'escudo'
          ? `Escudo (+${mech.bonificador_ca} CA). Coste: ${coste}.`
          : `${catEq}. Coste: ${coste}.`;

  entries.push({
    id: nextUuid(),
    sistema_juego: 'dnd5e',
    categoria: 'equipo',
    titulo: nombreEq,
    resumen,
    contenido_md: lines.join('\n'),
    datos_mecanicos_json: mech,
  });
}

// 5. REGLAS Y ESTADOS (33 + 15)
for (const rs of loadJson('5e-SRD-Rule-Sections.json')) {
  const tr = RULES_ES[rs.name];
  const titulo = tr ? tr.titulo : `${rs.name} (Regla SRD)`;
  const resumen = tr ? tr.resumen : `Sección de reglas SRD: ${rs.name}`;
  const contenido = tr ? tr.contenido : (rs.desc || '').trim();
  entries.push({
    id: nextUuid(),
    sistema_juego: 'dnd5e',
    categoria: 'regla',
    titulo,
    resumen,
    contenido_md: contenido,
    datos_mecanicos_json: { fuente: 'SRD 5.1', subcategoria: 'regla_srd' },
  });
}

for (const cond of loadJson('5e-SRD-Conditions.json')) {
  const tr = COND_ES[cond.name];
  const nombreCond = tr ? tr.nombre : cond.name;
  const texto = tr ? `* ${tr.desc}` : (cond.desc || []).map((d) => `* ${d}`).join('\n');
  entries.push({
    id: nextUuid(),
    sistema_juego: 'dnd5e',
    categoria: 'regla',
    titulo: `Estado: ${nombreCond}`,
    resumen: `Condición de combate de D&D 5e (SRD): ${nombreCond}.`,
    contenido_md: `### ${nombreCond}\n${texto}`,
    datos_mecanicos_json: { fuente: 'SRD 5.1', subcategoria: 'estado' },
  });
}

// SQL serialization (una línea por entrada con \n literal y apóstrofe tipográfico en texto para evitar cortes en editores web)
const sqlEscape = (val) => `'${String(val).replace(/\r?\n/g, '\\n').replace(/'/g, "''")}'`;
const cleanProse = (val) => String(val).replace(/'/g, '’');

const chunks = [];
const CHUNK_SIZE = 80;
for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
  const slice = entries.slice(i, i + CHUNK_SIZE);
  const values = slice
    .map(
      (e) =>
        `  (${sqlEscape(e.id)}, ${sqlEscape(e.sistema_juego)}, ${sqlEscape(e.categoria)}, ${sqlEscape(e.titulo)}, ${sqlEscape(cleanProse(e.resumen))}, ${sqlEscape(cleanProse(e.contenido_md))}, ${sqlEscape(JSON.stringify(e.datos_mecanicos_json))}::jsonb, true)`
    )
    .join(',\n');

  chunks.push(
    `INSERT INTO public.manuales_entradas (\n  id, sistema_juego, categoria, titulo, resumen, contenido_md, datos_mecanicos_json, es_oficial\n)\nVALUES\n${values}\nON CONFLICT (id) DO UPDATE SET\n  titulo = EXCLUDED.titulo,\n  resumen = EXCLUDED.resumen,\n  contenido_md = EXCLUDED.contenido_md,\n  datos_mecanicos_json = EXCLUDED.datos_mecanicos_json,\n  es_oficial = true;`
  );
}

const header = `-- ============================================================================
-- MANUALES REALES D&D 5e (SRD 5.1) — ${entries.length} entradas oficiales
-- Generado automáticamente desde 5e-bits/5e-database (src/2014/en)
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================\n\n`;

// Dividir en 4 partes compactas (~160 líneas / <200 KB cada una) para el SQL Editor web de Supabase
const numParts = 4;
const chunksPerPart = Math.ceil(chunks.length / numParts);
for (let p = 0; p < numParts; p++) {
  const partChunks = chunks.slice(p * chunksPerPart, (p + 1) * chunksPerPart);
  if (partChunks.length === 0) continue;
  const partPath = outSqlPath.replace('.sql', `_p${p + 1}.sql`);
  const partHeader = header.replace(
    'oficiales',
    `oficiales (Parte ${p + 1}/${numParts})`
  );
  fs.writeFileSync(partPath, partHeader + partChunks.join('\n\n') + '\n', 'utf8');
  const sizeKb = Math.round(fs.statSync(partPath).size / 1024);
  const lineCount = fs.readFileSync(partPath, 'utf8').split('\n').length;
  console.log(`Generated ${partPath} (${sizeKb} KB, ${lineCount} lines)`);
}

