-- ============================================================================
-- FASE 5: LANZADOR DE DADOS, ESCENA EN TIEMPO REAL, PISTAS Y DIARIO DE SESIONES
-- Proyecto: Rollemaster DAW
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. TABLAS DE ESCENA, NARRATIVA Y TIRADAS
CREATE TABLE IF NOT EXISTS public.escena_pnjs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  pv_actual INTEGER NOT NULL DEFAULT 10,
  pv_max INTEGER NOT NULL DEFAULT 10,
  defensa INTEGER DEFAULT 10,
  notas_combate TEXT,
  visible_jugadores BOOLEAN DEFAULT false,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_escena_pnjs_campana
  ON public.escena_pnjs(campana_id);

CREATE TABLE IF NOT EXISTS public.escena_iniciativa (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  nombre_combatiente TEXT NOT NULL,
  valor_iniciativa INTEGER NOT NULL DEFAULT 0,
  es_pnj BOOLEAN DEFAULT false,
  referencia_id UUID,
  es_turno_actual BOOLEAN DEFAULT false,
  visible_jugadores BOOLEAN DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_escena_iniciativa_campana
  ON public.escena_iniciativa(campana_id);

CREATE TABLE IF NOT EXISTS public.campana_pistas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  titulo TEXT NOT NULL,
  contenido TEXT NOT NULL,
  imagen_url TEXT,
  estado_revelado BOOLEAN DEFAULT false,
  destinatario_id UUID REFERENCES public.perfiles(id) ON DELETE SET NULL,
  revelado_en TIMESTAMPTZ,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campana_pistas_campana
  ON public.campana_pistas(campana_id);

CREATE TABLE IF NOT EXISTS public.campana_diario (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  numero_sesion INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  resumen_md TEXT NOT NULL,
  autor_id UUID REFERENCES public.perfiles(id) ON DELETE SET NULL,
  fecha_sesion DATE DEFAULT CURRENT_DATE,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campana_diario_campana
  ON public.campana_diario(campana_id);

CREATE TABLE IF NOT EXISTS public.tiradas_historial (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  personaje_nombre TEXT,
  etiqueta_tirada TEXT,
  formula TEXT NOT NULL,
  desglose_dados JSONB NOT NULL,
  total INTEGER NOT NULL,
  es_critico BOOLEAN DEFAULT false,
  es_pifia BOOLEAN DEFAULT false,
  es_oculta_master BOOLEAN DEFAULT false,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tiradas_campana_fecha
  ON public.tiradas_historial(campana_id, creado_en DESC);

-- 2. ACTIVACIÓN DE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.escena_pnjs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escena_iniciativa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campana_pistas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campana_diario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tiradas_historial ENABLE ROW LEVEL SECURITY;

-- Políticas: public.escena_pnjs
DROP POLICY IF EXISTS "pnjs_select_master_o_visibles" ON public.escena_pnjs;
CREATE POLICY "pnjs_select_master_o_visibles"
  ON public.escena_pnjs FOR SELECT
  TO authenticated
  USING (
    public.es_master_campana(campana_id)
    OR (visible_jugadores = true AND public.es_miembro_campana(campana_id))
    OR EXISTS (
      SELECT 1 FROM public.campanas c WHERE c.id = campana_id AND c.es_demo = true
    )
  );

DROP POLICY IF EXISTS "pnjs_all_master" ON public.escena_pnjs;
CREATE POLICY "pnjs_all_master"
  ON public.escena_pnjs FOR ALL
  TO authenticated
  USING (public.es_master_campana(campana_id))
  WITH CHECK (public.es_master_campana(campana_id));

-- Políticas: public.escena_iniciativa
DROP POLICY IF EXISTS "iniciativa_select_miembros_o_demo" ON public.escena_iniciativa;
CREATE POLICY "iniciativa_select_miembros_o_demo"
  ON public.escena_iniciativa FOR SELECT
  TO authenticated
  USING (
    public.es_master_campana(campana_id)
    OR (visible_jugadores = true AND public.es_miembro_campana(campana_id))
    OR EXISTS (
      SELECT 1 FROM public.campanas c WHERE c.id = campana_id AND c.es_demo = true
    )
  );

DROP POLICY IF EXISTS "iniciativa_all_master" ON public.escena_iniciativa;
CREATE POLICY "iniciativa_all_master"
  ON public.escena_iniciativa FOR ALL
  TO authenticated
  USING (public.es_master_campana(campana_id))
  WITH CHECK (public.es_master_campana(campana_id));

-- Políticas: public.campana_pistas
DROP POLICY IF EXISTS "pistas_select_master_o_reveladas" ON public.campana_pistas;
CREATE POLICY "pistas_select_master_o_reveladas"
  ON public.campana_pistas FOR SELECT
  TO authenticated
  USING (
    public.es_master_campana(campana_id)
    OR (
      estado_revelado = true
      AND (destinatario_id IS NULL OR destinatario_id = auth.uid())
      AND public.es_miembro_campana(campana_id)
    )
    OR EXISTS (
      SELECT 1 FROM public.campanas c WHERE c.id = campana_id AND c.es_demo = true
    )
  );

DROP POLICY IF EXISTS "pistas_all_master" ON public.campana_pistas;
CREATE POLICY "pistas_all_master"
  ON public.campana_pistas FOR ALL
  TO authenticated
  USING (public.es_master_campana(campana_id))
  WITH CHECK (public.es_master_campana(campana_id));

-- Políticas: public.campana_diario (Máster y jugadores cronistas)
DROP POLICY IF EXISTS "diario_select_miembros_o_demo" ON public.campana_diario;
CREATE POLICY "diario_select_miembros_o_demo"
  ON public.campana_diario FOR SELECT
  TO authenticated
  USING (
    public.es_miembro_campana(campana_id)
    OR EXISTS (
      SELECT 1 FROM public.campanas c WHERE c.id = campana_id AND c.es_demo = true
    )
  );

DROP POLICY IF EXISTS "diario_insert_miembros" ON public.campana_diario;
CREATE POLICY "diario_insert_miembros"
  ON public.campana_diario FOR INSERT
  TO authenticated
  WITH CHECK (
    public.es_miembro_campana(campana_id)
    AND autor_id = auth.uid()
  );

DROP POLICY IF EXISTS "diario_update_autor_o_master" ON public.campana_diario;
CREATE POLICY "diario_update_autor_o_master"
  ON public.campana_diario FOR UPDATE
  TO authenticated
  USING (autor_id = auth.uid() OR public.es_master_campana(campana_id))
  WITH CHECK (autor_id = auth.uid() OR public.es_master_campana(campana_id));

DROP POLICY IF EXISTS "diario_delete_autor_o_master" ON public.campana_diario;
CREATE POLICY "diario_delete_autor_o_master"
  ON public.campana_diario FOR DELETE
  TO authenticated
  USING (autor_id = auth.uid() OR public.es_master_campana(campana_id));

-- Políticas: public.tiradas_historial
-- Cada jugador solo lee SUS tiradas; el Máster audita TODAS las de su campaña
DROP POLICY IF EXISTS "tiradas_select_propio_o_master" ON public.tiradas_historial;
CREATE POLICY "tiradas_select_propio_o_master"
  ON public.tiradas_historial FOR SELECT
  TO authenticated
  USING (
    usuario_id = auth.uid()
    OR public.es_master_campana(campana_id)
  );

DROP POLICY IF EXISTS "tiradas_insert_miembro" ON public.tiradas_historial;
CREATE POLICY "tiradas_insert_miembro"
  ON public.tiradas_historial FOR INSERT
  TO authenticated
  WITH CHECK (
    usuario_id = auth.uid()
    AND public.es_miembro_campana(campana_id)
    AND (es_oculta_master = false OR public.es_master_campana(campana_id))
  );

DROP POLICY IF EXISTS "tiradas_delete_propio_o_master" ON public.tiradas_historial;
CREATE POLICY "tiradas_delete_propio_o_master"
  ON public.tiradas_historial FOR DELETE
  TO authenticated
  USING (
    usuario_id = auth.uid()
    OR public.es_master_campana(campana_id)
  );

-- 3. PERMISOS SQL EXPLÍCITOS (GRANT)
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.escena_pnjs,
           public.escena_iniciativa,
           public.campana_pistas,
           public.campana_diario,
           public.tiradas_historial
  TO authenticated;

-- 4. HABILITAR SUPABASE REALTIME EN LAS TABLAS DE SESIÓN EN VIVO
DO $$
DECLARE
  v_tabla TEXT;
BEGIN
  FOREACH v_tabla IN ARRAY ARRAY[
    'escena_iniciativa',
    'escena_pnjs',
    'campana_pistas',
    'campana_diario',
    'tiradas_historial',
    'personajes'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = v_tabla
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_tabla);
    END IF;
  END LOOP;
END $$;

-- 5. DATOS DE DEMOSTRACIÓN PARA PISTAS, DIARIO, PNJS E INICIATIVA (idempotente)
INSERT INTO public.campana_pistas (id, campana_id, titulo, contenido, estado_revelado, revelado_en)
VALUES
  (
    '77777777-7777-7777-7777-777777777701',
    '99999999-9999-9999-9999-999999999901',
    'Contrato de Gundren Rockseeker',
    'El enano Gundren os ha prometido 10 piezas de oro a cada uno por escoltar una carreta de suministros hasta el pueblo fronterizo de Phandalin.',
    true,
    now()
  ),
  (
    '77777777-7777-7777-7777-777777777702',
    '99999999-9999-9999-9999-999999999901',
    'Mapa Secreto de la Cueva del Oleaje',
    'Este pergamino oculto muestra la entrada escondida a la antigua forja de conjuros. (Pulsa Revelar en vista Máster para ver la animación del sello de lacre).',
    false,
    NULL
  ),
  (
    '77777777-7777-7777-7777-777777777703',
    '99999999-9999-9999-9999-999999999902',
    'Misiva Sellada del Clan del Escorpión',
    'Una carta perfumada con tinta bermellón insinúa que uno de los consejeros del Castillo Kyuden Doji oculta un pacto secreto.',
    false,
    NULL
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.campana_diario (id, campana_id, numero_sesion, titulo, resumen_md)
VALUES
  (
    '66666666-6666-6666-6666-666666666601',
    '99999999-9999-9999-9999-999999999901',
    1,
    'Emboscada en el Camino Alto',
    '### Resumen de la Sesión\nEl grupo partió de **Neverwinter** escoltando la carreta de suministros.\n* Encontraron dos caballos abatidos pertenecientes a Gundren Rockseeker.\n* Sufrieron una emboscada goblin y descubrieron un sendero hacia su guarida.'
  ),
  (
    '66666666-6666-6666-6666-666666666602',
    '99999999-9999-9999-9999-999999999902',
    1,
    'Llegada a la Corte de Invierno',
    '### Crónica de Rokugán\nLos enviados del **Clan del León** fueron recibidos en los jardines nevados de *Kyuden Doji*.\n* Se celebró la ceremonia del té con tensión diplomática entre Grulla y León.'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.escena_pnjs (id, campana_id, nombre, pv_actual, pv_max, defensa, notas_combate, visible_jugadores)
VALUES
  (
    '55555555-5555-5555-5555-555555555501',
    '99999999-9999-9999-9999-999999999901',
    'Goblin Emboscador 1',
    7, 7, 15,
    'Cimitarra +4 (1d6+2) · Arco corto +4 (1d6+2). Acción astuta: Escabullirse.',
    true
  ),
  (
    '55555555-5555-5555-5555-555555555502',
    '99999999-9999-9999-9999-999999999901',
    'Klarg el Osgo (Oculto)',
    27, 27, 16,
    'Lucero del alba +4 (2d8+2). Espera tras la cascada.',
    false
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.escena_iniciativa (id, campana_id, nombre_combatiente, valor_iniciativa, es_pnj, es_turno_actual, visible_jugadores)
VALUES
  (
    '44444444-4444-4444-4444-444444444401',
    '99999999-9999-9999-9999-999999999901',
    'Aldric Valen (Demo D&D)',
    17, false, true, true
  ),
  (
    '44444444-4444-4444-4444-444444444402',
    '99999999-9999-9999-9999-999999999901',
    'Goblin Emboscador 1',
    13, true, false, true
  )
ON CONFLICT (id) DO NOTHING;
