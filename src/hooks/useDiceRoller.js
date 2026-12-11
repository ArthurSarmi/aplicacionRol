import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { evaluarTiradaRapida } from '../lib/manualsUtils';
import { lanzarDadosL5r } from '../lib/characterStats';
import { reproducirSonidoTirada } from '../lib/diceAudio';
import { useRealtimeTable } from './useRealtimeTable';

export function useDiceRoller({
  campanaId,
  esDemo = false,
  esMaster = false,
  personajeNombre = '',
}) {
  const { user, perfil } = useAuth();
  const [historial, setHistorial] = useState([]);
  const [ultimaTirada, setUltimaTirada] = useState(null);
  const [cargando, setCargando] = useState(false);

  const sonidoActivo = perfil?.preferencias_json?.sonido_dados ?? true;

  const cargarHistorial = useCallback(async () => {
    if (!supabase || !campanaId || !user?.id || esDemo) return;
    setCargando(true);
    const { data, error } = await supabase
      .from('tiradas_historial')
      .select('*')
      .eq('campana_id', campanaId)
      .order('creado_en', { ascending: false })
      .limit(40);

    setCargando(false);
    if (!error && Array.isArray(data)) {
      setHistorial(data);
    }
  }, [campanaId, user?.id, esDemo]);

  useEffect(() => {
    if (!esDemo && campanaId && user?.id) {
      cargarHistorial();
    } else {
      setHistorial([]);
    }
  }, [campanaId, user?.id, esDemo, cargarHistorial]);

  // En campañas reales, el Máster recibe en vivo las tiradas para auditoría
  useRealtimeTable({
    tabla: 'tiradas_historial',
    campanaId,
    habilitado: !esDemo && Boolean(campanaId),
    onCambio: () => {
      cargarHistorial();
    },
  });

  const lanzarPoliedrico = async ({
    cantidad = 1,
    caras = 20,
    modificador = 0,
    etiqueta = '',
    ocultaMaster = false,
  }) => {
    const modStr =
      modificador > 0 ? `+${modificador}` : modificador < 0 ? `${modificador}` : '';
    const formula = `${cantidad}d${caras}${modStr}`;
    const res = evaluarTiradaRapida(formula);
    if (!res.ok) return res;

    reproducirSonidoTirada({
      habilitado: sonidoActivo,
      esCritico: res.esCritico,
      esPifia: res.esPifia,
    });

    const registro = {
      id: `local-${Date.now()}`,
      campana_id: campanaId,
      usuario_id: user?.id,
      personaje_nombre:
        personajeNombre ||
        perfil?.nombre_mostrar ||
        perfil?.nombre_usuario ||
        'Aventurero',
      etiqueta_tirada: etiqueta.trim() || `Tirada de ${formula}`,
      formula: res.formula,
      desglose_dados: {
        tipo: 'poliedrico',
        dados: res.dados,
        modificador: res.modificador,
      },
      total: res.total,
      es_critico: res.esCritico,
      es_pifia: res.esPifia,
      es_oculta_master: Boolean(esMaster && ocultaMaster),
      creado_en: new Date().toISOString(),
    };

    setUltimaTirada(registro);

    if (esDemo || !supabase || !campanaId || !user?.id) {
      setHistorial((prev) => [registro, ...prev].slice(0, 40));
      return { ok: true, registro };
    }

    const { id: _ignorar, creado_en: _fecha, ...insertPayload } = registro;
    const { data, error } = await supabase
      .from('tiradas_historial')
      .insert(insertPayload)
      .select()
      .single();

    if (!error && data) {
      setUltimaTirada(data);
      setHistorial((prev) => [data, ...prev.filter((r) => r.id !== data.id)].slice(0, 40));
      return { ok: true, registro: data };
    }

    setHistorial((prev) => [registro, ...prev].slice(0, 40));
    return { ok: true, registro };
  };

  const lanzarL5r = async ({
    dadosAnillo = 2,
    dadosHabilidad = 1,
    etiqueta = '',
    ocultaMaster = false,
  }) => {
    const res = lanzarDadosL5r(dadosAnillo, dadosHabilidad);
    const esCritico = res.explosivos > 0 && res.exitos >= 3;
    const esPifia = res.exitos === 0 && res.confusion >= 2;

    reproducirSonidoTirada({
      habilitado: sonidoActivo,
      esCritico,
      esPifia,
    });

    const registro = {
      id: `local-${Date.now()}`,
      campana_id: campanaId,
      usuario_id: user?.id,
      personaje_nombre:
        personajeNombre ||
        perfil?.nombre_mostrar ||
        perfil?.nombre_usuario ||
        'Samurái',
      etiqueta_tirada: etiqueta.trim() || `Tirada L5R (${res.formula})`,
      formula: res.formula,
      desglose_dados: {
        tipo: 'l5r',
        exitos: res.exitos,
        oportunidades: res.oportunidades,
        confusion: res.confusion,
        explosivos: res.explosivos,
        resultados: res.resultados,
      },
      total: res.exitos,
      es_critico: esCritico,
      es_pifia: esPifia,
      es_oculta_master: Boolean(esMaster && ocultaMaster),
      creado_en: new Date().toISOString(),
    };

    setUltimaTirada(registro);

    if (esDemo || !supabase || !campanaId || !user?.id) {
      setHistorial((prev) => [registro, ...prev].slice(0, 40));
      return { ok: true, registro };
    }

    const { id: _ignorar, creado_en: _fecha, ...insertPayload } = registro;
    const { data, error } = await supabase
      .from('tiradas_historial')
      .insert(insertPayload)
      .select()
      .single();

    if (!error && data) {
      setUltimaTirada(data);
      setHistorial((prev) => [data, ...prev.filter((r) => r.id !== data.id)].slice(0, 40));
      return { ok: true, registro: data };
    }

    setHistorial((prev) => [registro, ...prev].slice(0, 40));
    return { ok: true, registro };
  };

  return {
    historial,
    ultimaTirada,
    cargando,
    lanzarPoliedrico,
    lanzarL5r,
    recargarHistorial: cargarHistorial,
  };
}
