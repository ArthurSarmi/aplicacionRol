-- ============================================================================
-- DATOS INICIALES (SEED) PARA ROLLEMASTER DAW
-- Incluye entradas estructuradas de D&D 5e y La Leyenda de los 5 Anillos (L5R)
-- y una Campaña de Demostración pública para el Onboarding de nuevos usuarios.
-- ============================================================================

-- 1. ENTRADAS OFICIALES DEL MANUAL: DUNGEONS & DRAGONS 5E (SRD)
INSERT INTO public.manuales_entradas (id, sistema_juego, categoria, titulo, resumen, contenido_md, datos_mecanicos_json, es_oficial)
VALUES
  (
    '11111111-1111-1111-1111-111111111101',
    'dnd5e',
    'clase',
    'Guerrero',
    'Maestro del combate marcial, hábil con todo tipo de armas y armaduras.',
    '### Rasgos de Clase (Nivel 1)\n* **Dado de Golpe:** 1d10 por nivel de guerrero.\n* **Competencias:** Todas las armaduras, escudos, armas sencillas y marciales.\n* **Tomar Aliento:** Puedes usar una acción adicional para recuperar `1d10 + nivel` puntos de golpe (1 uso por descanso corto).',
    '{"dado_golpe": "d10", "caracteristica_principal": "Fuerza o Destreza", "salvaciones": ["Fuerza", "Constitución"]}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111102',
    'dnd5e',
    'clase',
    'Mago',
    'Erudito de lo arcano capaz de manipular la urdimbre de la realidad mediante conjuros.',
    '### Rasgos de Clase (Nivel 1)\n* **Dado de Golpe:** 1d6 por nivel de mago.\n* **Lanzamiento de Conjuros:** Utiliza Inteligencia como aptitud mágica (`CD = 8 + competencia + mod. INT`).\n* **Recuperación Arcana:** Recupera espacios de conjuro gastados tras un descanso corto.',
    '{"dado_golpe": "d6", "caracteristica_principal": "Inteligencia", "salvaciones": ["Inteligencia", "Sabiduría"]}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111103',
    'dnd5e',
    'conjuro',
    'Proyectil Mágico',
    'Conjuro de Evocación de nivel 1. Crea tres dardos de fuerza mágica que impactan automáticamente.',
    '* **Nivel:** 1 (Evocación)\n* **Tiempo de lanzamiento:** 1 acción\n* **Alcance:** 120 pies\n* **Efecto:** Creas tres dardos brillantes de fuerza mágica. Cada dardo golpea a una criatura que puedas ver dentro del alcance e inflige `1d4 + 1` de daño de fuerza. Todos impactan simultáneamente.',
    '{"nivel_conjuro": 1, "escuela": "Evocación", "formula_dano": "3d4+3", "tipo_dano": "Fuerza", "impacto_automatico": true}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111104',
    'dnd5e',
    'conjuro',
    'Escudo',
    'Conjuro de Abjuración de nivel 1 (Reacción). Otorga +5 a la Clase de Armadura hasta tu siguiente turno.',
    '* **Nivel:** 1 (Abjuración)\n* **Tiempo de lanzamiento:** 1 reacción (cuando eres impactado por un ataque)\n* **Duración:** 1 asalto\n* **Efecto:** Una barrera invisible de fuerza mágica aparece y te protege. Hasta el inicio de tu siguiente turno obtienes un bonificador de **+5 a la CA**, incluyendo contra el ataque desencadenante.',
    '{"nivel_conjuro": 1, "escuela": "Abjuración", "bonificador_ca": 5, "es_reaccion": true}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111105',
    'dnd5e',
    'equipo',
    'Espada Larga',
    'Arma marcial cuerpo a cuerpo versátil (1d8 cortante / 1d10 a dos manos).',
    'Hoja recta de doble filo equilibrada para esgrima o mandobles pesados.\n* **Propiedades:** Versátil (`1d10`).\n* **Daño base:** `1d8` cortante.',
    '{"tipo_equipo": "arma", "categoria_arma": "marcial", "dado_dano": "1d8", "dado_versatil": "1d10", "tipo_dano": "cortante", "bonificador_ataque": 0}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111106',
    'dnd5e',
    'equipo',
    'Cota de Malla',
    'Armadura pesada formada por anillos metálicos entrelazados (CA base 16).',
    'Armadura completa de anillas de acero reforzado.\n* **Clase de Armadura (CA):** 16 (no suma modificador de Destreza).\n* **Requisito:** Fuerza 13. Desventaja en Sigilo.',
    '{"tipo_equipo": "armadura", "categoria_armadura": "pesada", "ca_base": 16, "max_mod_des": 0}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111107',
    'dnd5e',
    'equipo',
    'Escudo de Acero',
    'Escudo metálico embrazado que incrementa la Clase de Armadura en +2.',
    'Un escudo de madera reforzado con bordes y umbo de acero.\n* **Bonificador:** `+2` a la Clase de Armadura mientras esté equipado.',
    '{"tipo_equipo": "escudo", "bonificador_ca": 2}'::jsonb,
    true
  );

-- 2. ENTRADAS OFICIALES DEL MANUAL: LA LEYENDA DE LOS 5 ANILLOS (L5R)
INSERT INTO public.manuales_entradas (id, sistema_juego, categoria, titulo, resumen, contenido_md, datos_mecanicos_json, es_oficial)
VALUES
  (
    '22222222-2222-2222-2222-222222222201',
    'l5r',
    'clan',
    'Clan del León',
    'La Mano Derecha del Emperador; maestros de la táctica militar, el honor y la historia.',
    '### El Clan del León\nReconocidos como el ejército más disciplinado de Rokugán. Valoran la tradición, la obediencia y el sacrificio por el Imperio.\n* **Anillo de Clan:** +1 Tierra.\n* **Habilidad de Clan:** +1 Mando.\n* **Estatus inicial:** 35.',
    '{"anillo_bono": "tierra", "habilidad_bono": "Mando", "estatus_inicial": 35}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    'l5r',
    'clan',
    'Clan de la Grulla',
    'La Mano Izquierda del Emperador; árbitros de la corte, la diplomacia y el duelo iaijutsu.',
    '### El Clan de la Grulla\nMaestros de la etiqueta cortesana, las artes y la esgrima letal de un solo corte.\n* **Anillo de Clan:** +1 Aire.\n* **Habilidad de Clan:** +1 Cortesía.\n* **Gloria inicial:** 44.',
    '{"anillo_bono": "aire", "habilidad_bono": "Cortesía", "gloria_inicial": 44}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222203',
    'l5r',
    'tecnica',
    'Kata: Golpe Creciente',
    'Técnica marcial básica (Rango 1) que aprovecha el impulso del desenfunde para abrumar al rival.',
    '* **Tipo:** Kata (Rango 1)\n* **Activación:** Como acción de Ataque con un arma afilada usando el enfoque de Fuego o Aire.\n* **Efecto:** Si tienes éxito, infliges daño adicional igual a tus rangos en *Artes Marciales (Cuerpo a cuerpo)* y reduces en 1 la dificultad de tu siguiente acción de movimiento.',
    '{"tipo_tecnica": "Kata", "rango": 1, "anillos_afines": ["fuego", "aire"]}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222204',
    'l5r',
    'tecnica',
    'Shuji: Palabras de Jade',
    'Técnica cortesana (Rango 1) que utiliza la etiqueta impecable para desarmar verbalmente a un rival.',
    '* **Tipo:** Shuji (Rango 1)\n* **Activación:** Tirada de *Cortesía (Aire)* contra la Vigilancia del objetivo.\n* **Efecto:** El objetivo sufre confusión social igual a tu anillo de Aire más tus éxitos adicionales.',
    '{"tipo_tecnica": "Shuji", "rango": 1, "anillos_afines": ["aire"]}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222205',
    'l5r',
    'equipo',
    'Katana Ceremonial',
    'El alma del samurái. Espada curva de filo único forjada con acero plegado.',
    '* **Alcance:** 1\n* **Daño base:** 4 | **Letalidad:** 5 / 7 (a dos manos)\n* **Cualidades:** Ceremonial, Afilada.',
    '{"tipo_equipo": "arma", "alcance": 1, "dano_base": 4, "letalidad": 5, "cualidades": ["Ceremonial", "Afilada"]}'::jsonb,
    true
  );

-- 3. CAMPAÑA DE DEMOSTRACIÓN PARA EL ONBOARDING DE NUEVOS USUARIOS
INSERT INTO public.campanas (id, titulo, descripcion, sistema_juego, codigo_invitacion, es_demo)
VALUES
  (
    '99999999-9999-9999-9999-999999999901',
    'Las Minas Perdidas de Phandelver (Demo D&D 5e)',
    'Campaña de demostración interactiva lista para explorar fichas, equipo con modificadores, cartas de conjuro y lanzador de dados.',
    'dnd5e',
    'DEMO-DND5',
    true
  ),
  (
    '99999999-9999-9999-9999-999999999902',
    'Ecos en el Castillo Kyuden Doji (Demo L5R)',
    'Campaña de demostración ambientada en Rokugán para probar el widget de los 5 Anillos, el tema papel washi/tinta y las técnicas de escuela.',
    'l5r',
    'DEMO-L5R5',
    true
  );

-- 4. PISTAS Y DIARIO DE EJEMPLO EN LA CAMPAÑA DEMO DE D&D
INSERT INTO public.campana_pistas (campana_id, titulo, contenido, estado_revelado)
VALUES
  (
    '99999999-9999-9999-9999-999999999901',
    'Contrato de Gundren Rockseeker',
    'El enano Gundren os ha prometido 10 piezas de oro a cada uno por escoltar una carreta de suministros hasta el pueblo fronterizo de Phandalin.',
    true
  ),
  (
    '99999999-9999-9999-9999-999999999901',
    'Mapa Secreto de la Cueva del Oleaje',
    'Este pergamino oculto muestra la entrada escondida a la antigua forja de conjuros. (Pista preparada para probar la animación de sello de lacre).',
    false
  );

INSERT INTO public.campana_diario (campana_id, numero_sesion, titulo, resumen_md)
VALUES
  (
    '99999999-9999-9999-9999-999999999901',
    1,
    'Emboscada en el Camino Alto',
    'El grupo partió de Neverwinter escoltando la carreta. A mitad de camino encontraron dos caballos muertos pertenecientes a Gundren y sufrieron una emboscada goblin.'
  );