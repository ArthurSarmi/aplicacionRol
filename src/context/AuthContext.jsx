import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { traducirErrorAuth } from '../lib/authErrors';

const AuthContext = createContext(null);

function aplicarPreferenciasVisuales(sistema, tema) {
  const root = document.documentElement;
  const sistemaValido = sistema === 'l5r' ? 'l5r' : 'dnd5e';
  const esOscuro = tema !== 'claro';

  root.setAttribute('data-system', sistemaValido);
  root.classList.toggle('dark', esOscuro);
  root.classList.toggle('light', !esOscuro);

  try {
    localStorage.setItem('rollemaster_sistema', sistemaValido);
    localStorage.setItem('rollemaster_tema', esOscuro ? 'oscuro' : 'claro');
  } catch {
    // Ignora errores de almacenamiento en modo privado estricto
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [cargandoPerfil, setCargandoPerfil] = useState(false);

  const user = session?.user ?? null;

  const cargarPerfil = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setPerfil(null);
      return null;
    }

    setCargandoPerfil(true);
    try {
      const { data, error } = await supabase
        .from('perfiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error al cargar el perfil:', error.message);
        return null;
      }

      setPerfil(data);
      if (data) {
        aplicarPreferenciasVisuales(data.sistema_favorito, data.tema_interfaz);
      }
      return data;
    } finally {
      setCargandoPerfil(false);
    }
  }, []);

  // Aplicar preferencias locales guardadas al arrancar
  useEffect(() => {
    try {
      const sistemaGuardado = localStorage.getItem('rollemaster_sistema') || 'dnd5e';
      const temaGuardado = localStorage.getItem('rollemaster_tema') || 'oscuro';
      aplicarPreferenciasVisuales(sistemaGuardado, temaGuardado);
    } catch {
      aplicarPreferenciasVisuales('dnd5e', 'oscuro');
    }
  }, []);

  // Inicializar sesión y suscripción a cambios de autenticación
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCargando(false);
      return undefined;
    }

    let activo = true;

    supabase.auth.getSession().then(({ data: { session: sesionInicial } }) => {
      if (!activo) return;
      setSession(sesionInicial);
      setCargando(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nuevaSesion) => {
      if (!activo) return;
      setSession(nuevaSesion);
      setCargando(false);
    });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, []);

  // Cargar perfil fuera del callback de onAuthStateChange para evitar bloqueos
  useEffect(() => {
    if (user?.id) {
      cargarPerfil(user.id);
    } else {
      setPerfil(null);
    }
  }, [user?.id, cargarPerfil]);

  const iniciarSesion = async ({ email, password }) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase no está configurado en el archivo .env.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { ok: false, error: traducirErrorAuth(error) };
    }

    return { ok: true, data };
  };

  const iniciarSesionOAuth = async (provider = 'github') => {
    if (!supabase) {
      return { ok: false, error: 'Supabase no está configurado en el archivo .env.' };
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      return { ok: false, error: traducirErrorAuth(error) };
    }

    return { ok: true };
  };

  const registrarUsuario = async ({ email, password, nombreUsuario, nombreMostrar }) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase no está configurado en el archivo .env.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login?verificado=1`,
        data: {
          user_name: nombreUsuario.trim(),
          full_name: (nombreMostrar || nombreUsuario).trim(),
        },
      },
    });

    if (error) {
      return { ok: false, error: traducirErrorAuth(error) };
    }

    // Supabase devuelve identities vacío si el correo ya estaba registrado y confirmado
    if (data?.user?.identities && data.user.identities.length === 0) {
      return {
        ok: false,
        error: 'Ya existe una cuenta registrada con ese correo electrónico.',
      };
    }

    return {
      ok: true,
      requiereConfirmacion: !data.session,
      data,
    };
  };

  const cerrarSesion = async () => {
    if (!supabase) return { ok: true };
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { ok: false, error: traducirErrorAuth(error) };
    }
    setPerfil(null);
    return { ok: true };
  };

  const solicitarRecuperacionPassword = async (email) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase no está configurado en el archivo .env.' };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/actualizar-password`,
    });

    if (error) {
      return { ok: false, error: traducirErrorAuth(error) };
    }

    return { ok: true };
  };

  const actualizarPassword = async (nuevaPassword) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase no está configurado en el archivo .env.' };
    }

    const { error } = await supabase.auth.updateUser({
      password: nuevaPassword,
    });

    if (error) {
      return { ok: false, error: traducirErrorAuth(error) };
    }

    return { ok: true };
  };

  const actualizarPerfil = async (cambios) => {
    if (!supabase || !user) {
      return { ok: false, error: 'Debes iniciar sesión para actualizar tu perfil.' };
    }

    const { data, error } = await supabase
      .from('perfiles')
      .update(cambios)
      .eq('id', user.id)
      .select()
      .single();

    if (error) {
      return { ok: false, error: traducirErrorAuth(error) };
    }

    setPerfil(data);
    aplicarPreferenciasVisuales(data.sistema_favorito, data.tema_interfaz);
    return { ok: true, data };
  };

  const subirAvatar = async (archivo) => {
    if (!supabase || !user) {
      return { ok: false, error: 'Debes iniciar sesión para subir un avatar.' };
    }

    const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!tiposPermitidos.includes(archivo.type)) {
      return { ok: false, error: 'Formato no permitido. Usa JPG, PNG, WebP o GIF.' };
    }

    if (archivo.size > 2 * 1024 * 1024) {
      return { ok: false, error: 'La imagen no puede superar los 2 MB.' };
    }

    const extension = archivo.name.split('.').pop()?.toLowerCase() || 'png';
    const rutaArchivo = `${user.id}/avatar-${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('avatares')
      .upload(rutaArchivo, archivo, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) {
      return { ok: false, error: `Error al subir la imagen: ${uploadError.message}` };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatares').getPublicUrl(rutaArchivo);

    return actualizarPerfil({ avatar_url: publicUrl });
  };

  const value = {
    session,
    user,
    perfil,
    cargando,
    cargandoPerfil,
    iniciarSesion,
    iniciarSesionOAuth,
    registrarUsuario,
    cerrarSesion,
    solicitarRecuperacionPassword,
    actualizarPassword,
    actualizarPerfil,
    subirAvatar,
    recargarPerfil: () => (user?.id ? cargarPerfil(user.id) : Promise.resolve(null)),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }
  return ctx;
}
