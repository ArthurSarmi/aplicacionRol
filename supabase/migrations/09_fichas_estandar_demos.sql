-- ============================================================================
-- MIGRACIÓN 09: Fichas Estándar (D&D 5e y L5A 4ª Ed.) para Personajes Demo
-- ============================================================================

-- 1. Enriquecer a Aldric Valen (Demo D&D 5e) con competencias, salvaciones, personalidad y espacios por nivel
UPDATE public.personajes
SET
  atributos_json = COALESCE(atributos_json, '{}'::jsonb) || jsonb_build_object(
    'subclase', 'Campeón',
    'trasfondo', 'Soldado',
    'alineamiento', 'Legal Bueno',
    'experiencia', 900,
    'aptitud_magica', 'SAB',
    'salvaciones', jsonb_build_object(
      'FUE', true,
      'DES', false,
      'CON', true,
      'INT', false,
      'SAB', false,
      'CAR', false
    ),
    'habilidades_competencias', jsonb_build_object(
      'atletismo', 'competente',
      'intimidacion', 'competente',
      'percepcion', 'competente',
      'supervivencia', 'competente'
    ),
    'competencias_idiomas', 'Armaduras: Todas y escudos.\nArmas: Simples y marciales.\nIdiomas: Común, Enano.',
    'personalidad', jsonb_build_object(
      'rasgos', 'Siempre evalúo el terreno antes de desenvainar.',
      'ideales', 'Proteger a quienes no pueden defenderse.',
      'vinculos', 'Mi antiguo escuadrón cayó en la frontera norte.',
      'defectos', 'Me cuesta confiar en los hechiceros.'
    )
  ),
  recursos_json = COALESCE(recursos_json, '{}'::jsonb) || jsonb_build_object(
    'pv_temporal', 0,
    'inspiracion', true,
    'dados_golpe_tipo', 'd10',
    'dados_golpe_actual', 3,
    'dados_golpe_max', 3,
    'muerte_exitos', 0,
    'muerte_fallos', 0,
    'estados', '[]'::jsonb,
    'espacios_conjuro', jsonb_build_object(
      '1', jsonb_build_object('actual', 2, 'max', 2)
    )
  )
WHERE nombre = 'Aldric Valen'
  AND sistema_juego = 'dnd5e';

-- 2. Enriquecer a Akodo Kenji (Demo L5A 4ª Ed.) con los 8 Rasgos, Habilidades, Ventajas y Heridas
UPDATE public.personajes
SET
  atributos_json = COALESCE(atributos_json, '{}'::jsonb) || jsonb_build_object(
    'rasgos', jsonb_build_object(
      'resistencia', 3,
      'voluntad', 3,
      'fuerza', 3,
      'percepcion', 2,
      'agilidad', 3,
      'inteligencia', 2,
      'reflejos', 3,
      'consciencia', 2,
      'vacio', 2
    ),
    'anillos', jsonb_build_object(
      'tierra', 3,
      'agua', 2,
      'fuego', 2,
      'aire', 2,
      'vacio', 2
    ),
    'honor', 6.5,
    'gloria', 2.4,
    'estatus', 2.0,
    'mancha', 0.0,
    'px_disponibles', 15,
    'px_totales', 55,
    'habilidades_lista', jsonb_build_array(
      jsonb_build_object('id', 'hab-kenjutsu', 'nombre', 'Kenjutsu', 'rango', 4, 'rasgo', 'agilidad', 'es_escuela', true, 'enfasis', 'Katana'),
      jsonb_build_object('id', 'hab-iaijutsu', 'nombre', 'Iaijutsu', 'rango', 3, 'rasgo', 'reflejos', 'es_escuela', true, 'enfasis', 'Evaluación'),
      jsonb_build_object('id', 'hab-batalla', 'nombre', 'Batalla', 'rango', 3, 'rasgo', 'percepcion', 'es_escuela', true, 'enfasis', ''),
      jsonb_build_object('id', 'hab-etiqueta', 'nombre', 'Etiqueta', 'rango', 2, 'rasgo', 'consciencia', 'es_escuela', false, 'enfasis', 'Cortesía'),
      jsonb_build_object('id', 'hab-lore-historia', 'nombre', 'Conocimiento: Historia', 'rango', 2, 'rasgo', 'inteligencia', 'es_escuela', true, 'enfasis', 'Clan del León')
    ),
    'ventajas_desventajas', jsonb_build_array(
      jsonb_build_object('id', 'vd-1', 'nombre', 'Reflejos de Combate', 'tipo', 'ventaja', 'coste_px', 10, 'descripcion', '+1g0 a las tiradas de Iniciativa.'),
      jsonb_build_object('id', 'vd-2', 'nombre', 'Deber Compulsivo (Bushido)', 'tipo', 'desventaja', 'coste_px', 3, 'descripcion', 'Nunca rechaza una orden directa de su daimyo.')
    )
  ),
  recursos_json = COALESCE(recursos_json, '{}'::jsonb) || jsonb_build_object(
    'heridas_actuales', 0,
    'vacio_actual', 2
  )
WHERE nombre = 'Akodo Kenji'
  AND sistema_juego = 'l5r';
