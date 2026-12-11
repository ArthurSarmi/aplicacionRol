const ALFABETO_CODIGO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * Genera un código de invitación legible en mesa (evita O/0, I/1, L).
 * Ejemplo: DND-4K9M o L5R-7X2P
 */
export function generarCodigoInvitacion(sistema = 'dnd5e') {
  const prefijo = sistema === 'l5r' ? 'L5R' : 'DND';
  let sufijo = '';
  for (let i = 0; i < 5; i += 1) {
    const idx = Math.floor(Math.random() * ALFABETO_CODIGO.length);
    sufijo += ALFABETO_CODIGO[idx];
  }
  return `${prefijo}-${sufijo}`;
}

export const INFO_SISTEMAS = {
  dnd5e: {
    id: 'dnd5e',
    nombre: 'Dungeons & Dragons 5e',
    nombreCorto: 'D&D 5e',
    etiquetaRolMaster: 'Dungeon Master',
    ambientacion: 'Fantasía épica · Grimorio y mazmorra',
    paletaResumen: 'Piedra oscura / pergamino, dorado envejecido y carmesí',
  },
  l5r: {
    id: 'l5r',
    nombre: 'La Leyenda de los 5 Anillos',
    nombreCorto: 'L5R',
    etiquetaRolMaster: 'Director de Juego',
    ambientacion: 'Rokugán · Honor, corte y los 5 Anillos',
    paletaResumen: 'Laca negra / papel washi, rojo bermellón y verde jade',
  },
};

export function obtenerInfoSistema(sistema) {
  return INFO_SISTEMAS[sistema] || INFO_SISTEMAS.dnd5e;
}
