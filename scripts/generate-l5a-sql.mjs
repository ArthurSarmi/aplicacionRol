import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const workspace = process.cwd();
const pdfjsPath = pathToFileURL(path.join(workspace, 'node_modules/pdfjs-dist/legacy/build/pdf.mjs')).href;
const pdfjs = await import(pdfjsPath);

const pdfPath = path.join(workspace, 'docs/fuentes/412472969-Leyenda-de-Los-5-Anillos-4ta-NO-SCAN.pdf');
const outSqlPath = path.join(workspace, 'supabase/migrations/07_manuales_reales_l5a.sql');

const data = new Uint8Array(fs.readFileSync(pdfPath));
const pdf = await pdfjs.getDocument({ data, verbosity: 0 }).promise;

const NOISE_RE = /^(CREACIÓN\s*DE\s*PERSONAJES|Libro del (Fuego|Agua|Aire|Tierra|Vacío)|REGLAS (GENERALES|AVANZADAS)|\d{1,3})$/i;

function cleanText(s) {
  return s
    .replace(/\bfi\s+([a-záéíóúñ])/g, 'fi$1')
    .replace(/\bfl\s+([a-záéíóúñ])/g, 'fl$1')
    .replace(/([a-záéíóúñ])fi\s+([a-záéíóúñ])/g, '$1fi$2')
    .replace(/([a-záéíóúñ])fl\s+([a-záéíóúñ])/g, '$1fl$2')
    .replace(/\b(CREACIÓN\s*DE\s*PERSONAJES|Libro del (?:Fuego|Agua|Aire|Tierra|Vacío)|REGLAS (?:GENERALES|AVANZADAS))\b/gi, '')
    .replace(/\s+\d{2,3}$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function fixSmallCaps(line) {
  let s = line;
  // Collapse spaced small-caps like "E SCUELA" -> "ESCUELA", "A RMADURA" -> "ARMADURA"
  for (let i = 0; i < 4; i++) {
    s = s.replace(/\b([A-ZÁÉÍÓÚÑ])\s+([A-ZÁÉÍÓÚÑ]{1,})\b/g, '$1$2');
  }
  // Fix common Spanish PDF kerning/small-cap merges
  const fixes = [
    [/\bINVERSIÓNDE\b/gi, 'INVERSIÓN DE'],
    [/\bBENDICIÓNDE\b/gi, 'BENDICIÓN DE'],
    [/\bDRAGÓNDE\b/gi, 'DRAGÓN DE'],
    [/\bPROPOSICIÓNDEL\b/gi, 'PROPOSICIÓN DEL'],
    [/\bLEGIÓNDE\b/gi, 'LEGIÓN DE'],
    [/\bPROTECCIÓNDE\b/gi, 'PROTECCIÓN DE'],
    [/\bPRISIÓNDE\b/gi, 'PRISIÓN DE'],
    [/\bPUÑODE\b/gi, 'PUÑO DE'],
    [/\bCORAZÓNDEL\b/gi, 'CORAZÓN DEL'],
    [/\bCREACIÓNDE\b/gi, 'CREACIÓN DE'],
    [/\bPODRÁVER\b/gi, 'PODRÁ VER'],
    [/\bESTÁSSOLO\b/gi, 'ESTÁS SOLO'],
    [/\bALOS\b/gi, 'A LOS'],
    [/\bALA\b/gi, 'A LA'],
    [/\bATRAVÉSDEL\b/gi, 'A TRAVÉS DEL'],
    [/\bATRAVÉSDE\b/gi, 'A TRAVÉS DE'],
    [/\bAT\s*RAVÉSDEL\b/gi, 'A TRAVÉS DEL'],
    [/\bAT\s*RAVÉSDE\b/gi, 'A TRAVÉS DE'],
    [/\bTRAVÉSDEL\b/gi, 'TRAVÉS DEL'],
    [/Á\s+LZATE/gi, 'ÁLZATE'],
    [/\s+,/g, ','],
    [/\bVISIÓNI\s*LIMITADA\b/gi, 'VISIÓN ILIMITADA'],
    [/\bSABIDURÍAYC\s*LARIDAD\b/gi, 'SABIDURÍA Y CLARIDAD'],
    [/\bCERCENAD\s*ODEL\b/gi, 'CERCENADO DEL'],
    [/\bAIGUCHI\s+YT\s*ANTO\b/gi, 'AIGUCHI Y TANTO'],
    [/\bJITTE\s+YS\s*AI\b/gi, 'JITTE Y SAI'],
    [/\bLA COLA DEL DRAGÓN DE F\b/gi, 'LA COLA DEL DRAGÓN DE FUEGO'],
    [/\bBENDICIÓN DE LOS KAMI DE\b$/gi, 'BENDICIÓN DE LOS KAMI DE AGUA'],
  ];
  for (const [re, rep] of fixes) {
    s = s.replace(re, rep);
  }
  return s.replace(/\s+/g, ' ').trim();
}

function toTitleCase(str) {
  const lowerWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'a', 'en', 'con', 'por', 'para', 'al', 'hacia']);
  return str
    .toLowerCase()
    .split(/\s+/)
    .map((w, idx) => (idx > 0 && lowerWords.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

async function extractLines(start, end) {
  const lines = [];
  for (let p = start; p <= end; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const left = [];
    const right = [];
    for (const item of tc.items) {
      if (!item.str || !item.str.trim()) continue;
      const x = item.transform[4];
      const y = item.transform[5];
      if (y < 45 || y > 760) continue;
      if (x < 295) left.push({ x, y, str: item.str });
      else right.push({ x, y, str: item.str });
    }
    const toLines = (arr) => {
      arr.sort((a, b) => b.y - a.y || a.x - b.x);
      // Deduplicate drop-shadow PDF items (identical text within 3px)
      const deduped = [];
      for (const it of arr) {
        const prev = deduped[deduped.length - 1];
        if (
          prev &&
          prev.str.trim() === it.str.trim() &&
          Math.abs(prev.x - it.x) < 3 &&
          Math.abs(prev.y - it.y) < 3
        ) {
          continue;
        }
        deduped.push(it);
      }
      const out = [];
      let cur = '';
      let lastY = null;
      for (const it of deduped) {
        if (lastY !== null && Math.abs(it.y - lastY) > 4) {
          const cleaned = fixSmallCaps(cleanText(cur));
          if (cleaned && !NOISE_RE.test(cleaned)) out.push(cleaned);
          cur = it.str;
        } else {
          cur = cur ? `${cur} ${it.str}` : it.str;
        }
        lastY = it.y;
      }
      if (cur) {
        const cleaned = fixSmallCaps(cleanText(cur));
        if (cleaned && !NOISE_RE.test(cleaned)) out.push(cleaned);
      }
      return out;
    };
    lines.push(...toLines(left), ...toLines(right));
  }
  return lines;
}

const entries = [];
let seq = 1;
const nextUuid = () => {
  const hex = (seq++).toString(16).padStart(12, '0');
  return `33333333-0000-4000-8000-${hex}`;
};

const seenTitles = new Set();
function pushEntry(entry) {
  const key = `${entry.categoria}::${entry.titulo.toLowerCase()}`;
  if (seenTitles.has(key)) return;
  seenTitles.add(key);
  entries.push({
    id: nextUuid(),
    sistema_juego: 'l5r',
    ...entry,
  });
}

// ---------------------------------------------------------------------------
// 1. GRANDES CLANES, FAMILIAS Y ESCUELAS (p. 107-134 + Araña 213-216)
// ---------------------------------------------------------------------------
const CLAN_PAGES = [
  { nombre: 'Clan del Cangrejo', start: 107, end: 110, gloria: 40, estatus: 35 },
  { nombre: 'Clan del Dragón', start: 111, end: 114, gloria: 40, estatus: 35 },
  { nombre: 'Clan del Escorpión', start: 115, end: 117, gloria: 35, estatus: 35 },
  { nombre: 'Clan del Fénix', start: 118, end: 120, gloria: 40, estatus: 35 },
  { nombre: 'Clan de la Grulla', start: 121, end: 124, gloria: 45, estatus: 40 },
  { nombre: 'Clan del León', start: 125, end: 127, gloria: 45, estatus: 40 },
  { nombre: 'Clan de la Mantis', start: 128, end: 130, gloria: 35, estatus: 30 },
  { nombre: 'Clan del Unicornio', start: 131, end: 134, gloria: 40, estatus: 35 },
  { nombre: 'Clan de la Araña', start: 213, end: 216, gloria: 20, estatus: 20 },
];

for (const clan of CLAN_PAGES) {
  const lines = await extractLines(clan.start, clan.end);
  const introLines = [];
  for (const l of lines) {
    if (/^LA FAMILIA /i.test(l) || /^ESCUELA DE /i.test(l)) break;
    if (l.length > 25) introLines.push(l);
  }
  const descClan = introLines.slice(0, 8).join(' ').slice(0, 1100);
  pushEntry({
    categoria: 'clan',
    titulo: clan.nombre,
    resumen: `Gran Clan de Rokugán (L5A 4ª Ed.). Gloria inicial ${clan.gloria}, Estatus ${clan.estatus}.`,
    contenido_md: `### ${clan.nombre}\n${descClan || `Gran Clan del Imperio Esmeralda.`}`,
    datos_mecanicos_json: {
      fuente: 'L5A 4ª Edición',
      gloria_inicial: clan.gloria,
      estatus_inicial: clan.estatus,
    },
  });

  // Extract Families
  for (let i = 0; i < lines.length; i++) {
    const famMatch = lines[i].match(/^LA FAMILIA ([A-ZÁÉÍÓÚÑ]+)\s*:\s*\+1\s*(.+)$/i);
    if (famMatch) {
      const nombreFam = toTitleCase(famMatch[1]);
      let bonoRaw = famMatch[2].trim();
      if (bonoRaw === 'P') bonoRaw = 'Percepción';
      if (bonoRaw === 'C') bonoRaw = 'Consciencia';
      const bono = toTitleCase(bonoRaw);
      const body = [];
      for (let j = i + 1; j < Math.min(i + 10, lines.length); j++) {
        if (/^(LA FAMILIA |ESCUELA DE )/i.test(lines[j])) break;
        body.push(lines[j]);
      }
      pushEntry({
        categoria: 'familia',
        titulo: `Familia ${nombreFam} (${clan.nombre.replace('Clan del ', '').replace('Clan de la ', '')})`,
        resumen: `Familia del ${clan.nombre}. Bonificador de Rasgo: +1 ${bono}.`,
        contenido_md: `### Familia ${nombreFam}\n* **Clan:** ${clan.nombre}\n* **Bonificador:** +1 ${bono}\n\n${body.join(' ')}`,
        datos_mecanicos_json: {
          fuente: 'L5A 4ª Edición',
          clan: clan.nombre,
          bono_rasgo: `+1 ${bono}`,
        },
      });
    }
  }

  // Extract Schools: look for lines starting with "ESCUELA DE " followed by "[BUSHI|SHUGENJA|CORTESANO|MONJE|...]"
  for (let i = 0; i < lines.length; i++) {
    const schMatch = lines[i].match(/^(?:LA\s+)?(ESCUELA DE [A-ZÁÉÍÓÚÑ\s]+)\s*\[([A-ZÁÉÍÓÚÑ\s\/]+)\]/i);
    if (schMatch) {
      const tituloEscuela = toTitleCase(schMatch[1].trim());
      const arquetipo = toTitleCase(schMatch[2].trim());
      const block = [];
      let honorVal = 45;
      let bonoAnillo = '';
      for (let j = i + 1; j < Math.min(i + 45, lines.length); j++) {
        const l = lines[j];
        if (j > i + 4 && /^(?:LA\s+)?ESCUELA DE [A-ZÁÉÍÓÚÑ\s]+\s*\[/i.test(l)) break;
        if (l.startsWith('El Clan ')) break;
        const honorM = l.match(/Honor:\s*(\d+(?:[.,]\d+)?)/i);
        if (honorM) {
          const num = parseFloat(honorM[1].replace(',', '.'));
          honorVal = num <= 10 ? Math.round(num * 10) : Math.round(num);
        }
        const bonoM = l.match(/Bonificador:\s*(.+)/i);
        if (bonoM) bonoAnillo = bonoM[1].trim();
        block.push(l);
      }

      const mdLines = block
        .map((l) => (l.startsWith('c ') ? `* ${l.slice(2)}` : l))
        .join('\n');

      pushEntry({
        categoria: 'escuela',
        titulo: `${tituloEscuela} [${arquetipo}]`,
        resumen: `Escuela de ${arquetipo} del ${clan.nombre}. ${bonoAnillo ? `Bono: ${bonoAnillo}. ` : ''}Honor inicial ${(honorVal / 10).toFixed(1)}.`,
        contenido_md: `### ${tituloEscuela} [${arquetipo}]\n* **Clan:** ${clan.nombre}\n\n${mdLines}`,
        datos_mecanicos_json: {
          fuente: 'L5A 4ª Edición',
          clan: clan.nombre,
          arquetipo,
          honor_inicial: honorVal,
          bono_caracteristica: bonoAnillo || null,
        },
      });
    }
  }
}

// ---------------------------------------------------------------------------
// 2. CONJUROS ELEMENTALES (p. 169-199) -> categoria 'tecnica'
// ---------------------------------------------------------------------------
const spellLines = await extractLines(169, 199);
for (let i = 0; i < spellLines.length; i++) {
  const m = spellLines[i].match(/^c\s*Anillo\/Maestría:\s*(Agua|Aire|Fuego|Tierra|Vacío)\s*(\d+)(?:\s*\(([^)]+)\))?/i);
  if (!m) continue;

  const anillo = toTitleCase(m[1]);
  const maestria = parseInt(m[2], 10);
  const descriptor = m[3] ? m[3].trim() : null;

  // Title is usually the previous uppercase line (walk back up to 3 lines if needed)
  let rawTitle = '';
  for (let back = 1; back <= 3; back++) {
    const candidate = spellLines[i - back];
    if (!candidate) break;
    if (/^(CONJUROS DE|NIVEL DE MAESTRÍA|c\s)/i.test(candidate)) continue;
    if (/^[A-ZÁÉÍÓÚÑ0-9\s,.\-()]+$/.test(candidate) && candidate.length >= 3) {
      rawTitle = candidate;
      break;
    }
  }
  if (!rawTitle) rawTitle = spellLines[i - 1] || 'Conjuro Elemental';
  const titulo = toTitleCase(rawTitle.replace(/[:.]+$/, '').trim());

  const metaLines = [`* **${spellLines[i].replace(/^c\s*/, '').replace(':', ':**')}`];
  const bodyLines = [];
  let alcance = '';
  let duracion = '';

  for (let j = i + 1; j < Math.min(i + 28, spellLines.length); j++) {
    const l = spellLines[j];
    if (/^c\s*Anillo\/Maestría:/i.test(l)) break;
    if (j + 1 < spellLines.length && /^c\s*Anillo\/Maestría:/i.test(spellLines[j + 1])) break;
    if (/^(CONJUROS DE|NIVEL DE MAESTRÍA)/i.test(l)) break;

    if (l.startsWith('c ')) {
      const cleanMeta = l.slice(2);
      if (/^Alcance:/i.test(cleanMeta)) alcance = cleanMeta.replace(/^Alcance:\s*/i, '');
      if (/^Duración:/i.test(cleanMeta)) duracion = cleanMeta.replace(/^Duración:\s*/i, '');
      metaLines.push(`* **${cleanMeta.replace(':', ':**')}`);
    } else {
      bodyLines.push(l);
    }
  }

  const descText = bodyLines.join(' ').trim();
  const resumen = `Conjuro de ${anillo} (Maestría ${maestria}${descriptor ? `, ${descriptor}` : ''}). ${alcance ? `Alcance: ${alcance}.` : ''}`.trim();

  pushEntry({
    categoria: 'tecnica',
    titulo: `${titulo} (${anillo} ${maestria})`,
    resumen,
    contenido_md: `### ${titulo}\n${metaLines.join('\n')}\n\n${descText}`,
    datos_mecanicos_json: {
      fuente: 'L5A 4ª Edición',
      tipo_tecnica: 'conjuro',
      anillo,
      maestria,
      descriptor,
      alcance,
      duracion,
    },
  });
}

// ---------------------------------------------------------------------------
// 3. EQUIPO: ARMADURAS Y ARMAS (p. 200-206) -> categoria 'equipo'
// ---------------------------------------------------------------------------
const equipLines = await extractLines(200, 206);
for (let i = 0; i < equipLines.length; i++) {
  // Armors
  if (/^c\s*Reducción:/i.test(equipLines[i])) {
    let titleIdx = i - 1;
    while (titleIdx > 0 && !/^[A-ZÁÉÍÓÚÑ\s-]{4,}$/.test(equipLines[titleIdx])) {
      titleIdx--;
    }
    const titulo = toTitleCase(equipLines[titleIdx] || 'Armadura');
    const desc = equipLines.slice(titleIdx + 1, i - 1).join(' ');
    const bonoLine = equipLines[i - 1] || '';
    const redLine = equipLines[i] || '';
    const precioLine = equipLines[i + 1] || '';
    const bonoM = bonoLine.match(/\+(\d+)/);
    const redM = redLine.match(/(\d+)/);
    const bonificadorNo = bonoM ? parseInt(bonoM[1], 10) : 5;
    const reduccion = redM ? parseInt(redM[1], 10) : 1;

    pushEntry({
      categoria: 'equipo',
      titulo,
      resumen: `Armadura de Rokugán. NO de Armadura +${bonificadorNo}, Reducción ${reduccion}.`,
      contenido_md: `### ${titulo}\n${desc}\n\n* **NO de Armadura:** +${bonificadorNo}\n* **Reducción:** ${reduccion}\n* **${precioLine.replace(/^c\s*/, '')}**`,
      datos_mecanicos_json: {
        fuente: 'L5A 4ª Edición',
        tipo_equipo: 'armadura',
        bonificador_ca: bonificadorNo,
        reduccion,
      },
    });
  }

  // Weapons
  if (/^c\s*ND:/i.test(equipLines[i])) {
    let titleIdx = i - 1;
    while (titleIdx > 0 && !/^[A-ZÁÉÍÓÚÑ\s-]{3,}$/.test(equipLines[titleIdx])) {
      titleIdx--;
    }
    if (titleIdx <= 0) continue;
    const titulo = toTitleCase(equipLines[titleIdx]);
    const desc = equipLines
      .slice(titleIdx + 1, i)
      .filter((l) => !l.startsWith('c '))
      .join(' ');
    const ndMatch = equipLines[i].match(/ND:\s*(\d+g\d+)/i);
    const nd = ndMatch ? ndMatch[1] : '2g2';
    const meta = [];
    for (let j = Math.max(titleIdx + 1, i - 2); j <= Math.min(equipLines.length - 1, i + 3); j++) {
      if (equipLines[j].startsWith('c ')) meta.push(`* ${equipLines[j].slice(2)}`);
    }

    pushEntry({
      categoria: 'equipo',
      titulo,
      resumen: `Arma de Rokugán (ND ${nd}).`,
      contenido_md: `### ${titulo}\n${desc}\n\n${meta.join('\n')}`,
      datos_mecanicos_json: {
        fuente: 'L5A 4ª Edición',
        tipo_equipo: 'arma',
        dado_dano: nd,
      },
    });
  }
}

// ---------------------------------------------------------------------------
// 4. REGLAS GENERALES DEL LIBRO DE LA TIERRA (p. 77-96) -> categoria 'regla'
// ---------------------------------------------------------------------------
const RULE_SECTIONS = [
  { titulo: 'Sistema Tirar y Guardar (L5A 4ª Ed.)', start: 77, end: 79 },
  { titulo: 'Anillos y Características (L5A 4ª Ed.)', start: 78, end: 80 },
  { titulo: 'Secuencia del Asalto de Combate (L5A 4ª Ed.)', start: 83, end: 85 },
  { titulo: 'Heridas y Posiciones de Combate (L5A 4ª Ed.)', start: 84, end: 87 },
  { titulo: 'Duelos de Iaijutsu (L5A 4ª Ed.)', start: 89, end: 90 },
  { titulo: 'Honor, Gloria y Estatus (L5A 4ª Ed.)', start: 92, end: 96 },
];

for (const sec of RULE_SECTIONS) {
  const lines = await extractLines(sec.start, sec.end);
  const body = lines.slice(0, 45).join(' ').slice(0, 2200);
  pushEntry({
    categoria: 'regla',
    titulo: sec.titulo,
    resumen: `Reglas oficiales de L5A 4ª Edición (págs. ${sec.start}-${sec.end}).`,
    contenido_md: `### ${sec.titulo}\n*Fuente: Libro de la Tierra (págs. ${sec.start}–${sec.end})*\n\n${body}`,
    datos_mecanicos_json: {
      fuente: 'L5A 4ª Edición',
      paginas: `${sec.start}-${sec.end}`,
    },
  });
}

// SQL serialization
const sqlEscape = (val) => `'${String(val).replace(/'/g, "''")}'`;
const chunks = [];
const CHUNK_SIZE = 60;

for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
  const slice = entries.slice(i, i + CHUNK_SIZE);
  const values = slice
    .map(
      (e) =>
        `  (${sqlEscape(e.id)}, ${sqlEscape(e.sistema_juego)}, ${sqlEscape(e.categoria)}, ${sqlEscape(e.titulo)}, ${sqlEscape(e.resumen)}, ${sqlEscape(e.contenido_md)}, ${sqlEscape(JSON.stringify(e.datos_mecanicos_json))}::jsonb, true)`
    )
    .join(',\n');

  chunks.push(
    `INSERT INTO public.manuales_entradas (\n  id, sistema_juego, categoria, titulo, resumen, contenido_md, datos_mecanicos_json, es_oficial\n)\nVALUES\n${values}\nON CONFLICT (id) DO UPDATE SET\n  titulo = EXCLUDED.titulo,\n  resumen = EXCLUDED.resumen,\n  contenido_md = EXCLUDED.contenido_md,\n  datos_mecanicos_json = EXCLUDED.datos_mecanicos_json,\n  es_oficial = true;`
  );
}

const header = `-- ============================================================================
-- MANUALES REALES L5A 4ª EDICIÓN — ${entries.length} entradas oficiales
-- Extraído automáticamente desde el PDF de L5A 4ª Edición (NO-SCAN)
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================\n\n`;

fs.writeFileSync(outSqlPath, header + chunks.join('\n\n') + '\n', 'utf8');

const counts = entries.reduce((acc, e) => {
  acc[e.categoria] = (acc[e.categoria] || 0) + 1;
  return acc;
}, {});
console.log(`Generated ${outSqlPath} with ${entries.length} L5A entries:`, counts);
