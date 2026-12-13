-- ============================================================================
-- FASE 5 (AMPLIACIÓN): MAPA / TABLERO TÁCTICO EN TIEMPO REAL
-- Proyecto: Rollemaster DAW
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. TABLA: public.escena_mapas (1 tablero activo por campaña)
CREATE TABLE IF NOT EXISTS public.escena_mapas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL UNIQUE,
  titulo TEXT NOT NULL DEFAULT 'Escena Principal',
  imagen_url TEXT,
  mostrar_cuadricula BOOLEAN NOT NULL DEFAULT true,
  columnas_cuadricula INTEGER NOT NULL DEFAULT 16 CHECK (columnas_cuadricula BETWEEN 6 AND 40),
  permitir_movimiento_jugadores BOOLEAN NOT NULL DEFAULT true,
  actualizado_en TIMESTAMPTZ DEFAULT now()
);

-- 2. TABLA: public.escena_mapa_tokens (fichas de PJ, aliados, enemigos y marcadores)
CREATE TABLE IF NOT EXISTS public.escena_mapa_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  personaje_id UUID REFERENCES public.personajes(id) ON DELETE SET NULL,
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'enemigo' CHECK (tipo IN ('pj', 'aliado', 'enemigo', 'marcador')),
  avatar_url TEXT,
  color TEXT NOT NULL DEFAULT '#b45309',
  x NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (x >= 0 AND x <= 100),
  y NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (y >= 0 AND y <= 100),
  tamano INTEGER NOT NULL DEFAULT 1 CHECK (tamano BETWEEN 1 AND 3),
  visible_jugadores BOOLEAN NOT NULL DEFAULT true,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_escena_mapa_tokens_campana
  ON public.escena_mapa_tokens(campana_id);

-- 3. PERMISOS Y ROW LEVEL SECURITY (RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.escena_mapas, public.escena_mapa_tokens TO authenticated;

ALTER TABLE public.escena_mapas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escena_mapa_tokens ENABLE ROW LEVEL SECURITY;

-- Políticas: escena_mapas
DROP POLICY IF EXISTS "escena_mapas_select_miembros_o_demo" ON public.escena_mapas;
CREATE POLICY "escena_mapas_select_miembros_o_demo"
  ON public.escena_mapas FOR SELECT
  TO authenticated
  USING (
    public.es_miembro_campana(campana_id)
    OR EXISTS (
      SELECT 1 FROM public.campanas c
      WHERE c.id = campana_id AND c.es_demo = true
    )
  );

DROP POLICY IF EXISTS "escena_mapas_master_all" ON public.escena_mapas;
CREATE POLICY "escena_mapas_master_all"
  ON public.escena_mapas FOR ALL
  TO authenticated
  USING (public.es_master_campana(campana_id))
  WITH CHECK (public.es_master_campana(campana_id));

-- Políticas: escena_mapa_tokens
DROP POLICY IF EXISTS "escena_mapa_tokens_select_miembros_o_demo" ON public.escena_mapa_tokens;
CREATE POLICY "escena_mapa_tokens_select_miembros_o_demo"
  ON public.escena_mapa_tokens FOR SELECT
  TO authenticated
  USING (
    public.es_master_campana(campana_id)
    OR (
      visible_jugadores = true
      AND (
        public.es_miembro_campana(campana_id)
        OR EXISTS (
          SELECT 1 FROM public.campanas c
          WHERE c.id = campana_id AND c.es_demo = true
        )
      )
    )
  );

DROP POLICY IF EXISTS "escena_mapa_tokens_master_all" ON public.escena_mapa_tokens;
CREATE POLICY "escena_mapa_tokens_master_all"
  ON public.escena_mapa_tokens FOR ALL
  TO authenticated
  USING (public.es_master_campana(campana_id))
  WITH CHECK (public.es_master_campana(campana_id));

DROP POLICY IF EXISTS "escena_mapa_tokens_jugador_mueve_su_ficha" ON public.escena_mapa_tokens;
CREATE POLICY "escena_mapa_tokens_jugador_mueve_su_ficha"
  ON public.escena_mapa_tokens FOR UPDATE
  TO authenticated
  USING (
    personaje_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.personajes p
      WHERE p.id = personaje_id AND p.usuario_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.escena_mapas m
      WHERE m.campana_id = escena_mapa_tokens.campana_id
        AND m.permitir_movimiento_jugadores = true
    )
  )
  WITH CHECK (
    personaje_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.personajes p
      WHERE p.id = personaje_id AND p.usuario_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.escena_mapas m
      WHERE m.campana_id = escena_mapa_tokens.campana_id
        AND m.permitir_movimiento_jugadores = true
    )
  );

-- 4. PUBLICACIÓN EN SUPABASE REALTIME (idempotente)
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['escena_mapas', 'escena_mapa_tokens']
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- 5. DATOS DE DEMOSTRACIÓN PARA TABLEROS DEMO (solo si existen las campañas/personajes demo)
INSERT INTO public.escena_mapas (campana_id, titulo, mostrar_cuadricula, columnas_cuadricula, permitir_movimiento_jugadores)
SELECT id,
  CASE WHEN sistema_juego = 'dnd5e' THEN 'Ruinas de Phandalin — Patio Norte' ELSE 'Posada del Sauce Llorón — Salón' END,
  true,
  CASE WHEN sistema_juego = 'dnd5e' THEN 16 ELSE 14 END,
  true
FROM public.campanas
WHERE es_demo = true
ON CONFLICT (campana_id) DO NOTHING;

INSERT INTO public.escena_mapa_tokens (id, campana_id, personaje_id, nombre, tipo, color, x, y, tamano, visible_jugadores)
SELECT
  '77777777-0000-4000-8000-000000000002'::uuid,
  c.id,
  NULL,
  'Bandido 1',
  'enemigo',
  '#dc2626',
  62, 35, 1, true
FROM public.campanas c
WHERE c.es_demo = true AND c.sistema_juego = 'dnd5e'
LIMIT 1
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.escena_mapa_tokens (id, campana_id, personaje_id, nombre, tipo, color, x, y, tamano, visible_jugadores)
SELECT
  '77777777-0000-4000-8000-000000000003'::uuid,
  c.id,
  NULL,
  'Capitán Trasgo',
  'enemigo',
  '#991b1b',
  72, 28, 2, false
FROM public.campanas c
WHERE c.es_demo = true AND c.sistema_juego = 'dnd5e'
LIMIT 1
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.escena_mapa_tokens (id, campana_id, personaje_id, nombre, tipo, color, x, y, tamano, visible_jugadores)
SELECT
  '77777777-0000-4000-8000-000000000005'::uuid,
  c.id,
  NULL,
  'Ronin Sospechoso',
  'enemigo',
  '#b91c1c',
  65, 40, 1, true
FROM public.campanas c
WHERE c.es_demo = true AND c.sistema_juego = 'l5r'
LIMIT 1
ON CONFLICT (id) DO NOTHING;

-- Añadir tokens para los PJs demo si existen en public.personajes
INSERT INTO public.escena_mapa_tokens (id, campana_id, personaje_id, nombre, tipo, avatar_url, color, x, y, tamano, visible_jugadores)
SELECT
  '77777777-0000-4000-8000-000000000001'::uuid,
  p.campana_id,
  p.id,
  p.nombre,
  'pj',
  p.avatar_url,
  '#2563eb',
  28, 65, 1, true
FROM public.personajes p
JOIN public.campanas c ON c.id = p.campana_id
WHERE c.es_demo = true AND c.sistema_juego = 'dnd5e'
LIMIT 1
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.escena_mapa_tokens (id, campana_id, personaje_id, nombre, tipo, avatar_url, color, x, y, tamano, visible_jugadores)
SELECT
  '77777777-0000-4000-8000-000000000004'::uuid,
  p.campana_id,
  p.id,
  p.nombre,
  'pj',
  p.avatar_url,
  '#0f766e',
  32, 62, 1, true
FROM public.personajes p
JOIN public.campanas c ON c.id = p.campana_id
WHERE c.es_demo = true AND c.sistema_juego = 'l5r'
LIMIT 1
ON CONFLICT (id) DO NOTHING;
