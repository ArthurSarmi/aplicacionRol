import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('tu-proyecto.supabase.co')
);

/**
 * Cliente público de Supabase (usa únicamente la clave `anon` y confía en RLS).
 * Devuelve `null` si las variables de entorno aún no han sido configuradas.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Comprueba la conectividad básica con el servicio de autenticación de Supabase.
 */
export async function comprobarConexionSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      estado: 'sin_configurar',
      mensaje:
        'Faltan las variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el archivo .env.',
    };
  }

  try {
    const respuesta = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: {
        apikey: supabaseAnonKey,
      },
    });

    if (!respuesta.ok) {
      return {
        ok: false,
        estado: 'error',
        mensaje: `Supabase respondió con código ${respuesta.status}. Revisa tu URL y clave pública.`,
      };
    }

    const { error } = await supabase.auth.getSession();
    if (error) {
      return {
        ok: false,
        estado: 'error',
        mensaje: `Error al verificar la sesión: ${error.message}`,
      };
    }

    return {
      ok: true,
      estado: 'conectado',
      mensaje: 'Conexión real verificada correctamente con tu proyecto de Supabase.',
    };
  } catch (err) {
    return {
      ok: false,
      estado: 'error',
      mensaje: `No se pudo conectar con Supabase: ${err.message}`,
    };
  }
}
