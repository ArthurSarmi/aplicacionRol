import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { generarCodigoInvitacion } from '../lib/campaignUtils';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

const CampaignContext = createContext(null);

export function CampaignProvider({ children }) {
  const { user } = useAuth();
  const { fijarSistemaCampana } = useTheme();

  const [misCampanas, setMisCampanas] = useState([]);
  const [campanasDemo, setCampanasDemo] = useState([]);
  const [campanaActiva, setCampanaActiva] = useState(null);
  const [participantesActivos, setParticipantesActivos] = useState([]);
  const [miRolActivo, setMiRolActivo] = useState(null); // 'master' | 'jugador' | null
  const [cargandoCampanas, setCargandoCampanas] = useState(false);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorCampanas, setErrorCampanas] = useState('');

  const cargarCampanas = useCallback(async () => {
    if (!supabase || !user?.id) {
      setMisCampanas([]);
      setCampanasDemo([]);
      return;
    }

    setCargandoCampanas(true);
    setErrorCampanas('');
    try {
      const [resParticipaciones, resDemos] = await Promise.all([
        supabase
          .from('participantes_campana')
          .select(
            'rol, unido_en, campana:campanas(id, titulo, descripcion, sistema_juego, codigo_invitacion, imagen_portada_url, es_demo, creador_id, creado_en)'
          )
          .eq('usuario_id', user.id)
          .order('unido_en', { ascending: false }),
        supabase
          .from('campanas')
          .select('*')
          .eq('es_demo', true)
          .order('sistema_juego', { ascending: true }),
      ]);

      if (resParticipaciones.error) {
        throw resParticipaciones.error;
      }
      if (resDemos.error) {
        throw resDemos.error;
      }

      const propias = (resParticipaciones.data || [])
        .filter((item) => item.campana && !item.campana.es_demo)
        .map((item) => ({
          ...item.campana,
          miRol: item.rol,
          unidoEn: item.unido_en,
        }));

      setMisCampanas(propias);
      setCampanasDemo(resDemos.data || []);
    } catch (err) {
      setErrorCampanas(
        err?.message || 'No se pudieron cargar las campañas. Inténtalo de nuevo.'
      );
    } finally {
      setCargandoCampanas(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      cargarCampanas();
    } else {
      setMisCampanas([]);
      setCampanasDemo([]);
      setCampanaActiva(null);
      setParticipantesActivos([]);
      setMiRolActivo(null);
      fijarSistemaCampana(null);
    }
  }, [user?.id, cargarCampanas, fijarSistemaCampana]);

  const abrirCampana = useCallback(
    async (campanaId) => {
      if (!supabase || !user?.id || !campanaId) {
        return { ok: false, error: 'Campaña no válida.' };
      }

      setCargandoDetalle(true);
      try {
        const { data: campana, error: errCampana } = await supabase
          .from('campanas')
          .select('*')
          .eq('id', campanaId)
          .maybeSingle();

        if (errCampana) throw errCampana;
        if (!campana) {
          setCampanaActiva(null);
          setParticipantesActivos([]);
          setMiRolActivo(null);
          fijarSistemaCampana(null);
          return {
            ok: false,
            error: 'No tienes acceso a esta campaña o no existe.',
          };
        }

        const { data: participantes, error: errPart } = await supabase
          .from('participantes_campana')
          .select(
            'id, rol, unido_en, usuario_id, perfil:perfiles(id, nombre_usuario, nombre_mostrar, avatar_url)'
          )
          .eq('campana_id', campanaId)
          .order('rol', { ascending: false });

        if (errPart) {
          console.error('Error al cargar participantes:', errPart.message);
        }

        const listaParticipantes = participantes || [];
        const miParticipacion = listaParticipantes.find(
          (p) => p.usuario_id === user.id
        );

        const rolCalculado = miParticipacion
          ? miParticipacion.rol
          : campana.creador_id === user.id
            ? 'master'
            : campana.es_demo
              ? 'jugador'
              : null;

        setCampanaActiva(campana);
        setParticipantesActivos(listaParticipantes);
        setMiRolActivo(rolCalculado);
        // Cambio automático del tema camaleónico según el sistema de la campaña
        fijarSistemaCampana(campana.sistema_juego);

        return { ok: true, campana, rol: rolCalculado };
      } catch (err) {
        return {
          ok: false,
          error: err?.message || 'Error al abrir la campaña.',
        };
      } finally {
        setCargandoDetalle(false);
      }
    },
    [user?.id, fijarSistemaCampana]
  );

  const cerrarCampanaActiva = useCallback(() => {
    setCampanaActiva(null);
    setParticipantesActivos([]);
    setMiRolActivo(null);
    fijarSistemaCampana(null);
  }, [fijarSistemaCampana]);

  const crearCampana = async ({ titulo, descripcion, sistemaJuego }) => {
    if (!supabase || !user?.id) {
      return { ok: false, error: 'Debes iniciar sesión para crear una campaña.' };
    }

    const tituloLimpio = titulo.trim();
    if (tituloLimpio.length < 3) {
      return {
        ok: false,
        error: 'El título de la campaña debe tener al menos 3 caracteres.',
      };
    }

    const sistemaValido = sistemaJuego === 'l5r' ? 'l5r' : 'dnd5e';
    const codigo = generarCodigoInvitacion(sistemaValido);

    const { data, error } = await supabase
      .from('campanas')
      .insert({
        titulo: tituloLimpio,
        descripcion: descripcion?.trim() || null,
        sistema_juego: sistemaValido,
        codigo_invitacion: codigo,
        creador_id: user.id,
        es_demo: false,
      })
      .select()
      .single();

    if (error) {
      return {
        ok: false,
        error: `No se pudo crear la campaña: ${error.message}`,
      };
    }

    // Respaldo por si el trigger aún no se hubiera ejecutado
    await supabase
      .from('participantes_campana')
      .upsert(
        { campana_id: data.id, usuario_id: user.id, rol: 'master' },
        { onConflict: 'campana_id,usuario_id', ignoreDuplicates: true }
      );

    await cargarCampanas();
    return { ok: true, campana: data };
  };

  const unirsePorCodigo = async (codigo) => {
    if (!supabase || !user?.id) {
      return { ok: false, error: 'Debes iniciar sesión para unirte a una campaña.' };
    }

    const codigoLimpio = codigo.trim().toUpperCase();
    if (!codigoLimpio) {
      return { ok: false, error: 'Introduce un código de invitación.' };
    }

    const { data, error } = await supabase.rpc('unirse_campana_por_codigo', {
      p_codigo: codigoLimpio,
    });

    if (error) {
      return {
        ok: false,
        error:
          'No se pudo validar el código. Asegúrate de haber ejecutado la migración SQL de la Fase 2.',
      };
    }

    if (!data?.ok) {
      return {
        ok: false,
        error: data?.error || 'Código de invitación no válido.',
      };
    }

    await cargarCampanas();
    return data;
  };

  const actualizarCampana = async (campanaId, { titulo, descripcion }) => {
    if (!supabase || !campanaId) {
      return { ok: false, error: 'Campaña no válida.' };
    }

    const tituloLimpio = titulo.trim();
    if (tituloLimpio.length < 3) {
      return {
        ok: false,
        error: 'El título debe tener al menos 3 caracteres.',
      };
    }

    const { data, error } = await supabase
      .from('campanas')
      .update({
        titulo: tituloLimpio,
        descripcion: descripcion?.trim() || null,
      })
      .eq('id', campanaId)
      .select()
      .single();

    if (error) {
      return { ok: false, error: error.message };
    }

    setCampanaActiva(data);
    await cargarCampanas();
    return { ok: true, campana: data };
  };

  const regenerarCodigoInvitacion = async (campanaId, sistemaJuego) => {
    if (!supabase || !campanaId) return { ok: false, error: 'Campaña no válida.' };
    const nuevoCodigo = generarCodigoInvitacion(sistemaJuego);

    const { data, error } = await supabase
      .from('campanas')
      .update({ codigo_invitacion: nuevoCodigo })
      .eq('id', campanaId)
      .select()
      .single();

    if (error) {
      return { ok: false, error: error.message };
    }

    setCampanaActiva(data);
    await cargarCampanas();
    return { ok: true, codigo: data.codigo_invitacion };
  };

  const eliminarCampana = async (campanaId) => {
    if (!supabase || !campanaId) return { ok: false, error: 'Campaña no válida.' };
    const { error } = await supabase.from('campanas').delete().eq('id', campanaId);
    if (error) return { ok: false, error: error.message };

    cerrarCampanaActiva();
    await cargarCampanas();
    return { ok: true };
  };

  const abandonarCampana = async (campanaId) => {
    if (!supabase || !user?.id || !campanaId) {
      return { ok: false, error: 'Operación no válida.' };
    }
    const { error } = await supabase
      .from('participantes_campana')
      .delete()
      .eq('campana_id', campanaId)
      .eq('usuario_id', user.id);

    if (error) return { ok: false, error: error.message };

    cerrarCampanaActiva();
    await cargarCampanas();
    return { ok: true };
  };

  const value = {
    misCampanas,
    campanasDemo,
    campanaActiva,
    participantesActivos,
    miRolActivo,
    cargandoCampanas,
    cargandoDetalle,
    errorCampanas,
    cargarCampanas,
    abrirCampana,
    cerrarCampanaActiva,
    crearCampana,
    unirsePorCodigo,
    actualizarCampana,
    regenerarCodigoInvitacion,
    eliminarCampana,
    abandonarCampana,
  };

  return (
    <CampaignContext.Provider value={value}>{children}</CampaignContext.Provider>
  );
}

export function useCampaign() {
  const ctx = useContext(CampaignContext);
  if (!ctx) {
    throw new Error('useCampaign debe utilizarse dentro de un CampaignProvider.');
  }
  return ctx;
}
