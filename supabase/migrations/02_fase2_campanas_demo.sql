-- ============================================================================
-- FASE 2: CAMPAÑAS, ROLES DINÁMICOS, INVITACIONES Y CAMPAÑAS DEMO
-- Proyecto: Rollemaster DAW
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. TRIGGER AUTOMÁTICO: al crear una campaña, su creador recibe el rol 'master'
CREATE OR REPLACE FUNCTION public.handle_new_campaign()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.creador_id IS NOT NULL THEN
    INSERT INTO public.participantes_campana (campana_id, usuario_id, rol)
    VALUES (NEW.id, NEW.creador_id, 'master')
    ON CONFLICT (campana_id, usuario_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_campaign_created ON public.campanas;
CREATE TRIGGER on_campaign_created
  AFTER INSERT ON public.campanas
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_campaign();

-- 2. RPC SEGURA: unirse a una campaña por código de invitación (asigna rol 'jugador')
-- Permite buscar por código sin exponer campañas privadas mediante SELECT abierto
CREATE OR REPLACE FUNCTION public.unirse_campana_por_codigo(p_codigo TEXT)
RETURNS JSONB AS $$
DECLARE
  v_usuario_id UUID := auth.uid();
  v_codigo_limpio TEXT := upper(trim(COALESCE(p_codigo, '')));
  v_campana RECORD;
  v_ya_miembro BOOLEAN;
BEGIN
  IF v_usuario_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Debes iniciar sesión para unirte a una campaña.'
    );
  END IF;

  IF v_codigo_limpio = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Introduce un código de invitación válido.'
    );
  END IF;

  SELECT id, titulo, sistema_juego, es_demo
  INTO v_campana
  FROM public.campanas
  WHERE upper(codigo_invitacion) = v_codigo_limpio
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'No se encontró ninguna campaña con ese código de invitación.'
    );
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.participantes_campana
    WHERE campana_id = v_campana.id
      AND usuario_id = v_usuario_id
  ) INTO v_ya_miembro;

  IF v_ya_miembro THEN
    RETURN jsonb_build_object(
      'ok', true,
      'ya_miembro', true,
      'campana_id', v_campana.id,
      'titulo', v_campana.titulo,
      'sistema_juego', v_campana.sistema_juego
    );
  END IF;

  INSERT INTO public.participantes_campana (campana_id, usuario_id, rol)
  VALUES (v_campana.id, v_usuario_id, 'jugador')
  ON CONFLICT (campana_id, usuario_id) DO NOTHING;

  RETURN jsonb_build_object(
    'ok', true,
    'ya_miembro', false,
    'campana_id', v_campana.id,
    'titulo', v_campana.titulo,
    'sistema_juego', v_campana.sistema_juego
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE
  ON FUNCTION public.unirse_campana_por_codigo(TEXT)
  TO authenticated;

-- 3. CAMPAÑAS DE DEMOSTRACIÓN PARA EL ONBOARDING (idempotente)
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
    'Campaña de demostración ambientada en Rokugán para probar el widget de los 5 Anillos, el tema papel washi/laca negra y las técnicas de escuela.',
    'l5r',
    'DEMO-L5R5',
    true
  )
ON CONFLICT (id) DO NOTHING;
