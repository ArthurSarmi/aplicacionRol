-- ============================================================================
-- FASE 4: PERSONAJES (ESTRUCTURA HÍBRIDA JSONB), PRIVACIDAD EN BD Y DEMOS
-- Proyecto: Rollemaster DAW
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. TABLA: public.personajes
-- usuario_id permite NULL únicamente para personajes precargados en campañas Demo
CREATE TABLE IF NOT EXISTS public.personajes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  sistema_juego TEXT NOT NULL CHECK (sistema_juego IN ('dnd5e', 'l5r')),
  avatar_url TEXT,
  nivel_o_rango INTEGER DEFAULT 1,
  atributos_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  recursos_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  habilidades_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  inventario_json JSONB NOT NULL DEFAULT '{"monedas": {}, "objetos": []}'::jsonb,
  historia_publica TEXT,
  historia_secreta TEXT,
  notas_master TEXT,
  actualizado_en TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_personajes_campana
  ON public.personajes(campana_id);
CREATE INDEX IF NOT EXISTS idx_personajes_usuario
  ON public.personajes(usuario_id);

-- 2. TRIGGER DE PROTECCIÓN DE CAMPOS PRIVADOS Y MARCA TEMPORAL
-- Impide que un jugador modifique notas_master incluso si envía un UPDATE manual
CREATE OR REPLACE FUNCTION public.proteger_campos_personaje()
RETURNS TRIGGER AS $$
BEGIN
  NEW.actualizado_en := now();

  IF TG_OP = 'INSERT' THEN
    IF NOT public.es_master_campana(NEW.campana_id) THEN
      NEW.notas_master := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NOT public.es_master_campana(NEW.campana_id) THEN
      NEW.notas_master := OLD.notas_master;
    END IF;
    -- Solo el dueño o el Máster pueden modificar historia_secreta
    IF auth.uid() IS DISTINCT FROM OLD.usuario_id
       AND NOT public.es_master_campana(NEW.campana_id) THEN
      NEW.historia_secreta := OLD.historia_secreta;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_proteger_campos_personaje ON public.personajes;
CREATE TRIGGER trg_proteger_campos_personaje
  BEFORE INSERT OR UPDATE ON public.personajes
  FOR EACH ROW EXECUTE PROCEDURE public.proteger_campos_personaje();

-- 3. RLS EN public.personajes
ALTER TABLE public.personajes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "personajes_select_miembros_o_demo" ON public.personajes;
CREATE POLICY "personajes_select_miembros_o_demo"
  ON public.personajes FOR SELECT
  TO authenticated
  USING (
    usuario_id = auth.uid()
    OR public.es_miembro_campana(campana_id)
    OR EXISTS (
      SELECT 1 FROM public.campanas c
      WHERE c.id = campana_id AND c.es_demo = true
    )
  );

DROP POLICY IF EXISTS "personajes_insert_miembros" ON public.personajes;
CREATE POLICY "personajes_insert_miembros"
  ON public.personajes FOR INSERT
  TO authenticated
  WITH CHECK (
    usuario_id = auth.uid()
    AND public.es_miembro_campana(campana_id)
  );

DROP POLICY IF EXISTS "personajes_update_dueno_o_master" ON public.personajes;
CREATE POLICY "personajes_update_dueno_o_master"
  ON public.personajes FOR UPDATE
  TO authenticated
  USING (
    usuario_id = auth.uid()
    OR public.es_master_campana(campana_id)
  )
  WITH CHECK (
    usuario_id = auth.uid()
    OR public.es_master_campana(campana_id)
  );

DROP POLICY IF EXISTS "personajes_delete_dueno_o_master" ON public.personajes;
CREATE POLICY "personajes_delete_dueno_o_master"
  ON public.personajes FOR DELETE
  TO authenticated
  USING (
    usuario_id = auth.uid()
    OR public.es_master_campana(campana_id)
  );

-- 4. BLINDAJE DE PRIVACIDAD POR COLUMNAS EN POSTGRESQL
-- Revocamos SELECT directo sobre notas_master e historia_secreta en la tabla base;
-- toda lectura autorizada pasa por las RPC seguras que filtran según rol y autoría.
REVOKE ALL ON TABLE public.personajes FROM authenticated;

GRANT SELECT (
  id, campana_id, usuario_id, nombre, sistema_juego, avatar_url,
  nivel_o_rango, atributos_json, recursos_json, habilidades_json,
  inventario_json, historia_publica, actualizado_en
) ON TABLE public.personajes TO authenticated;

GRANT INSERT, UPDATE, DELETE ON TABLE public.personajes TO authenticated;

-- RPC 1: Listar personajes de una campaña con enmascarado real de campos privados
CREATE OR REPLACE FUNCTION public.obtener_personajes_campana(p_campana_id UUID)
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
  es_campana_demo BOOLEAN
) AS $$
DECLARE
  v_es_demo BOOLEAN := false;
  v_es_master BOOLEAN := false;
BEGIN
  SELECT COALESCE(c.es_demo, false)
  INTO v_es_demo
  FROM public.campanas c
  WHERE c.id = p_campana_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_es_master := public.es_master_campana(p_campana_id);

  IF NOT v_es_demo AND NOT public.es_miembro_campana(p_campana_id) THEN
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
    v_es_demo AS es_campana_demo
  FROM public.personajes p
  WHERE p.campana_id = p_campana_id
  ORDER BY p.actualizado_en DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- RPC 2: Obtener ficha completa segura de un único personaje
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
  v_es_demo BOOLEAN := false;
  v_es_master BOOLEAN := false;
BEGIN
  SELECT p.campana_id, COALESCE(c.es_demo, false)
  INTO v_campana_id, v_es_demo
  FROM public.personajes p
  JOIN public.campanas c ON c.id = p.campana_id
  WHERE p.id = p_personaje_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_es_master := public.es_master_campana(v_campana_id);

  IF NOT v_es_demo AND NOT public.es_miembro_campana(v_campana_id) THEN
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

GRANT EXECUTE
  ON FUNCTION public.obtener_personajes_campana(UUID),
              public.obtener_personaje_seguro(UUID)
  TO authenticated;

-- 5. PERSONAJES PRECARGADOS PARA LAS CAMPAÑAS DE DEMOSTRACIÓN (idempotente)
INSERT INTO public.personajes (
  id, campana_id, usuario_id, nombre, sistema_juego, nivel_o_rango,
  atributos_json, recursos_json, habilidades_json, inventario_json,
  historia_publica, historia_secreta, notas_master
)
VALUES
  (
    '88888888-8888-8888-8888-888888888801',
    '99999999-9999-9999-9999-999999999901',
    NULL,
    'Aldric Valen (Demo D&D)',
    'dnd5e',
    3,
    '{
      "raza": "Humano",
      "clase": "Guerrero",
      "FUE": 16,
      "DES": 13,
      "CON": 15,
      "INT": 10,
      "SAB": 12,
      "CAR": 11,
      "dado_golpe": "d10",
      "velocidad": 30
    }'::jsonb,
    '{
      "pv_actual": 28,
      "pv_max": 28,
      "espacios_conjuro_actual": 2,
      "espacios_conjuro_max": 2
    }'::jsonb,
    '[
      {"entrada_id": "11111111-1111-1111-1111-111111111101", "titulo": "Guerrero", "categoria": "clase"},
      {"entrada_id": "11111111-1111-1111-1111-111111111103", "titulo": "Proyectil Mágico", "categoria": "conjuro"},
      {"entrada_id": "11111111-1111-1111-1111-111111111104", "titulo": "Escudo", "categoria": "conjuro"}
    ]'::jsonb,
    '{
      "monedas": {"PO": 45, "PP": 12, "PC": 8},
      "objetos": [
        {
          "id": "demo-dnd-espada",
          "entrada_id": "11111111-1111-1111-1111-111111111105",
          "nombre": "Espada Larga",
          "tipo": "arma",
          "equipado": true,
          "dado_dano": "1d8",
          "tipo_dano": "cortante",
          "atributo": "FUE",
          "bonificador_ataque": 0
        },
        {
          "id": "demo-dnd-cota",
          "entrada_id": "11111111-1111-1111-1111-111111111106",
          "nombre": "Cota de Malla",
          "tipo": "armadura",
          "equipado": true,
          "ca_base": 16,
          "max_mod_des": 0
        },
        {
          "id": "demo-dnd-escudo",
          "entrada_id": "11111111-1111-1111-1111-111111111107",
          "nombre": "Escudo de Acero",
          "tipo": "escudo",
          "equipado": true,
          "bonificador_ca": 2
        },
        {
          "id": "demo-dnd-arco",
          "entrada_id": "11111111-1111-1111-1111-111111111142",
          "nombre": "Arco Corto",
          "tipo": "arma",
          "equipado": false,
          "dado_dano": "1d6",
          "tipo_dano": "perforante",
          "atributo": "DES",
          "bonificador_ataque": 0
        }
      ]
    }'::jsonb,
    'Antiguo guardia de la carretera de Neverwinter que escolta caravanas hacia Phandalin buscando redimir el nombre de su compañía.',
    'Lleva cosida en el forro de su capa una carta sellada que demuestra que el antiguo capitán de su guardia vendió información a la Araña Negra.',
    'El PNJ Sildar Hallwinter reconocerá el emblema de Aldric en Phandalin. Preparar escena de revelación cuando lleguen a la posada.'
  ),
  (
    '88888888-8888-8888-8888-888888888802',
    '99999999-9999-9999-9999-999999999902',
    NULL,
    'Akodo Kenji (Demo L5R)',
    'l5r',
    2,
    '{
      "clan": "Clan del León",
      "familia": "Akodo",
      "escuela": "Escuela Bushi Akodo",
      "anillos": {
        "tierra": 3,
        "agua": 2,
        "fuego": 3,
        "aire": 2,
        "vacio": 2
      },
      "honor": 55,
      "gloria": 44,
      "estatus": 35,
      "px_disponibles": 18,
      "habilidades_rango": {
        "Artes Marciales (Cuerpo a cuerpo)": 2,
        "Mando": 2,
        "Cortesía": 1,
        "Meditación": 1
      }
    }'::jsonb,
    '{
      "fatiga_actual": 2,
      "aguante_max": 12,
      "confusion_actual": 1,
      "compostura_max": 10,
      "puntos_vacio_actual": 2,
      "puntos_vacio_max": 2
    }'::jsonb,
    '[
      {"entrada_id": "22222222-2222-2222-2222-222222222221", "titulo": "Escuela Bushi Akodo", "categoria": "escuela"},
      {"entrada_id": "22222222-2222-2222-2222-222222222203", "titulo": "Kata: Golpe Creciente", "categoria": "tecnica"},
      {"entrada_id": "22222222-2222-2222-2222-222222222204", "titulo": "Shuji: Palabras de Jade", "categoria": "tecnica"}
    ]'::jsonb,
    '{
      "monedas": {"Koku": 6, "Bu": 3, "Zeni": 15},
      "objetos": [
        {
          "id": "demo-l5r-katana",
          "entrada_id": "22222222-2222-2222-2222-222222222205",
          "nombre": "Katana Ceremonial",
          "tipo": "arma",
          "equipado": true,
          "dano_base": 4,
          "letalidad": 5,
          "alcance": 1
        },
        {
          "id": "demo-l5r-armadura",
          "entrada_id": "22222222-2222-2222-2222-222222222231",
          "nombre": "Armadura Lacada de Samurái",
          "tipo": "armadura",
          "equipado": true,
          "bonificador_defensa": 4
        }
      ]
    }'::jsonb,
    'Joven bushi del Clan del León enviado como escolta diplomática a la Corte de Invierno en el Castillo Kyuden Doji.',
    'Hace un año perdonó la vida en secreto a un explorador del Clan de la Grulla que ahora se sienta entre los cortesanos anfitriones.',
    'El cortesano Doji Haruto reconocerá a Kenji en el banquete del acto 2 y le pedirá un favor que pondrá a prueba su Honor.'
  )
ON CONFLICT (id) DO NOTHING;
