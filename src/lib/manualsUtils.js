export const CATEGORIAS_MANUAL = [
  { id: 'clase', etiqueta: 'Clases', sistemas: ['dnd5e'] },
  { id: 'raza', etiqueta: 'Razas', sistemas: ['dnd5e'] },
  { id: 'conjuro', etiqueta: 'Conjuros', sistemas: ['dnd5e'] },
  { id: 'clan', etiqueta: 'Clanes', sistemas: ['l5r'] },
  { id: 'familia', etiqueta: 'Familias', sistemas: ['l5r'] },
  { id: 'escuela', etiqueta: 'Escuelas', sistemas: ['l5r'] },
  { id: 'tecnica', etiqueta: 'Técnicas', sistemas: ['l5r'] },
  { id: 'equipo', etiqueta: 'Equipo', sistemas: ['dnd5e', 'l5r'] },
  { id: 'regla', etiqueta: 'Reglas', sistemas: ['dnd5e', 'l5r'] },
];

export const COLECCIONES_POR_DEFECTO = [
  { nombre: 'Grimorio de Reglas', icono: 'book' },
  { nombre: 'Pantalla del Máster', icono: 'shield' },
];

export function obtenerEtiquetaCategoria(categoria) {
  const encontrada = CATEGORIAS_MANUAL.find((c) => c.id === categoria);
  if (encontrada) return encontrada.etiqueta;
  if (!categoria) return 'General';
  return categoria.charAt(0).toUpperCase() + categoria.slice(1);
}

/**
 * Evalúa fórmulas de dados sencillas como "1d20+5", "3d6", "2d8-1" o "/tirar 1d20+3".
 * Reutilizable desde la paleta Ctrl+K y el futuro lanzador de dados (Fase 5).
 */
export function evaluarTiradaRapida(entrada) {
  const limpia = (entrada || '')
    .trim()
    .replace(/^\/tirar\s+/i, '')
    .replace(/\s+/g, '');

  const match = limpia.match(/^(\d{0,2})d(\d{1,3})([+-]\d{1,3})?$/i);
  if (!match) {
    return {
      ok: false,
      error: 'Formato esperado: NdX±M (ejemplo: /tirar 1d20+5 o /tirar 3d6).',
    };
  }

  const cantidad = match[1] ? parseInt(match[1], 10) : 1;
  const caras = parseInt(match[2], 10);
  const modificador = match[3] ? parseInt(match[3], 10) : 0;

  if (cantidad < 1 || cantidad > 30) {
    return { ok: false, error: 'Puedes lanzar entre 1 y 30 dados a la vez.' };
  }
  if (caras < 2 || caras > 1000) {
    return { ok: false, error: 'El dado debe tener entre 2 y 1000 caras.' };
  }

  const dados = [];
  for (let i = 0; i < cantidad; i += 1) {
    dados.push(Math.floor(Math.random() * caras) + 1);
  }

  const sumaDados = dados.reduce((acc, n) => acc + n, 0);
  const total = sumaDados + modificador;

  const esCritico = cantidad === 1 && caras === 20 && dados[0] === 20;
  const esPifia = cantidad === 1 && caras === 20 && dados[0] === 1;

  const modTexto =
    modificador > 0 ? `+${modificador}` : modificador < 0 ? `${modificador}` : '';

  return {
    ok: true,
    formula: `${cantidad}d${caras}${modTexto}`,
    cantidad,
    caras,
    dados,
    modificador,
    total,
    esCritico,
    esPifia,
  };
}
