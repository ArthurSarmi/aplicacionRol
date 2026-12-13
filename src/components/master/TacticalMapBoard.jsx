import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Grid3X3,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Map as MapIcon,
  Plus,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';

const COLORES_TOKEN = [
  { id: '#2563eb', nombre: 'Azul (PJ)' },
  { id: '#0f766e', nombre: 'Jade (Aliado)' },
  { id: '#dc2626', nombre: 'Carmesí (Enemigo)' },
  { id: '#b45309', nombre: 'Ámbar (Jefe)' },
  { id: '#7c3aed', nombre: 'Púrpura (Arcano)' },
  { id: '#475569', nombre: 'Pizarra (Marcador)' },
];

const ETIQUETAS_TIPO = {
  pj: 'PJ',
  aliado: 'Aliado',
  enemigo: 'Enemigo',
  marcador: 'Marcador',
};

/**
 * Tablero táctico / Escena visual en tiempo real estilo VTT (Roll20).
 * Permite al DM cargar mapas o imágenes descriptivas, activar cuadrícula,
 * colocar fichas de PJs/PNJs/enemigos y moverlas con sincronización Realtime.
 */
export default function TacticalMapBoard({
  campanaId,
  esMaster,
  userId,
  personajes = [],
  esDemo = false,
  esModoEnPartida = false,
}) {
  const [mapa, setMapa] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [pnjs, setPnjs] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [subiendoImg, setSubiendoImg] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Controles del DM
  const [tituloInput, setTituloInput] = useState('Escena Principal');
  const [imagenInput, setImagenInput] = useState('');
  const [mostrarConfig, setMostrarConfig] = useState(false);
  const [mostrarFormToken, setMostrarFormToken] = useState(false);

  // Nuevo token rápido
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoTipo, setNuevoTipo] = useState('enemigo');
  const [nuevoColor, setNuevoColor] = useState('#dc2626');
  const [nuevoTamano, setNuevoTamano] = useState(1);
  const [nuevoVisible, setNuevoVisible] = useState(true);
  const [nuevoAvatarUrl, setNuevoAvatarUrl] = useState('');
  const [subiendoAvatarToken, setSubiendoAvatarToken] = useState(null);
  const [snapCuadricula, setSnapCuadricula] = useState(true);

  // Estado de arrastre (Pointer Events)
  const boardRef = useRef(null);
  const [arrastrando, setArrastrando] = useState(null); // { id, x, y }

  const cargarTodo = useCallback(async () => {
    if (!campanaId) return;
    setCargando(true);
    setErrorMsg('');

    const [resMapa, resTokens, resPnjs] = await Promise.all([
      supabase
        .from('escena_mapas')
        .select('*')
        .eq('campana_id', campanaId)
        .maybeSingle(),
      supabase
        .from('escena_mapa_tokens')
        .select('*')
        .eq('campana_id', campanaId)
        .order('creado_en', { ascending: true }),
      esMaster
        ? supabase
            .from('escena_pnjs')
            .select('id, nombre, visible_jugadores')
            .eq('campana_id', campanaId)
            .order('creado_en', { ascending: true })
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (resMapa.error) {
      setErrorMsg(
        'No se pudo cargar el tablero. Asegúrate de haber ejecutado supabase/migrations/08_mapa_tablero_realtime.sql.'
      );
      setCargando(false);
      return;
    }

    setMapa(resMapa.data || null);
    if (resMapa.data) {
      setTituloInput(resMapa.data.titulo || 'Escena Principal');
      setImagenInput(resMapa.data.imagen_url || '');
    }
    setTokens(resTokens.data || []);
    setPnjs(resPnjs.data || []);
    setCargando(false);
  }, [campanaId, esMaster]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // Suscripción Realtime para el mapa y sus fichas
  useRealtimeTable({
    tabla: 'escena_mapas',
    campanaId,
    habilitado: !esDemo && Boolean(campanaId),
    onCambio: ({ eventType, new: nuevo, old: antiguo }) => {
      if (eventType === 'DELETE') {
        setMapa((prev) => (prev?.id === antiguo?.id ? null : prev));
      } else if (nuevo) {
        setMapa(nuevo);
        setTituloInput(nuevo.titulo || 'Escena Principal');
        setImagenInput(nuevo.imagen_url || '');
      }
    },
  });

  useRealtimeTable({
    tabla: 'escena_mapa_tokens',
    campanaId,
    habilitado: !esDemo && Boolean(campanaId),
    onCambio: ({ eventType, new: nuevo, old: antiguo }) => {
      if (eventType === 'INSERT' && nuevo) {
        setTokens((prev) =>
          prev.some((t) => t.id === nuevo.id) ? prev : [...prev, nuevo]
        );
      } else if (eventType === 'UPDATE' && nuevo) {
        setTokens((prev) => prev.map((t) => (t.id === nuevo.id ? nuevo : t)));
      } else if (eventType === 'DELETE' && antiguo) {
        setTokens((prev) => prev.filter((t) => t.id !== antiguo.id));
      }
    },
  });

  const misPersonajesIds = useMemo(
    () =>
      new Set(
        personajes.filter((p) => p.usuario_id === userId).map((p) => p.id)
      ),
    [personajes, userId]
  );

  const personajesPorId = useMemo(
    () => new Map((personajes || []).map((p) => [p.id, p])),
    [personajes]
  );

  const obtenerAvatarToken = useCallback(
    (token) =>
      (token.personaje_id && personajesPorId.get(token.personaje_id)?.avatar_url) ||
      token.avatar_url ||
      null,
    [personajesPorId]
  );

  const tokensVisibles = useMemo(
    () => (esMaster ? tokens : tokens.filter((t) => t.visible_jugadores)),
    [tokens, esMaster]
  );

  const puedeMoverToken = useCallback(
    (token) => {
      if (esDemo) return esMaster || misPersonajesIds.has(token.personaje_id);
      if (esMaster) return true;
      return (
        Boolean(mapa?.permitir_movimiento_jugadores) &&
        Boolean(token.personaje_id) &&
        misPersonajesIds.has(token.personaje_id)
      );
    },
    [esDemo, esMaster, mapa?.permitir_movimiento_jugadores, misPersonajesIds]
  );

  const guardarConfigMapa = async (parche) => {
    if (!esMaster || !campanaId) return;
    setErrorMsg('');

    const payload = {
      campana_id: campanaId,
      titulo: parche.titulo ?? mapa?.titulo ?? tituloInput ?? 'Escena Principal',
      imagen_url:
        parche.imagen_url !== undefined
          ? parche.imagen_url
          : mapa?.imagen_url ?? null,
      mostrar_cuadricula:
        parche.mostrar_cuadricula ?? mapa?.mostrar_cuadricula ?? true,
      columnas_cuadricula:
        parche.columnas_cuadricula ?? mapa?.columnas_cuadricula ?? 16,
      permitir_movimiento_jugadores:
        parche.permitir_movimiento_jugadores ??
        mapa?.permitir_movimiento_jugadores ??
        true,
      actualizado_en: new Date().toISOString(),
    };

    if (esDemo) {
      setMapa((prev) => ({ ...(prev || {}), ...payload }));
      return;
    }

    const { data, error } = await supabase
      .from('escena_mapas')
      .upsert(payload, { onConflict: 'campana_id' })
      .select()
      .single();

    if (error) {
      setErrorMsg(`No se pudo guardar el mapa: ${error.message}`);
      return;
    }
    setMapa(data);
  };

  const handleSubirImagen = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setSubiendoImg(true);
    setErrorMsg('');

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const ruta = `${userId}/mapas/${Date.now()}.${ext}`;
    const { error: errUp } = await supabase.storage
      .from('avatares')
      .upload(ruta, file, { upsert: true });

    if (errUp) {
      setErrorMsg(`Error al subir la imagen: ${errUp.message}`);
      setSubiendoImg(false);
      e.target.value = '';
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatares').getPublicUrl(ruta);

    setImagenInput(publicUrl);
    await guardarConfigMapa({ imagen_url: publicUrl });
    setSubiendoImg(false);
    e.target.value = '';
  };

  const anadirToken = async ({
    nombre,
    tipo = 'enemigo',
    color = '#dc2626',
    avatar_url = null,
    personaje_id = null,
    tamano = 1,
    visible_jugadores = true,
  }) => {
    if (!esMaster || !campanaId || !nombre.trim()) return;
    setErrorMsg('');

    // Ligero desplazamiento para que no caigan todos apilados en el centro exacto
    const offset = (tokens.length % 5) * 4 - 8;
    const nuevoToken = {
      campana_id: campanaId,
      personaje_id,
      nombre: nombre.trim(),
      tipo,
      avatar_url,
      color,
      x: Math.min(92, Math.max(8, 50 + offset)),
      y: Math.min(92, Math.max(8, 50 + offset)),
      tamano,
      visible_jugadores,
    };

    if (esDemo) {
      setTokens((prev) => [
        ...prev,
        { ...nuevoToken, id: `demo-token-${Date.now()}` },
      ]);
      return;
    }

    const { data, error } = await supabase
      .from('escena_mapa_tokens')
      .insert(nuevoToken)
      .select()
      .single();

    if (error) {
      setErrorMsg(`No se pudo añadir la ficha: ${error.message}`);
      return;
    }
    setTokens((prev) =>
      prev.some((t) => t.id === data.id) ? prev : [...prev, data]
    );
  };

  const subirImagenAvatarToken = async (file) => {
    if (!file) return null;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('La imagen de la ficha no puede superar los 2 MB.');
      return null;
    }
    setErrorMsg('');
    if (esDemo) {
      return URL.createObjectURL(file);
    }
    if (!supabase || !userId) return null;

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const ruta = `${userId}/tokens/${Date.now()}.${ext}`;
    const { error: errUp } = await supabase.storage
      .from('avatares')
      .upload(ruta, file, { upsert: true });

    if (errUp) {
      setErrorMsg(`Error al subir imagen de ficha: ${errUp.message}`);
      return null;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatares').getPublicUrl(ruta);
    return publicUrl;
  };

  const handleSubirAvatarNuevoToken = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSubiendoAvatarToken('nuevo');
    const url = await subirImagenAvatarToken(file);
    if (url) setNuevoAvatarUrl(url);
    setSubiendoAvatarToken(null);
  };

  const handleCambiarAvatarTokenExistente = async (token, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !esMaster) return;
    setSubiendoAvatarToken(token.id);
    const url = await subirImagenAvatarToken(file);
    setSubiendoAvatarToken(null);
    if (!url) return;

    if (esDemo) {
      setTokens((prev) =>
        prev.map((t) => (t.id === token.id ? { ...t, avatar_url: url } : t))
      );
      return;
    }

    const { error } = await supabase
      .from('escena_mapa_tokens')
      .update({ avatar_url: url })
      .eq('id', token.id);

    if (error) {
      setErrorMsg(`No se pudo actualizar la imagen de la ficha: ${error.message}`);
    } else {
      setTokens((prev) =>
        prev.map((t) => (t.id === token.id ? { ...t, avatar_url: url } : t))
      );
    }
  };

  const handleCrearTokenManual = async (e) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) return;
    await anadirToken({
      nombre: nuevoNombre,
      tipo: nuevoTipo,
      color: nuevoColor,
      avatar_url: nuevoAvatarUrl.trim() || null,
      tamano: nuevoTamano,
      visible_jugadores: nuevoVisible,
    });
    setNuevoNombre('');
    setNuevoAvatarUrl('');
    setMostrarFormToken(false);
  };

  const toggleVisibilidadToken = async (token) => {
    if (!esMaster) return;
    if (esDemo) {
      setTokens((prev) =>
        prev.map((t) =>
          t.id === token.id
            ? { ...t, visible_jugadores: !t.visible_jugadores }
            : t
        )
      );
      return;
    }
    const { error } = await supabase
      .from('escena_mapa_tokens')
      .update({ visible_jugadores: !token.visible_jugadores })
      .eq('id', token.id);
    if (!error) {
      setTokens((prev) =>
        prev.map((t) =>
          t.id === token.id
            ? { ...t, visible_jugadores: !t.visible_jugadores }
            : t
        )
      );
    }
  };

  const eliminarToken = async (tokenId) => {
    if (!esMaster) return;
    if (esDemo) {
      setTokens((prev) => prev.filter((t) => t.id !== tokenId));
      return;
    }
    const { error } = await supabase
      .from('escena_mapa_tokens')
      .delete()
      .eq('id', tokenId);
    if (!error) {
      setTokens((prev) => prev.filter((t) => t.id !== tokenId));
    }
  };

  const limpiarFichas = async () => {
    if (!esMaster || tokens.length === 0) return;
    if (esDemo) {
      setTokens([]);
      return;
    }
    const { error } = await supabase
      .from('escena_mapa_tokens')
      .delete()
      .eq('campana_id', campanaId);
    if (!error) setTokens([]);
  };

  // Cálculo de coordenadas en % respecto al tablero (con snap opcional)
  const calcularCoords = useCallback(
    (clientX, clientY) => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return null;

      let x = ((clientX - rect.left) / rect.width) * 100;
      let y = ((clientY - rect.top) / rect.height) * 100;

      if (snapCuadricula && (mapa?.mostrar_cuadricula ?? true)) {
        const cols = mapa?.columnas_cuadricula || 16;
        const stepX = 100 / cols;
        // Cuadrícula cuadrada aproximada según proporción 16:9
        const rows = Math.max(4, Math.round((cols * rect.height) / rect.width));
        const stepY = 100 / rows;
        x = Math.floor(x / stepX) * stepX + stepX / 2;
        y = Math.floor(y / stepY) * stepY + stepY / 2;
      }

      return {
        x: Number(Math.min(97, Math.max(3, x)).toFixed(2)),
        y: Number(Math.min(97, Math.max(3, y)).toFixed(2)),
      };
    },
    [mapa?.columnas_cuadricula, mapa?.mostrar_cuadricula, snapCuadricula]
  );

  const handlePointerDownToken = (e, token) => {
    if (!puedeMoverToken(token)) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setArrastrando({ id: token.id, x: Number(token.x), y: Number(token.y) });
  };

  const handlePointerMoveBoard = (e) => {
    if (!arrastrando) return;
    const coords = calcularCoords(e.clientX, e.clientY);
    if (!coords) return;
    setArrastrando((prev) => (prev ? { ...prev, ...coords } : null));
  };

  const handlePointerUpBoard = async () => {
    if (!arrastrando) return;
    const { id, x, y } = arrastrando;
    setArrastrando(null);

    setTokens((prev) =>
      prev.map((t) => (t.id === id ? { ...t, x, y } : t))
    );

    if (esDemo) return;

    const { error } = await supabase
      .from('escena_mapa_tokens')
      .update({ x, y })
      .eq('id', id);

    if (error) {
      setErrorMsg(`No se pudo mover la ficha: ${error.message}`);
      cargarTodo();
    }
  };

  const columnas = mapa?.columnas_cuadricula || 16;
  const mostrarCuadricula = mapa?.mostrar_cuadricula ?? true;
  const permitirJugadores = mapa?.permitir_movimiento_jugadores ?? true;

  if (cargando) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-14 text-sm text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin text-accent" />
        Cargando tablero táctico...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-xs text-danger">
          {errorMsg}
        </div>
      )}

      {/* Barra superior del Tablero */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card">
        <div className="flex items-center gap-2.5">
          <MapIcon className="h-5 w-5 text-accent" />
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              {mapa?.titulo || 'Escena Principal'}
            </h2>
            <p className="text-xs text-ink-muted">
              {mostrarCuadricula
                ? `Tablero táctico con cuadrícula (${columnas} col.)`
                : 'Imagen de escena / descripción'}
              {' · '}
              {permitirJugadores
                ? 'Los jugadores pueden mover su ficha'
                : 'Movimiento exclusivo del Máster'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mostrarCuadricula && (
            <button
              type="button"
              onClick={() => setSnapCuadricula((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                snapCuadricula
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border bg-surface-elevated text-ink-muted'
              }`}
              title="Ajustar fichas al centro de cada casilla"
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Imán: {snapCuadricula ? 'Sí' : 'Libre'}
            </button>
          )}

          {esMaster && (
            <>
              <button
                type="button"
                onClick={() =>
                  guardarConfigMapa({ mostrar_cuadricula: !mostrarCuadricula })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
              >
                <Grid3X3 className="h-3.5 w-3.5 text-accent" />
                {mostrarCuadricula ? 'Modo Imagen' : 'Mostrar Cuadrícula'}
              </button>

              <button
                type="button"
                onClick={() =>
                  guardarConfigMapa({
                    permitir_movimiento_jugadores: !permitirJugadores,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
              >
                {permitirJugadores ? (
                  <Unlock className="h-3.5 w-3.5 text-success" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-amber-500" />
                )}
                {permitirJugadores ? 'Jugadores mueven PJ' : 'Solo Máster mueve'}
              </button>

              <button
                type="button"
                onClick={() => setMostrarConfig((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
              >
                <ImageIcon className="h-3.5 w-3.5 text-accent" />
                Mapa / Imagen
              </button>

              <button
                type="button"
                onClick={() => setMostrarFormToken((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                Añadir ficha
              </button>
            </>
          )}
        </div>
      </div>

      {/* Panel de configuración del Mapa / Imagen (solo DM) */}
      {esMaster && mostrarConfig && (
        <div className="space-y-3 rounded-2xl border border-accent/30 bg-surface p-4 shadow-card">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                Título de la escena
              </label>
              <input
                type="text"
                value={tituloInput}
                onChange={(e) => setTituloInput(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                placeholder="Ej. Taberna del Dragón"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                URL de imagen / mapa (o sube un archivo)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={imagenInput}
                  onChange={(e) => setImagenInput(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                  placeholder="https://..."
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-semibold text-ink hover:border-accent">
                  {subiendoImg ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-accent" />
                  )}
                  Subir
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSubirImagen}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                Columnas de cuadrícula
              </label>
              <select
                value={columnas}
                onChange={(e) =>
                  guardarConfigMapa({
                    columnas_cuadricula: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink outline-none focus:border-accent"
              >
                {[10, 12, 14, 16, 20, 24].map((n) => (
                  <option key={n} value={n}>
                    {n} columnas
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {mapa?.imagen_url && (
              <button
                type="button"
                onClick={() => {
                  setImagenInput('');
                  guardarConfigMapa({ imagen_url: null });
                }}
                className="rounded-lg border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/10"
              >
                Quitar imagen
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                guardarConfigMapa({
                  titulo: tituloInput.trim() || 'Escena Principal',
                  imagen_url: imagenInput.trim() || null,
                })
              }
              className="rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              Guardar escena
            </button>
          </div>
        </div>
      )}

      {/* Panel para añadir fichas (PJs, PNJs o ficha manual) */}
      {esMaster && mostrarFormToken && (
        <div className="space-y-4 rounded-2xl border border-accent/30 bg-surface p-4 shadow-card">
          {/* Importar PJs de la campaña en 1 clic */}
          {personajes.length > 0 && (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                <Users className="h-3.5 w-3.5 text-accent" />
                Añadir personajes de la campaña al tablero:
              </p>
              <div className="flex flex-wrap gap-2">
                {personajes.map((pj) => (
                  <button
                    key={pj.id}
                    type="button"
                    onClick={() =>
                      anadirToken({
                        nombre: pj.nombre,
                        tipo: 'pj',
                        color: '#2563eb',
                        avatar_url: pj.avatar_url || null,
                        personaje_id: pj.id,
                        tamano: 1,
                        visible_jugadores: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-accent" />
                    {pj.nombre}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Importar PNJs de la escena */}
          {pnjs.length > 0 && (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                <Layers className="h-3.5 w-3.5 text-secondary" />
                Añadir PNJs / Enemigos de la escena:
              </p>
              <div className="flex flex-wrap gap-2">
                {pnjs.map((pnj) => (
                  <button
                    key={pnj.id}
                    type="button"
                    onClick={() =>
                      anadirToken({
                        nombre: pnj.nombre,
                        tipo: 'enemigo',
                        color: '#dc2626',
                        tamano: 1,
                        visible_jugadores: pnj.visible_jugadores,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
                  >
                    <Plus className="h-3.5 w-3.5 text-danger" />
                    {pnj.nombre}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Crear ficha personalizada */}
          <form
            onSubmit={handleCrearTokenManual}
            className="grid gap-3 border-t border-border pt-3 sm:grid-cols-5"
          >
            <input
              type="text"
              value={nuevoNombre}
              onChange={(e) => setNuevoNombre(e.target.value)}
              placeholder="Nombre (ej. Goblin 1, Cofre)"
              className="sm:col-span-2 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink outline-none focus:border-accent"
              required
            />
            <select
              value={nuevoTipo}
              onChange={(e) => {
                const t = e.target.value;
                setNuevoTipo(t);
                if (t === 'pj') setNuevoColor('#2563eb');
                else if (t === 'aliado') setNuevoColor('#0f766e');
                else if (t === 'enemigo') setNuevoColor('#dc2626');
                else setNuevoColor('#475569');
              }}
              className="rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink outline-none focus:border-accent"
            >
              <option value="enemigo">Enemigo</option>
              <option value="aliado">Aliado</option>
              <option value="pj">PJ</option>
              <option value="marcador">Marcador</option>
            </select>
            <select
              value={nuevoTamano}
              onChange={(e) => setNuevoTamano(Number(e.target.value))}
              className="rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink outline-none focus:border-accent"
            >
              <option value={1}>Tamaño 1×1 (Normal)</option>
              <option value={2}>Tamaño 2×2 (Grande)</option>
              <option value={3}>Tamaño 3×3 (Enorme)</option>
            </select>
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {COLORES_TOKEN.slice(0, 4).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setNuevoColor(c.id)}
                    title={c.nombre}
                    className={`h-6 w-6 rounded-full border-2 ${
                      nuevoColor === c.id
                        ? 'border-white scale-110'
                        : 'border-transparent opacity-70'
                    }`}
                    style={{ backgroundColor: c.id }}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
              >
                Crear
              </button>
            </div>
            <div className="sm:col-span-5 flex flex-wrap items-center gap-2">
              {nuevoAvatarUrl ? (
                <img
                  src={nuevoAvatarUrl}
                  alt="Vista previa ficha"
                  className="h-8 w-8 rounded-full border border-accent object-cover"
                />
              ) : (
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: nuevoColor }}
                >
                  {(nuevoNombre || 'F').slice(0, 2).toUpperCase()}
                </span>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent">
                {subiendoAvatarToken === 'nuevo' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                ) : (
                  <Camera className="h-3.5 w-3.5 text-accent" />
                )}
                Subir imagen de ficha
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleSubirAvatarNuevoToken}
                  className="hidden"
                />
              </label>
              <input
                type="url"
                value={nuevoAvatarUrl}
                onChange={(e) => setNuevoAvatarUrl(e.target.value)}
                placeholder="O pega URL de imagen (opcional)"
                className="min-w-[200px] flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-1.5 text-xs text-ink outline-none focus:border-accent"
              />
              {nuevoAvatarUrl && (
                <button
                  type="button"
                  onClick={() => setNuevoAvatarUrl('')}
                  className="text-xs font-semibold text-danger hover:underline"
                >
                  Quitar
                </button>
              )}
            </div>
            <label className="sm:col-span-5 inline-flex items-center gap-2 text-xs text-ink-muted">
              <input
                type="checkbox"
                checked={nuevoVisible}
                onChange={(e) => setNuevoVisible(e.target.checked)}
                className="rounded border-border"
              />
              Visible inmediatamente para los jugadores
            </label>
          </form>
        </div>
      )}

      {/* Área del Tablero / Mapa Interactivo */}
      <div
        ref={boardRef}
        onPointerMove={handlePointerMoveBoard}
        onPointerUp={handlePointerUpBoard}
        onPointerCancel={handlePointerUpBoard}
        className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-card select-none touch-none"
        style={
          mapa?.imagen_url
            ? {
                backgroundImage: `url(${mapa.imagen_url})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {
                backgroundImage:
                  'radial-gradient(circle at 50% 35%, rgba(180, 140, 70, 0.14), rgba(15, 23, 42, 0.28))',
              }
        }
      >
        {/* Cuadrícula táctica superpuesta */}
        {mostrarCuadricula && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)`,
              backgroundSize: `${100 / columnas}% ${100 / Math.max(4, Math.round((columnas * 9) / 16))}%`,
            }}
          />
        )}

        {!mapa?.imagen_url && tokensVisibles.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-ink-muted">
            <MapIcon className="mb-2 h-10 w-10 opacity-40" />
            <p className="text-sm font-semibold text-ink">
              Tablero vacío
            </p>
            <p className="mt-1 max-w-md text-xs">
              {esMaster
                ? 'Carga un mapa o imagen descriptiva y añade fichas de PJs, aliados o enemigos.'
                : 'El Director de Juego aún no ha colocado ninguna imagen ni ficha en el tablero.'}
            </p>
            {esMaster && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarConfig(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink shadow-sm hover:border-accent"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-accent" />
                  Cargar mapa / imagen
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarFormToken(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-accent-contrast shadow-sm hover:bg-accent-hover"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Añadir ficha
                </button>
              </div>
            )}
          </div>
        )}

        {/* Fichas (Tokens) */}
        {tokensVisibles.map((token) => {
          const pos =
            arrastrando?.id === token.id
              ? { x: arrastrando.x, y: arrastrando.y }
              : { x: Number(token.x), y: Number(token.y) };
          const movible = puedeMoverToken(token);
          const diametroPx = token.tamano === 3 ? 64 : token.tamano === 2 ? 48 : 36;
          const avatarToken = obtenerAvatarToken(token);

          return (
            <div
              key={token.id}
              onPointerDown={(e) => handlePointerDownToken(e, token)}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: `${diametroPx}px`,
                height: `${diametroPx}px`,
                backgroundColor: token.color || '#b45309',
              }}
              className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-lg transition-transform ${
                arrastrando?.id === token.id
                  ? 'scale-110 cursor-grabbing ring-4 ring-accent/50 z-30'
                  : movible
                    ? 'cursor-grab hover:scale-105 z-20'
                    : 'cursor-default z-10'
              } ${
                token.visible_jugadores
                  ? 'border-white/90'
                  : 'border-dashed border-amber-300 opacity-65'
              }`}
              title={`${token.nombre} (${ETIQUETAS_TIPO[token.tipo] || token.tipo})${
                movible ? ' · Arrastra para mover' : ''
              }`}
            >
              {avatarToken ? (
                <img
                  src={avatarToken}
                  alt={token.nombre}
                  draggable={false}
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                  {token.nombre.slice(0, 2).toUpperCase()}
                </span>
              )}

              {/* Etiqueta inferior del token */}
              <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow">
                {!token.visible_jugadores && '👁 '}
                {token.nombre}
              </span>
            </div>
          );
        })}
      </div>

      {/* Lista / gestión rápida de fichas en escena */}
      {tokensVisibles.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Fichas en el tablero ({tokensVisibles.length})
            </h3>
            {esMaster && (
              <button
                type="button"
                onClick={limpiarFichas}
                className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Vaciar tablero
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {tokensVisibles.map((t) => {
              const avatarToken = obtenerAvatarToken(t);
              return (
              <div
                key={t.id}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-xs"
              >
                {avatarToken ? (
                  <img
                    src={avatarToken}
                    alt={t.nombre}
                    className="h-4 w-4 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: t.color }}
                  />
                )}
                <span className="font-semibold text-ink">{t.nombre}</span>
                <span className="text-[10px] text-ink-muted">
                  {ETIQUETAS_TIPO[t.tipo] || t.tipo}
                </span>

                {esMaster && (
                  <div className="ml-1 flex items-center gap-1">
                    {!t.personaje_id && (
                      <label
                        title="Subir o cambiar imagen de esta ficha"
                        className="cursor-pointer rounded p-0.5 text-ink-muted hover:text-accent"
                      >
                        {subiendoAvatarToken === t.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                        ) : (
                          <Camera className="h-3.5 w-3.5" />
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={(e) => handleCambiarAvatarTokenExistente(t, e)}
                          className="hidden"
                        />
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleVisibilidadToken(t)}
                      title={
                        t.visible_jugadores
                          ? 'Ocultar a jugadores'
                          : 'Mostrar a jugadores'
                      }
                      className="rounded p-0.5 text-ink-muted hover:text-accent"
                    >
                      {t.visible_jugadores ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => eliminarToken(t.id)}
                      title="Quitar ficha"
                      className="rounded p-0.5 text-ink-muted hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
