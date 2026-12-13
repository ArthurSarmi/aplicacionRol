-- ============================================================================
-- MIGRACIÓN 10: Permitir Personajes Independientes (sin campaña asignada)
-- ============================================================================

-- 1. Hacer campana_id opcional en public.personajes
ALTER TABLE public.personajes
  ALTER COLUMN campana_id DROP NOT NULL;

-- 2. Actualizar política de INSERT para permitir campana_id IS NULL si es el propio usuario
DROP POLICY IF EXISTS "personajes_insert_miembros" ON public.personajes;
CREATE POLICY "personajes_insert_miembros"
  ON public.personajes FOR INSERT
  TO authenticated
  WITH CHECK (
    usuario_id = auth.uid()
    AND (
      campana_id IS NULL
      OR public.es_miembro_campana(campana_id)
    )
  );

-- 3. Actualizar RPC obtener_personaje_seguro para soportar campana_id IS NULL
CREATE OR REPLACE FUNCTION public.obtener_personaje_seguro(p_personaje_id UUID)
RETURNS TABLE (
  id UUID,
  campana_id UUID,
  usuario_id UUID,
  nombre TEXT,
  sistema_juego TEXT,
  avatar_url TEXT,
  nivel_o_rango INTEGER,
  atributos_json JSONB,
  recursos_json JSONB,
  habilidades_json JSONB,
  inventario_json JSONB,
  historia_publica TEXT,
  historia_secreta TEXT,
  notas_master TEXT,
  actualizado_en TIMESTAMPTZ,
  es_campana_demo BOOLEAN,
  puede_ver_historia_secreta BOOLEAN,
  puede_editar BOOLEAN,
  es_master BOOLEAN
) AS $$
DECLARE
  v_campana_id UUID;
  v_usuario_id UUID;
  v_es_demo BOOLEAN := false;
  v_es_master BOOLEAN := false;
BEGIN
  SELECT p.campana_id, p.usuario_id, COALESCE(c.es_demo, false)
  INTO v_campana_id, v_usuario_id, v_es_demo
  FROM public.personajes p
  LEFT JOIN public.campanas c ON c.id = p.campana_id
  WHERE p.id = p_personaje_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_campana_id IS NOT NULL THEN
    v_es_master := public.es_master_campana(v_campana_id);
  END IF;

  IF NOT v_es_demo
     AND v_usuario_id IS DISTINCT FROM auth.uid()
     AND (v_campana_id IS NULL OR NOT public.es_miembro_campana(v_campana_id)) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.campana_id,
    p.usuario_id,
    p.nombre,
    p.sistema_juego,
    p.avatar_url,
    p.nivel_o_rango,
    p.atributos_json,
    p.recursos_json,
    p.habilidades_json,
    p.inventario_json,
    p.historia_publica,
    CASE
      WHEN v_es_demo OR v_es_master OR p.usuario_id = auth.uid()
        THEN p.historia_secreta
      ELSE NULL
    END AS historia_secreta,
    CASE
      WHEN v_es_demo OR v_es_master
        THEN p.notas_master
      ELSE NULL
    END AS notas_master,
    p.actualizado_en,
    v_es_demo AS es_campana_demo,
    (v_es_demo OR v_es_master OR p.usuario_id = auth.uid()) AS puede_ver_historia_secreta,
    (v_es_demo OR v_es_master OR p.usuario_id = auth.uid()) AS puede_editar,
    v_es_master AS es_master
  FROM public.personajes p
  WHERE p.id = p_personaje_id;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;
