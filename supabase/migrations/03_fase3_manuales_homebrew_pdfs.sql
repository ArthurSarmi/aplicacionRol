-- ============================================================================
-- FASE 3: REPOSITORIO DE MANUALES, HOMEBREW PERSONAL, PDFS PRIVADOS Y FAVORITOS
-- Proyecto: Rollemaster DAW
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. TABLAS DEL MÓDULO DOCUMENTAL Y FAVORITOS
CREATE TABLE IF NOT EXISTS public.manuales_entradas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sistema_juego TEXT NOT NULL CHECK (sistema_juego IN ('dnd5e', 'l5r')),
  categoria TEXT NOT NULL, -- 'conjuro', 'clase', 'raza', 'clan', 'familia', 'escuela', 'tecnica', 'equipo', 'regla'
  titulo TEXT NOT NULL,
  resumen TEXT,
  contenido_md TEXT NOT NULL,
  datos_mecanicos_json JSONB DEFAULT '{}'::jsonb,
  es_oficial BOOLEAN DEFAULT true,
  creador_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_manuales_sistema_categoria
  ON public.manuales_entradas(sistema_juego, categoria);
CREATE INDEX IF NOT EXISTS idx_manuales_creador
  ON public.manuales_entradas(creador_id);

CREATE TABLE IF NOT EXISTS public.campana_homebrew (
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE,
  entrada_id UUID REFERENCES public.manuales_entradas(id) ON DELETE CASCADE,
  PRIMARY KEY (campana_id, entrada_id)
);

CREATE TABLE IF NOT EXISTS public.manuales_pdf (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  sistema_juego TEXT CHECK (sistema_juego IN ('dnd5e', 'l5r', 'otro')),
  titulo TEXT NOT NULL,
  ruta_storage TEXT NOT NULL,
  total_paginas INTEGER,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_manuales_pdf_usuario
  ON public.manuales_pdf(usuario_id);

CREATE TABLE IF NOT EXISTS public.favoritos_colecciones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  icono TEXT DEFAULT 'bookmark',
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_favoritos_colecciones_usuario
  ON public.favoritos_colecciones(usuario_id);

CREATE TABLE IF NOT EXISTS public.favoritos_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  coleccion_id UUID REFERENCES public.favoritos_colecciones(id) ON DELETE CASCADE NOT NULL,
  tipo_item TEXT NOT NULL CHECK (tipo_item IN ('entrada_manual', 'marcador_pdf')),
  entrada_manual_id UUID REFERENCES public.manuales_entradas(id) ON DELETE CASCADE,
  manual_pdf_id UUID REFERENCES public.manuales_pdf(id) ON DELETE CASCADE,
  pagina_pdf INTEGER,
  nota_personal TEXT,
  anclado_rapido BOOLEAN DEFAULT false,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_favoritos_items_coleccion
  ON public.favoritos_items(coleccion_id);

-- 2. ACTIVACIÓN DE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.manuales_entradas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campana_homebrew ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manuales_pdf ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favoritos_colecciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favoritos_items ENABLE ROW LEVEL SECURITY;

-- Políticas: public.manuales_entradas
DROP POLICY IF EXISTS "manuales_select_oficial_propio_o_campana" ON public.manuales_entradas;
CREATE POLICY "manuales_select_oficial_propio_o_campana"
  ON public.manuales_entradas FOR SELECT
  TO authenticated
  USING (
    es_oficial = true
    OR creador_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.campana_homebrew ch
      WHERE ch.entrada_id = manuales_entradas.id
        AND public.es_miembro_campana(ch.campana_id)
    )
  );

DROP POLICY IF EXISTS "manuales_insert_homebrew_propio" ON public.manuales_entradas;
CREATE POLICY "manuales_insert_homebrew_propio"
  ON public.manuales_entradas FOR INSERT
  TO authenticated
  WITH CHECK (es_oficial = false AND creador_id = auth.uid());

DROP POLICY IF EXISTS "manuales_update_homebrew_propio" ON public.manuales_entradas;
CREATE POLICY "manuales_update_homebrew_propio"
  ON public.manuales_entradas FOR UPDATE
  TO authenticated
  USING (es_oficial = false AND creador_id = auth.uid())
  WITH CHECK (es_oficial = false AND creador_id = auth.uid());

DROP POLICY IF EXISTS "manuales_delete_homebrew_propio" ON public.manuales_entradas;
CREATE POLICY "manuales_delete_homebrew_propio"
  ON public.manuales_entradas FOR DELETE
  TO authenticated
  USING (es_oficial = false AND creador_id = auth.uid());

-- Políticas: public.campana_homebrew
DROP POLICY IF EXISTS "campana_homebrew_select_miembros" ON public.campana_homebrew;
CREATE POLICY "campana_homebrew_select_miembros"
  ON public.campana_homebrew FOR SELECT
  TO authenticated
  USING (public.es_miembro_campana(campana_id));

DROP POLICY IF EXISTS "campana_homebrew_insert_master" ON public.campana_homebrew;
CREATE POLICY "campana_homebrew_insert_master"
  ON public.campana_homebrew FOR INSERT
  TO authenticated
  WITH CHECK (
    public.es_master_campana(campana_id)
    AND EXISTS (
      SELECT 1
      FROM public.manuales_entradas me
      WHERE me.id = entrada_id
        AND me.creador_id = auth.uid()
        AND me.es_oficial = false
    )
  );

DROP POLICY IF EXISTS "campana_homebrew_delete_master" ON public.campana_homebrew;
CREATE POLICY "campana_homebrew_delete_master"
  ON public.campana_homebrew FOR DELETE
  TO authenticated
  USING (public.es_master_campana(campana_id));

-- Políticas: public.manuales_pdf (estrictamente privados por usuario)
DROP POLICY IF EXISTS "manuales_pdf_all_propio" ON public.manuales_pdf;
CREATE POLICY "manuales_pdf_all_propio"
  ON public.manuales_pdf FOR ALL
  TO authenticated
  USING (usuario_id = auth.uid())
  WITH CHECK (usuario_id = auth.uid());

-- Políticas: public.favoritos_colecciones
DROP POLICY IF EXISTS "favoritos_colecciones_all_propio" ON public.favoritos_colecciones;
CREATE POLICY "favoritos_colecciones_all_propio"
  ON public.favoritos_colecciones FOR ALL
  TO authenticated
  USING (usuario_id = auth.uid())
  WITH CHECK (usuario_id = auth.uid());

-- Políticas: public.favoritos_items
DROP POLICY IF EXISTS "favoritos_items_all_propio" ON public.favoritos_items;
CREATE POLICY "favoritos_items_all_propio"
  ON public.favoritos_items FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.favoritos_colecciones fc
      WHERE fc.id = coleccion_id
        AND fc.usuario_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.favoritos_colecciones fc
      WHERE fc.id = coleccion_id
        AND fc.usuario_id = auth.uid()
    )
  );

-- 3. PERMISOS SQL EXPLÍCITOS (GRANT)
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.manuales_entradas,
           public.campana_homebrew,
           public.manuales_pdf,
           public.favoritos_colecciones,
           public.favoritos_items
  TO authenticated;

-- 4. CATÁLOGO OFICIAL AMPLIADO: D&D 5E (SRD) Y LA LEYENDA DE LOS 5 ANILLOS (L5R)
INSERT INTO public.manuales_entradas (
  id, sistema_juego, categoria, titulo, resumen, contenido_md, datos_mecanicos_json, es_oficial
)
VALUES
  -- ===================== D&D 5e: CLASES =====================
  (
    '11111111-1111-1111-1111-111111111101',
    'dnd5e', 'clase', 'Guerrero',
    'Maestro del combate marcial, hábil con todo tipo de armas y armaduras.',
    '### Rasgos de Clase (Nivel 1)\n* **Dado de Golpe:** 1d10 por nivel de guerrero.\n* **Competencias:** Todas las armaduras, escudos, armas sencillas y marciales.\n* **Estilo de Combate:** Elige una especialidad marcial (Defensa, Duelo, Combate con Armas Grandes...).\n* **Tomar Aliento:** Acción adicional para recuperar `1d10 + nivel` puntos de golpe (1 uso por descanso corto).',
    '{"dado_golpe": "d10", "pv_base": 10, "caracteristica_principal": "Fuerza o Destreza", "salvaciones": ["Fuerza", "Constitución"]}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111102',
    'dnd5e', 'clase', 'Mago',
    'Erudito de lo arcano capaz de manipular la urdimbre de la realidad mediante conjuros.',
    '### Rasgos de Clase (Nivel 1)\n* **Dado de Golpe:** 1d6 por nivel de mago.\n* **Lanzamiento de Conjuros:** Utiliza Inteligencia como aptitud mágica (`CD = 8 + competencia + mod. INT`).\n* **Libro de Conjuros:** Comienza con 6 conjuros de nivel 1 y 3 trucos.\n* **Recuperación Arcana:** Recupera espacios de conjuro gastados tras un descanso corto.',
    '{"dado_golpe": "d6", "pv_base": 6, "caracteristica_principal": "Inteligencia", "salvaciones": ["Inteligencia", "Sabiduría"]}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'dnd5e', 'clase', 'Pícaro',
    'Especialista en sigilo, pericia y ataques precisos que explotan las debilidades del enemigo.',
    '### Rasgos de Clase (Nivel 1)\n* **Dado de Golpe:** 1d8 por nivel de pícaro.\n* **Pericia:** Duplica tu bonificador por competencia en dos habilidades elegidas.\n* **Ataque Furtivo:** Añade `1d6` de daño adicional una vez por turno cuando tengas ventaja o un aliado adyacente al objetivo.\n* **Jerga de Ladrones:** Código secreto hablado y escrito.',
    '{"dado_golpe": "d8", "pv_base": 8, "caracteristica_principal": "Destreza", "salvaciones": ["Destreza", "Inteligencia"]}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111112',
    'dnd5e', 'clase', 'Clérigo',
    'Campeón sacerdotal que canaliza la magia divina para sanar aliados y castigar a los enemigos.',
    '### Rasgos de Clase (Nivel 1)\n* **Dado de Golpe:** 1d8 por nivel de clérigo.\n* **Competencias:** Armaduras ligeras y medias, escudos, armas sencillas.\n* **Lanzamiento de Conjuros:** Utiliza Sabiduría como aptitud mágica (`CD = 8 + competencia + mod. SAB`).\n* **Dominio Divino:** Elige un dominio (Vida, Luz, Guerra...) que otorga rasgos y conjuros siempre preparados.',
    '{"dado_golpe": "d8", "pv_base": 8, "caracteristica_principal": "Sabiduría", "salvaciones": ["Sabiduría", "Carisma"]}'::jsonb,
    true
  ),

  -- ===================== D&D 5e: RAZAS =====================
  (
    '11111111-1111-1111-1111-111111111121',
    'dnd5e', 'raza', 'Humano',
    'Versátiles y ambiciosos, se adaptan con rapidez a cualquier oficio o aventura.',
    '### Rasgos Raciales\n* **Aumento de Características:** Todas tus puntuaciones de característica aumentan en +1.\n* **Velocidad:** 30 pies.\n* **Idiomas:** Común y un idioma adicional a tu elección.',
    '{"velocidad": 30, "bonos_atributos": {"FUE": 1, "DES": 1, "CON": 1, "INT": 1, "SAB": 1, "CAR": 1}}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111122',
    'dnd5e', 'raza', 'Elfo (Alto Elfo)',
    'Seres longevos de gracia sobrenatural, sentidos agudos y afinidad arcana.',
    '### Rasgos Raciales\n* **Aumento de Características:** Destreza +2, Inteligencia +1.\n* **Visión en la Oscuridad:** 60 pies.\n* **Linaje Feérico:** Ventaja contra ser hechizado; la magia no puede dormirte.\n* **Trance:** Descansas en 4 horas de meditación profunda.',
    '{"velocidad": 30, "vision_oscuridad": 60, "bonos_atributos": {"DES": 2, "INT": 1}}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111123',
    'dnd5e', 'raza', 'Enano (De las Colinas)',
    'Robustos, leales y resistentes como la piedra de sus fortalezas subterráneas.',
    '### Rasgos Raciales\n* **Aumento de Características:** Constitución +2, Sabiduría +1.\n* **Velocidad:** 25 pies (no se reduce por llevar armadura pesada).\n* **Resistencia Enana:** Ventaja en salvaciones contra veneno y resistencia al daño de veneno.\n* **Tenacidad Enana:** +1 Punto de Golpe máximo por cada nivel.',
    '{"velocidad": 25, "vision_oscuridad": 60, "bonos_atributos": {"CON": 2, "SAB": 1}}'::jsonb,
    true
  ),

  -- ===================== D&D 5e: CONJUROS =====================
  (
    '11111111-1111-1111-1111-111111111103',
    'dnd5e', 'conjuro', 'Proyectil Mágico',
    'Conjuro de Evocación de nivel 1. Crea tres dardos de fuerza mágica que impactan automáticamente.',
    '* **Nivel:** 1 (Evocación)\n* **Tiempo de lanzamiento:** 1 acción\n* **Alcance:** 120 pies\n* **Efecto:** Creas tres dardos brillantes de fuerza mágica. Cada dardo golpea a una criatura que puedas ver dentro del alcance e inflige `1d4 + 1` de daño de fuerza. Todos impactan simultáneamente.',
    '{"nivel_conjuro": 1, "escuela": "Evocación", "formula_dano": "3d4+3", "tipo_dano": "Fuerza", "impacto_automatico": true}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111104',
    'dnd5e', 'conjuro', 'Escudo',
    'Conjuro de Abjuración de nivel 1 (Reacción). Otorga +5 a la Clase de Armadura hasta tu siguiente turno.',
    '* **Nivel:** 1 (Abjuración)\n* **Tiempo de lanzamiento:** 1 reacción (cuando eres impactado por un ataque)\n* **Duración:** 1 asalto\n* **Efecto:** Una barrera invisible de fuerza mágica aparece y te protege. Hasta el inicio de tu siguiente turno obtienes un bonificador de **+5 a la CA**, incluyendo contra el ataque desencadenante.',
    '{"nivel_conjuro": 1, "escuela": "Abjuración", "bonificador_ca": 5, "es_reaccion": true}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111131',
    'dnd5e', 'conjuro', 'Curar Heridas',
    'Conjuro de Evocación de nivel 1. Restaura 1d8 + modificador de aptitud mágica en puntos de golpe.',
    '* **Nivel:** 1 (Evocación)\n* **Tiempo de lanzamiento:** 1 acción\n* **Alcance:** Toque\n* **Efecto:** Una criatura a la que toques recupera `1d8` + tu modificador de aptitud mágica en puntos de golpe. No tiene efecto sobre muertos vivientes ni constructos.',
    '{"nivel_conjuro": 1, "escuela": "Evocación", "formula_curacion": "1d8"}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111132',
    'dnd5e', 'conjuro', 'Descarga de Fuego',
    'Truco de Evocación. Lanzas una mota de fuego que inflige 1d10 de daño de fuego a distancia.',
    '* **Nivel:** Truco (Evocación)\n* **Tiempo de lanzamiento:** 1 acción\n* **Alcance:** 120 pies\n* **Efecto:** Realiza un ataque de conjuro a distancia contra el objetivo. Si impacta, inflige `1d10` de daño de fuego. Los objetos inflamables no portados comienzan a arder.',
    '{"nivel_conjuro": 0, "escuela": "Evocación", "formula_dano": "1d10", "tipo_dano": "Fuego"}'::jsonb,
    true
  ),

  -- ===================== D&D 5e: EQUIPO Y REGLAS =====================
  (
    '11111111-1111-1111-1111-111111111105',
    'dnd5e', 'equipo', 'Espada Larga',
    'Arma marcial cuerpo a cuerpo versátil (1d8 cortante / 1d10 a dos manos).',
    'Hoja recta de doble filo equilibrada para esgrima o mandobles pesados.\n* **Propiedades:** Versátil (`1d10`).\n* **Daño base:** `1d8` cortante.',
    '{"tipo_equipo": "arma", "categoria_arma": "marcial", "dado_dano": "1d8", "dado_versatil": "1d10", "tipo_dano": "cortante", "bonificador_ataque": 0}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111106',
    'dnd5e', 'equipo', 'Cota de Malla',
    'Armadura pesada formada por anillos metálicos entrelazados (CA base 16).',
    'Armadura completa de anillas de acero reforzado.\n* **Clase de Armadura (CA):** 16 (no suma modificador de Destreza).\n* **Requisito:** Fuerza 13. Desventaja en Sigilo.',
    '{"tipo_equipo": "armadura", "categoria_armadura": "pesada", "ca_base": 16, "max_mod_des": 0}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111107',
    'dnd5e', 'equipo', 'Escudo de Acero',
    'Escudo metálico embrazado que incrementa la Clase de Armadura en +2.',
    'Un escudo de madera reforzado con bordes y umbo de acero.\n* **Bonificador:** `+2` a la Clase de Armadura mientras esté equipado.',
    '{"tipo_equipo": "escudo", "bonificador_ca": 2}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111141',
    'dnd5e', 'equipo', 'Armadura de Cuero Tachonado',
    'Armadura ligera flexible reforzada con remaches metálicos (CA 12 + mod. DES).',
    'Preferida por exploradores y pícaros que priorizan la movilidad.\n* **Clase de Armadura (CA):** `12 + modificador de Destreza`.\n* **Sigilo:** Sin penalización.',
    '{"tipo_equipo": "armadura", "categoria_armadura": "ligera", "ca_base": 12, "max_mod_des": 99}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111142',
    'dnd5e', 'equipo', 'Arco Corto',
    'Arma sencilla a distancia ideal para hostigar enemigos desde cobertura (1d6 perforante).',
    '* **Alcance:** 80/320 pies.\n* **Propiedades:** Munición, a dos manos.\n* **Daño base:** `1d6` perforante (usa Destreza).',
    '{"tipo_equipo": "arma", "categoria_arma": "sencilla", "dado_dano": "1d6", "tipo_dano": "perforante", "atributo": "DES", "bonificador_ataque": 0}'::jsonb,
    true
  ),
  (
    '11111111-1111-1111-1111-111111111151',
    'dnd5e', 'regla', 'Ventaja y Desventaja',
    'Regla central de D&D 5e: lanza 2d20 y quédate con el mayor (Ventaja) o el menor (Desventaja).',
    '### Funcionamiento en Mesa\n* **Ventaja:** Lanza `2d20` y utiliza el resultado más alto.\n* **Desventaja:** Lanza `2d20` y utiliza el resultado más bajo.\n* **Cancelación:** Si una tirada tiene a la vez fuentes de ventaja y desventaja, se anulan entre sí y lanzas `1d20` normal sin importar cuántas fuentes haya.',
    '{"tipo_regla": "combate_y_pruebas"}'::jsonb,
    true
  ),

  -- ===================== L5R: CLANES, FAMILIAS Y ESCUELAS =====================
  (
    '22222222-2222-2222-2222-222222222201',
    'l5r', 'clan', 'Clan del León',
    'La Mano Derecha del Emperador; maestros de la táctica militar, el honor y la historia.',
    '### El Clan del León\nReconocidos como el ejército más disciplinado de Rokugán. Valoran la tradición, la obediencia y el sacrificio por el Imperio.\n* **Anillo de Clan:** +1 Tierra.\n* **Habilidad de Clan:** +1 Mando.\n* **Estatus inicial:** 35.',
    '{"anillo_bono": "tierra", "habilidad_bono": "Mando", "estatus_inicial": 35}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    'l5r', 'clan', 'Clan de la Grulla',
    'La Mano Izquierda del Emperador; árbitros de la corte, la diplomacia y el duelo iaijutsu.',
    '### El Clan de la Grulla\nMaestros de la etiqueta cortesana, las artes y la esgrima letal de un solo corte.\n* **Anillo de Clan:** +1 Aire.\n* **Habilidad de Clan:** +1 Cortesía.\n* **Gloria inicial:** 44.',
    '{"anillo_bono": "aire", "habilidad_bono": "Cortesía", "gloria_inicial": 44}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222211',
    'l5r', 'clan', 'Clan del Fénix',
    'Guardianes del alma del Imperio, eruditos de la magia elemental (shugenja) y el pacifismo.',
    '### El Clan del Fénix\nMaestros en la comunión con los kami y la preservación del saber ancestral.\n* **Anillo de Clan:** +1 Vacío.\n* **Habilidad de Clan:** +1 Teología.\n* **Estatus inicial:** 30.',
    '{"anillo_bono": "vacio", "habilidad_bono": "Teología", "estatus_inicial": 30}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222221',
    'l5r', 'escuela', 'Escuela Bushi Akodo',
    'Guerreros tácticos del Clan del León que dominan el campo de batalla con disciplina férrea.',
    '### Escuela Bushi Akodo (León)\n* **Anillos de Escuela:** +1 Tierra, +1 Fuego.\n* **Honor inicial:** 50.\n* **Rasgo de Escuela (Camino del León):** Cuando falles una tirada de ataque puedes guardar un dado adicional de enfoque Tierra o Fuego en tu siguiente asalto.',
    '{"clan": "Clan del León", "anillos_bono": ["tierra", "fuego"], "honor_inicial": 50}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'l5r', 'escuela', 'Escuela Cortesano Doji',
    'Diplomáticos impecables del Clan de la Grulla capaces de vencer guerras sin desenvainar.',
    '### Escuela Cortesano Doji (Grulla)\n* **Anillos de Escuela:** +1 Aire, +1 Agua.\n* **Honor inicial:** 45.\n* **Rasgo de Escuela (Gracia de Doji):** Reduce en 1 la dificultad de tu primera prueba social en una escena cuando respetes la etiqueta cortesana.',
    '{"clan": "Clan de la Grulla", "anillos_bono": ["aire", "agua"], "honor_inicial": 45}'::jsonb,
    true
  ),

  -- ===================== L5R: TÉCNICAS, EQUIPO Y REGLAS =====================
  (
    '22222222-2222-2222-2222-222222222203',
    'l5r', 'tecnica', 'Kata: Golpe Creciente',
    'Técnica marcial básica (Rango 1) que aprovecha el impulso del desenfunde para abrumar al rival.',
    '* **Tipo:** Kata (Rango 1)\n* **Activación:** Como acción de Ataque con un arma afilada usando el enfoque de Fuego o Aire.\n* **Efecto:** Si tienes éxito, infliges daño adicional igual a tus rangos en *Artes Marciales (Cuerpo a cuerpo)* y reduces en 1 la dificultad de tu siguiente acción de movimiento.',
    '{"tipo_tecnica": "Kata", "rango": 1, "anillos_afines": ["fuego", "aire"]}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222204',
    'l5r', 'tecnica', 'Shuji: Palabras de Jade',
    'Técnica cortesana (Rango 1) que utiliza la etiqueta impecable para desarmar verbalmente a un rival.',
    '* **Tipo:** Shuji (Rango 1)\n* **Activación:** Tirada de *Cortesía (Aire)* contra la Vigilancia del objetivo.\n* **Efecto:** El objetivo sufre confusión social igual a tu anillo de Aire más tus éxitos adicionales.',
    '{"tipo_tecnica": "Shuji", "rango": 1, "anillos_afines": ["aire"]}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222205',
    'l5r', 'equipo', 'Katana Ceremonial',
    'El alma del samurái. Espada curva de filo único forjada con acero plegado.',
    '* **Alcance:** 1\n* **Daño base:** 4 | **Letalidad:** 5 / 7 (a dos manos)\n* **Cualidades:** Ceremonial, Afilada.',
    '{"tipo_equipo": "arma", "alcance": 1, "dano_base": 4, "letalidad": 5, "cualidades": ["Ceremonial", "Afilada"]}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222231',
    'l5r', 'equipo', 'Armadura Lacada de Samurái',
    'Armadura tradicional de placas lacadas que protege en batalla sin sacrificar dignidad.',
    '* **Resistencia Física:** 4 | **Resistencia Sobrenatural:** 0\n* **Cualidades:** Ceremonial, Pesada.\n* **Bonificador:** Incrementa la defensa física al estar equipada.',
    '{"tipo_equipo": "armadura", "bonificador_defensa": 4, "resistencia_fisica": 4, "cualidades": ["Ceremonial", "Pesada"]}'::jsonb,
    true
  ),
  (
    '22222222-2222-2222-2222-222222222241',
    'l5r', 'regla', 'Conflicto, Fatiga y Confusión',
    'Regla base de L5R: equilibrio entre el aguante físico (Fatiga) y el control emocional (Confusión).',
    '### Recursos Vitales en L5R\n* **Aguante:** `(Tierra + Fuego) × 2`. Si tu Fatiga supera tu Aguante, quedas Incapacitado.\n* **Compostura:** `(Tierra + Agua) × 2`. Si tu Confusión supera tu Compostura, pierdes la calma (Comprometido) y no puedes guardar dados con Confusión.\n* **Enmascaramiento:** Puedes desenmascararte en escena para liberar toda tu Confusión a cambio de un coste social o de Honor.',
    '{"tipo_regla": "recursos_vitales"}'::jsonb,
    true
  )
ON CONFLICT (id) DO NOTHING;
