-- ============================================================================
-- FASE 1: BASE DE DATOS INICIAL, AUTENTICACIÓN, RLS Y STORAGE
-- Proyecto: Rollemaster DAW
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. TABLA: public.perfiles
CREATE TABLE IF NOT EXISTS public.perfiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  nombre_usuario TEXT UNIQUE NOT NULL,
  nombre_mostrar TEXT,
  avatar_url TEXT,
  biografia TEXT,
  tema_interfaz TEXT DEFAULT 'oscuro' CHECK (tema_interfaz IN ('claro', 'oscuro')),
  sistema_favorito TEXT DEFAULT 'dnd5e' CHECK (sistema_favorito IN ('dnd5e', 'l5r')),
  preferencias_json JSONB DEFAULT '{"sonido_dados": true, "vista_compacta": false}'::jsonb,
  creado_en TIMESTAMPTZ DEFAULT now()
);

-- Trigger automático: crea fila en public.perfiles al registrarse en auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_username TEXT;
  v_display_name TEXT;
BEGIN
  v_username := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'user_name'), ''),
    split_part(NEW.email, '@', 1) || '_' || substr(NEW.id::text, 1, 4)
  );
  v_display_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data->>'user_name'), ''),
    split_part(NEW.email, '@', 1)
  );

  BEGIN
    INSERT INTO public.perfiles (id, nombre_usuario, nombre_mostrar, avatar_url)
    VALUES (
      NEW.id,
      v_username,
      v_display_name,
      NEW.raw_user_meta_data->>'avatar_url'
    );
  EXCEPTION WHEN unique_violation THEN
    INSERT INTO public.perfiles (id, nombre_usuario, nombre_mostrar, avatar_url)
    VALUES (
      NEW.id,
      v_username || '_' || substr(NEW.id::text, 1, 4),
      v_display_name,
      NEW.raw_user_meta_data->>'avatar_url'
    );
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 2. TABLAS: public.campanas y public.participantes_campana
CREATE TABLE IF NOT EXISTS public.campanas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  sistema_juego TEXT NOT NULL CHECK (sistema_juego IN ('dnd5e', 'l5r')),
  codigo_invitacion TEXT UNIQUE NOT NULL,
  imagen_portada_url TEXT,
  es_demo BOOLEAN DEFAULT false,
  creador_id UUID REFERENCES public.perfiles(id) ON DELETE SET NULL,
  creado_en TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.participantes_campana (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campana_id UUID REFERENCES public.campanas(id) ON DELETE CASCADE NOT NULL,
  usuario_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('master', 'jugador')),
  unido_en TIMESTAMPTZ DEFAULT now(),
  UNIQUE(campana_id, usuario_id)
);

CREATE INDEX IF NOT EXISTS idx_participantes_usuario
  ON public.participantes_campana(usuario_id);
CREATE INDEX IF NOT EXISTS idx_participantes_campana
  ON public.participantes_campana(campana_id);

-- 3. FUNCIONES AUXILIARES SECURITY DEFINER (evitan recursión en políticas RLS)
CREATE OR REPLACE FUNCTION public.es_miembro_campana(p_campana_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.participantes_campana
    WHERE campana_id = p_campana_id
      AND usuario_id = auth.uid()
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.es_master_campana(p_campana_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.participantes_campana
    WHERE campana_id = p_campana_id
      AND usuario_id = auth.uid()
      AND rol = 'master'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.comparte_campana_con(p_otro_usuario_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.participantes_campana pc1
    JOIN public.participantes_campana pc2 ON pc1.campana_id = pc2.campana_id
    WHERE pc1.usuario_id = auth.uid()
      AND pc2.usuario_id = p_otro_usuario_id
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 4. ACTIVACIÓN DE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campanas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participantes_campana ENABLE ROW LEVEL SECURITY;

-- Políticas: public.perfiles
DROP POLICY IF EXISTS "perfiles_select_propio_o_companeros" ON public.perfiles;
CREATE POLICY "perfiles_select_propio_o_companeros"
  ON public.perfiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.comparte_campana_con(id)
  );

DROP POLICY IF EXISTS "perfiles_update_propio" ON public.perfiles;
CREATE POLICY "perfiles_update_propio"
  ON public.perfiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "perfiles_insert_propio" ON public.perfiles;
CREATE POLICY "perfiles_insert_propio"
  ON public.perfiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- Políticas: public.campanas
DROP POLICY IF EXISTS "campanas_select_miembros_o_demo" ON public.campanas;
CREATE POLICY "campanas_select_miembros_o_demo"
  ON public.campanas FOR SELECT
  TO authenticated
  USING (
    es_demo = true
    OR creador_id = auth.uid()
    OR public.es_miembro_campana(id)
  );

DROP POLICY IF EXISTS "campanas_insert_autenticado" ON public.campanas;
CREATE POLICY "campanas_insert_autenticado"
  ON public.campanas FOR INSERT
  TO authenticated
  WITH CHECK (creador_id = auth.uid());

DROP POLICY IF EXISTS "campanas_update_master" ON public.campanas;
CREATE POLICY "campanas_update_master"
  ON public.campanas FOR UPDATE
  TO authenticated
  USING (public.es_master_campana(id) OR creador_id = auth.uid())
  WITH CHECK (public.es_master_campana(id) OR creador_id = auth.uid());

DROP POLICY IF EXISTS "campanas_delete_master" ON public.campanas;
CREATE POLICY "campanas_delete_master"
  ON public.campanas FOR DELETE
  TO authenticated
  USING (public.es_master_campana(id) OR creador_id = auth.uid());

-- Políticas: public.participantes_campana
DROP POLICY IF EXISTS "participantes_select_miembros" ON public.participantes_campana;
CREATE POLICY "participantes_select_miembros"
  ON public.participantes_campana FOR SELECT
  TO authenticated
  USING (
    usuario_id = auth.uid()
    OR public.es_miembro_campana(campana_id)
  );

DROP POLICY IF EXISTS "participantes_insert_creador_o_master" ON public.participantes_campana;
CREATE POLICY "participantes_insert_creador_o_master"
  ON public.participantes_campana FOR INSERT
  TO authenticated
  WITH CHECK (
    public.es_master_campana(campana_id)
    OR (
      usuario_id = auth.uid()
      AND rol = 'master'
      AND EXISTS (
        SELECT 1 FROM public.campanas c
        WHERE c.id = campana_id AND c.creador_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "participantes_update_master" ON public.participantes_campana;
CREATE POLICY "participantes_update_master"
  ON public.participantes_campana FOR UPDATE
  TO authenticated
  USING (public.es_master_campana(campana_id))
  WITH CHECK (public.es_master_campana(campana_id));

DROP POLICY IF EXISTS "participantes_delete_master_o_propio" ON public.participantes_campana;
CREATE POLICY "participantes_delete_master_o_propio"
  ON public.participantes_campana FOR DELETE
  TO authenticated
  USING (
    usuario_id = auth.uid()
    OR public.es_master_campana(campana_id)
  );

-- 5. SUPABASE STORAGE: BUCKETS Y POLÍTICAS DE SEGURIDAD
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatares',
  'avatares',
  true,
  2097152, -- 2 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'manuales-pdf',
  'manuales-pdf',
  false,
  52428800, -- 50 MB
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Bucket 'avatares': lectura pública, escritura restringida a la carpeta {user_id}/*
DROP POLICY IF EXISTS "avatares_select_publico" ON storage.objects;
CREATE POLICY "avatares_select_publico"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatares');

DROP POLICY IF EXISTS "avatares_insert_carpeta_propia" ON storage.objects;
CREATE POLICY "avatares_insert_carpeta_propia"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatares'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatares_update_carpeta_propia" ON storage.objects;
CREATE POLICY "avatares_update_carpeta_propia"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatares'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatares_delete_carpeta_propia" ON storage.objects;
CREATE POLICY "avatares_delete_carpeta_propia"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatares'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Bucket 'manuales-pdf': estrictamente privado por carpeta {user_id}/*
DROP POLICY IF EXISTS "manuales_pdf_select_propios" ON storage.objects;
CREATE POLICY "manuales_pdf_select_propios"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'manuales-pdf'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "manuales_pdf_insert_propios" ON storage.objects;
CREATE POLICY "manuales_pdf_insert_propios"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'manuales-pdf'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "manuales_pdf_update_propios" ON storage.objects;
CREATE POLICY "manuales_pdf_update_propios"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'manuales-pdf'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "manuales_pdf_delete_propios" ON storage.objects;
CREATE POLICY "manuales_pdf_delete_propios"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'manuales-pdf'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 6. PERMISOS SQL EXPLÍCITOS (GRANT) PARA EL ROL authenticated
-- Necesarios en PostgreSQL junto con las políticas RLS
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.perfiles, public.campanas, public.participantes_campana
  TO authenticated;

GRANT EXECUTE
  ON FUNCTION public.es_miembro_campana(UUID),
              public.es_master_campana(UUID),
              public.comparte_campana_con(UUID)
  TO authenticated;

-- 7. RESPALDO SEGURO: crear fila en public.perfiles para usuarios creados antes del trigger
INSERT INTO public.perfiles (id, nombre_usuario, nombre_mostrar, avatar_url)
SELECT
  u.id,
  COALESCE(
    NULLIF(trim(u.raw_user_meta_data->>'user_name'), ''),
    split_part(u.email, '@', 1) || '_' || substr(u.id::text, 1, 4)
  ),
  COALESCE(
    NULLIF(trim(u.raw_user_meta_data->>'full_name'), ''),
    split_part(u.email, '@', 1)
  ),
  u.raw_user_meta_data->>'avatar_url'
FROM auth.users u
LEFT JOIN public.perfiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT DO NOTHING;
