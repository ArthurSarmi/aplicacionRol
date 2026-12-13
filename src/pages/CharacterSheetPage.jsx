import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowUpCircle,
  Camera,
  Check,
  Crown,
  Dices,
  Flame,
  Heart,
  Loader2,
  Lock,
  Plus,
  Save,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Unlock,
  User,
} from 'lucide-react';
import AppShell from '../components/ui/AppShell';
import AbilityFlipCard from '../components/character/AbilityFlipCard';
import InventorySection from '../components/character/InventorySection';
import LevelUpModal from '../components/character/LevelUpModal';
import QuickRollToast from '../components/character/QuickRollToast';
import DndStandardSections from '../components/character/DndStandardSections';
import L5a4eStandardSections from '../components/character/L5a4eStandardSections';
import FloatingDiceRoller from '../components/dice/FloatingDiceRoller';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useManuals } from '../context/ManualsContext';
import { useCharacterStats } from '../hooks/useCharacterStats';
import {
  ATRIBUTOS_DND,
  formatearModificador,
  lanzarDadosL5a4e,
  lanzarDadosL5r,
} from '../lib/characterStats';
import { evaluarTiradaRapida } from '../lib/manualsUtils';

export default function CharacterSheetPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { fijarSistemaCampana, esModoEnPartida } = useTheme();
  const { entradas } = useManuals();

  const [personaje, setPersonaje] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [subiendoRetrato, setSubiendoRetrato] = useState(false);
  const [ultimoGuardado, setUltimoGuardado] = useState('');
  const retratoInputRef = useRef(null);

  // Controles de interacción
  const [rolDemoSimulado, setRolDemoSimulado] = useState('jugador');
  const [edicionLibre, setEdicionLibre] = useState(false);
  const [modalNivel, setModalNivel] = useState(false);
  const [anilloFocoL5r, setAnilloFocoL5r] = useState('fuego');
  const [tiradaActual, setTiradaActual] = useState(null);
  const [mostrarAgregarCarta, setMostrarAgregarCarta] = useState(false);
  const [notasMasterBorrador, setNotasMasterBorrador] = useState('');
  const [historiaPubBorrador, setHistoriaPubBorrador] = useState('');
  const [historiaSecBorrador, setHistoriaSecBorrador] = useState('');

  const cargarPersonaje = useCallback(async () => {
    if (!supabase || !id) return;
    setCargando(true);
    setError('');
    try {
      const { data, error: errRpc } = await supabase.rpc(
        'obtener_personaje_seguro',
        { p_personaje_id: id }
      );

      if (errRpc) throw errRpc;
      const fila = Array.isArray(data) ? data[0] : data;

      if (!fila) {
        setError('No tienes acceso a este personaje o no existe.');
        setPersonaje(null);
        return;
      }

      setPersonaje(fila);
      setNotasMasterBorrador(fila.notas_master || '');
      setHistoriaPubBorrador(fila.historia_publica || '');
      setHistoriaSecBorrador(fila.historia_secreta || '');
      fijarSistemaCampana(fila.sistema_juego);
    } catch (err) {
      setError(
        err?.message ||
          'No se pudo cargar la ficha. Asegúrate de haber ejecutado la migración SQL de la Fase 4.'
      );
    } finally {
      setCargando(false);
    }
  }, [id, fijarSistemaCampana]);

  useEffect(() => {
    cargarPersonaje();
  }, [cargarPersonaje]);

  const stats = useCharacterStats(personaje);

  const esDemo = Boolean(personaje?.es_campana_demo);
  const esMasterEfectivo = esDemo
    ? rolDemoSimulado === 'master'
    : Boolean(personaje?.es_master);
  const puedeEditar = Boolean(personaje?.puede_editar);
  const puedeVerSecreta = esDemo
    ? true
    : Boolean(personaje?.puede_ver_historia_secreta);

  // Persistir cambios parciales en Supabase (o solo localmente en Demo)
  const actualizarPersonaje = useCallback(
    async (cambios) => {
      if (!personaje || !puedeEditar) return;

      const actualizado = { ...personaje, ...cambios };
      setPersonaje(actualizado);

      if (esDemo) {
        setUltimoGuardado('Cambios aplicados en modo Demo local');
        return;
      }

      setGuardando(true);
      const { error: errUp } = await supabase
        .from('personajes')
        .update(cambios)
        .eq('id', personaje.id);
      setGuardando(false);

      if (errUp) {
        setError(`Error al guardar: ${errUp.message}`);
      } else {
        setUltimoGuardado('Guardado en Supabase');
      }
    },
    [personaje, puedeEditar, esDemo]
  );

  const handleCambiarRetrato = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !personaje || !puedeEditar) return;

    if (file.size > 2 * 1024 * 1024) {
      setError('El retrato no puede superar los 2 MB.');
      return;
    }

    setError('');
    if (esDemo) {
      await actualizarPersonaje({ avatar_url: URL.createObjectURL(file) });
      return;
    }

    if (!supabase || !user?.id) return;
    setSubiendoRetrato(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const ruta = `${user.id}/personaje-${personaje.id}-${Date.now()}.${ext}`;
      const { error: errUp } = await supabase.storage
        .from('avatares')
        .upload(ruta, file, { upsert: true });

      if (errUp) throw errUp;

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatares').getPublicUrl(ruta);

      await actualizarPersonaje({ avatar_url: publicUrl });
    } catch (err) {
      setError(err?.message || 'No se pudo subir el retrato del personaje.');
    } finally {
      setSubiendoRetrato(false);
    }
  };

  const dispararTiradaFormula = (etiqueta, formula) => {
    const res = evaluarTiradaRapida(formula);
    if (!res.ok) return;
    setTiradaActual({
      id: Date.now(),
      tipo: 'dnd5e',
      etiqueta,
      ...res,
    });
  };

  const dispararTiradaL5a4e = (etiqueta, tirar, guardar, modificador = 0) => {
    const res = lanzarDadosL5a4e(tirar, guardar, 10, modificador);
    setTiradaActual({
      id: Date.now(),
      tipo: 'l5a4e',
      etiqueta,
      ...res,
    });
  };

  const dispararTiradaL5r = (etiqueta, dadosAnillo, dadosHabilidad = 1) => {
    const res = lanzarDadosL5r(dadosAnillo, dadosHabilidad);
    setTiradaActual({
      id: Date.now(),
      tipo: 'l5r',
      etiqueta,
      ...res,
    });
  };

  const cartasDisponiblesParaAnadir = useMemo(() => {
    if (!personaje) return [];
    const yaTienen = new Set(
      (personaje.habilidades_json || []).map((h) => h.entrada_id)
    );
    return entradas.filter(
      (e) =>
        e.sistema_juego === personaje.sistema_juego &&
        ['conjuro', 'tecnica', 'clase', 'escuela', 'regla'].includes(
          e.categoria
        ) &&
        !yaTienen.has(e.id)
    );
  }, [entradas, personaje]);

  const handleEliminarPersonaje = async () => {
    if (!personaje || esDemo || !puedeEditar) return;
    const confirmar = window.confirm(
      `¿Seguro que quieres eliminar definitivamente a ${personaje.nombre}?`
    );
    if (!confirmar) return;

    const { error: errDel } = await supabase
      .from('personajes')
      .delete()
      .eq('id', personaje.id);

    if (!errDel) {
      navigate(
        personaje.campana_id ? `/campana/${personaje.campana_id}` : '/dashboard',
        { replace: true }
      );
    }
  };

  if (cargando) {
    return (
      <AppShell>
        <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-ink-muted">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
          <p className="text-sm">Abriendo ficha de personaje...</p>
        </div>
      </AppShell>
    );
  }

  if (!personaje || !stats) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-6 text-center shadow-card">
          <AlertCircle className="mx-auto h-10 w-10 text-danger" />
          <h1 className="mt-3 text-xl font-bold">Ficha no disponible</h1>
          <p className="mt-2 text-sm text-ink-muted">
            {error || 'No se pudo cargar este personaje.'}
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al panel
          </Link>
        </div>
      </AppShell>
    );
  }

  const esDnd = personaje.sistema_juego === 'dnd5e';
  const atributos = personaje.atributos_json || {};
  const recursos = personaje.recursos_json || {};
  const habilidades = personaje.habilidades_json || [];

  const ajustarRecurso = (clave, delta, min = 0, max = 999) => {
    if (!puedeEditar) return;
    const actual = Number(recursos[clave] ?? 0);
    const siguiente = Math.max(min, Math.min(max, actual + delta));
    actualizarPersonaje({
      recursos_json: {
        ...recursos,
        [clave]: siguiente,
      },
    });
  };

  const cambiarAtributoDnd = (clave, valor) => {
    actualizarPersonaje({
      atributos_json: {
        ...atributos,
        [clave]: Math.max(1, Math.min(30, Number(valor) || 10)),
      },
    });
  };

  const cambiarAnilloL5r = (anilloId, valor) => {
    const clamped = Math.max(1, Math.min(5, Number(valor) || 1));
    const nuevosAnillos = {
      ...(atributos.anillos || {}),
      [anilloId]: clamped,
    };
    actualizarPersonaje({
      atributos_json: {
        ...atributos,
        anillos: nuevosAnillos,
      },
      recursos_json: {
        ...recursos,
        aguante_max:
          ((nuevosAnillos.tierra ?? 2) + (nuevosAnillos.fuego ?? 2)) * 2,
        compostura_max:
          ((nuevosAnillos.tierra ?? 2) + (nuevosAnillos.agua ?? 2)) * 2,
      },
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Barra superior de navegación y controles de ficha */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={
              personaje.campana_id
                ? `/campana/${personaje.campana_id}`
                : '/dashboard'
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" />
            {personaje.campana_id ? 'Volver a la campaña' : 'Volver al Dashboard'}
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {guardando ? (
              <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                Guardando...
              </span>
            ) : ultimoGuardado ? (
              <span className="inline-flex items-center gap-1 text-xs text-success">
                <Check className="h-3.5 w-3.5" />
                {ultimoGuardado}
              </span>
            ) : null}

            {esDemo && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-secondary/40 bg-surface p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setRolDemoSimulado('jugador')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                    rolDemoSimulado === 'jugador'
                      ? 'bg-accent text-accent-contrast'
                      : 'text-ink-muted'
                  }`}
                >
                  <User className="h-3 w-3" />
                  Jugador
                </button>
                <button
                  type="button"
                  onClick={() => setRolDemoSimulado('master')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                    rolDemoSimulado === 'master'
                      ? 'bg-accent text-accent-contrast'
                      : 'text-ink-muted'
                  }`}
                >
                  <Crown className="h-3 w-3" />
                  Máster
                </button>
              </div>
            )}

            {puedeEditar && !esModoEnPartida && (
              <>
                <button
                  type="button"
                  onClick={() => setModalNivel(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5" />
                  {esDnd ? 'Subir nivel' : `Gastar PX (${atributos.px_disponibles ?? 0})`}
                </button>

                <button
                  type="button"
                  onClick={() => setEdicionLibre((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    edicionLibre
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-border bg-surface-elevated text-ink hover:border-accent'
                  }`}
                >
                  {edicionLibre ? (
                    <Unlock className="h-3.5 w-3.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  {edicionLibre ? 'Edición libre ON' : 'Edición libre'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* CABECERA DE COMBATE Y RETRATO */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            {/* Retrato con alerta visual en estado crítico */}
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                {personaje.avatar_url ? (
                  <img
                    src={personaje.avatar_url}
                    alt={personaje.nombre}
                    className={`h-20 w-20 rounded-2xl object-cover ${
                      stats.alertaCritica
                        ? 'ring-4 ring-danger animate-pulse'
                        : 'border-2 border-accent'
                    }`}
                  />
                ) : (
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-2xl bg-surface-elevated font-display text-3xl font-bold text-accent ${
                      stats.alertaCritica
                        ? 'ring-4 ring-danger animate-pulse'
                        : 'border-2 border-accent'
                    }`}
                  >
                    {personaje.nombre.charAt(0).toUpperCase()}
                  </div>
                )}

                {stats.alertaCritica && (
                  <span
                    title="Estado crítico"
                    className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-danger text-white shadow"
                  >
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                )}

                {edicionLibre && puedeEditar && (
                  <>
                    <button
                      type="button"
                      disabled={subiendoRetrato}
                      onClick={() => retratoInputRef.current?.click()}
                      title="Cambiar retrato (máx. 2 MB)"
                      aria-label="Cambiar retrato del personaje"
                      className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-accent text-accent-contrast shadow-md transition-transform hover:scale-105 hover:bg-accent-hover disabled:opacity-60"
                    >
                      {subiendoRetrato ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <input
                      ref={retratoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleCambiarRetrato}
                      className="hidden"
                    />
                  </>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                    {esDnd ? (
                      <Swords className="h-3 w-3" />
                    ) : (
                      <Flame className="h-3 w-3" />
                    )}
                    {esDnd
                      ? `Nivel ${personaje.nivel_o_rango}`
                      : `Rango Rec. ${stats.rangoReconocimiento}`}
                  </span>
                  {stats.alertaCritica && (
                    <span className="rounded-full bg-danger/15 px-2.5 py-0.5 text-[11px] font-bold text-danger">
                      {esDnd ? '¡Salud crítica!' : `¡${stats.nivelHeridaActual.nombre} (+${stats.penalizacionHeridas})!`}
                    </span>
                  )}
                </div>

                <h1 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">
                  {personaje.nombre}
                </h1>

                <p className="text-xs text-ink-muted sm:text-sm">
                  {esDnd
                    ? `${atributos.raza || 'Aventurero'} · ${atributos.clase || 'Sin clase'}`
                    : `${atributos.clan || 'Sin clan'} · ${atributos.escuela || 'Samurái'}`}
                </p>
              </div>
            </div>

            {/* Indicadores clave derivados en vivo */}
            {esDnd ? (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-accent/60 bg-accent/10 px-3.5 py-2.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-accent">
                    CA Total
                  </p>
                  <p className="font-display text-2xl font-bold text-ink">
                    {stats.caTotal}
                  </p>
                  <p className="truncate text-[10px] text-ink-muted">
                    {stats.armaduraEquipada}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Iniciativa
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      dispararTiradaFormula(
                        'Iniciativa',
                        `1d20${formatearModificador(stats.iniciativa)}`
                      )
                    }
                    className="font-display text-2xl font-bold text-accent hover:underline"
                  >
                    {formatearModificador(stats.iniciativa)}
                  </button>
                </div>

                <div className="rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Competencia
                  </p>
                  <p className="font-display text-2xl font-bold text-ink">
                    +{stats.competencia}
                  </p>
                </div>

                <div className="hidden rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-center sm:block">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Velocidad
                  </p>
                  <p className="font-display text-2xl font-bold text-ink">
                    {stats.velocidad}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-accent/60 bg-accent/10 px-3.5 py-2.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-accent">
                    NO Armadura
                  </p>
                  <p className="font-display text-2xl font-bold text-ink">
                    {stats.noArmaduraTotal}
                  </p>
                  <p className="text-[10px] text-ink-muted">
                    Reducción {stats.reduccionArmadura}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Iniciativa
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      dispararTiradaL5a4e(
                        'Iniciativa',
                        stats.iniciativaTirar,
                        stats.iniciativaGuardar
                      )
                    }
                    className="font-display text-2xl font-bold text-accent hover:underline"
                  >
                    {stats.iniciativaTirar}g{stats.iniciativaGuardar}
                  </button>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Reconocimiento
                  </p>
                  <p className="font-display text-2xl font-bold text-ink">
                    {stats.reconocimiento}
                  </p>
                </div>
                <div className="hidden rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-center sm:block">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Honor / Gloria
                  </p>
                  <p className="font-display text-lg font-bold text-secondary">
                    {Number(stats.honor).toFixed(1)} / {Number(stats.gloria).toFixed(1)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Contadores rápidos de recursos vitales */}
          <div className="mt-5 grid gap-3 border-t border-border/70 pt-5 sm:grid-cols-2 lg:grid-cols-3">
            {esDnd ? (
              <>
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Heart className="h-5 w-5 text-danger" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Puntos de Golpe
                      </p>
                      <p className="font-display text-xl font-bold text-ink">
                        {stats.pvActual}{' '}
                        <span className="text-sm font-normal text-ink-muted">
                          / {stats.pvMax}
                        </span>
                      </p>
                    </div>
                  </div>
                  {puedeEditar && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => ajustarRecurso('pv_actual', -1, 0, stats.pvMax)}
                        className="h-8 w-8 rounded-lg border border-border bg-surface text-base font-bold hover:border-danger"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => ajustarRecurso('pv_actual', 1, 0, stats.pvMax)}
                        className="h-8 w-8 rounded-lg border border-border bg-surface text-base font-bold hover:border-success"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-5 w-5 text-accent" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Espacios de Conjuro
                      </p>
                      <p className="font-display text-xl font-bold text-ink">
                        {recursos.espacios_conjuro_actual ?? 0}{' '}
                        <span className="text-sm font-normal text-ink-muted">
                          / {recursos.espacios_conjuro_max ?? 0}
                        </span>
                      </p>
                    </div>
                  </div>
                  {puedeEditar && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          ajustarRecurso(
                            'espacios_conjuro_actual',
                            -1,
                            0,
                            recursos.espacios_conjuro_max ?? 9
                          )
                        }
                        className="h-8 w-8 rounded-lg border border-border bg-surface text-base font-bold hover:border-accent"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          ajustarRecurso(
                            'espacios_conjuro_actual',
                            1,
                            0,
                            recursos.espacios_conjuro_max ?? 9
                          )
                        }
                        className="h-8 w-8 rounded-lg border border-border bg-surface text-base font-bold hover:border-accent"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated p-3.5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Heridas ({stats.nivelHeridaActual.nombre})
                    </p>
                    <p className="font-display text-xl font-bold text-ink">
                      {stats.heridasActuales}{' '}
                      <span className="text-sm font-normal text-ink-muted">
                        / {stats.heridasMax} (+{stats.penalizacionHeridas})
                      </span>
                    </p>
                  </div>
                  {puedeEditar && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => ajustarRecurso('heridas_actuales', -1, 0, stats.heridasMax)}
                        className="h-8 w-8 rounded-lg border border-border bg-surface font-bold hover:border-success"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => ajustarRecurso('heridas_actuales', 1, 0, stats.heridasMax)}
                        className="h-8 w-8 rounded-lg border border-border bg-surface font-bold hover:border-danger"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated p-3.5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Ritmo de Curación
                    </p>
                    <p className="font-display text-xl font-bold text-ink">
                      {stats.ritmoCuracion}{' '}
                      <span className="text-xs font-normal text-ink-muted">
                        / día
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated p-3.5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Puntos de Vacío
                    </p>
                    <p className="font-display text-xl font-bold text-accent">
                      {stats.vacioActual}{' '}
                      <span className="text-sm font-normal text-ink-muted">
                        / {stats.vacioMax}
                      </span>
                    </p>
                  </div>
                  {puedeEditar && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          ajustarRecurso(
                            'vacio_actual',
                            -1,
                            0,
                            stats.vacioMax
                          )
                        }
                        className="h-8 w-8 rounded-lg border border-border bg-surface font-bold"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          ajustarRecurso(
                            'vacio_actual',
                            1,
                            0,
                            stats.vacioMax
                          )
                        }
                        className="h-8 w-8 rounded-lg border border-border bg-surface font-bold"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Botones de ataque y daño rápido generados por armas equipadas */}
          {((esDnd && stats.ataquesRapidos.length > 0) ||
            (!esDnd && stats.armasEquipadas.length > 0)) && (
            <div className="mt-4 border-t border-border/70 pt-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Acciones rápidas de combate (armas equipadas)
              </p>
              <div className="flex flex-wrap gap-2">
                {esDnd
                  ? stats.ataquesRapidos.map((atq) => (
                      <div
                        key={atq.id}
                        className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface-elevated p-1"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            dispararTiradaFormula(
                              `Ataque · ${atq.nombre}`,
                              atq.formulaAtaque
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                        >
                          <Swords className="h-3.5 w-3.5" />
                          {atq.nombre} ({formatearModificador(atq.bonoAtaque)})
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            dispararTiradaFormula(
                              `Daño · ${atq.nombre}`,
                              atq.formulaDano
                            )
                          }
                          className="rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold text-ink hover:bg-surface"
                        >
                          {atq.formulaDano}
                        </button>
                      </div>
                    ))
                  : stats.armasEquipadas.map((arma) => (
                      <button
                        key={arma.id}
                        type="button"
                        onClick={() =>
                          dispararTiradaL5a4e(
                            `Daño · ${arma.nombre}`,
                            arma.danoTirar,
                            arma.danoGuardar
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        {arma.nombre} · Daño {arma.formulaDano}
                      </button>
                    ))}
              </div>
            </div>
          )}
        </motion.section>

        {/* BLOQUE DE CARACTERÍSTICAS (D&D) O 5 ANILLOS Y RASGOS (L5A 4ª ED.) */}
        {esDnd ? (
          <>
            <section className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {ATRIBUTOS_DND.map((atr) => {
                const valor = atributos[atr.id] ?? 10;
                const mod = stats.modificadores[atr.id];

                return (
                  <div
                    key={atr.id}
                    className="rounded-2xl border border-border bg-surface p-3.5 text-center shadow-card"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      {atr.id}
                    </p>
                    {edicionLibre ? (
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={valor}
                        onChange={(e) => cambiarAtributoDnd(atr.id, e.target.value)}
                        className="mt-1 w-14 rounded-lg border border-accent bg-surface-elevated py-1 text-center font-display text-lg font-bold text-ink"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          dispararTiradaFormula(
                            `Prueba de ${atr.nombre}`,
                            `1d20${formatearModificador(mod)}`
                          )
                        }
                        className="mt-1 block w-full font-display text-2xl font-bold text-accent hover:underline"
                      >
                        {formatearModificador(mod)}
                      </button>
                    )}
                    <p className="mt-1 text-xs font-medium text-ink-muted">
                      Base {valor}
                    </p>
                  </div>
                );
              })}
            </section>

            <DndStandardSections
              personaje={personaje}
              stats={stats}
              puedeEditar={puedeEditar}
              edicionLibre={edicionLibre}
              onActualizar={actualizarPersonaje}
              onAjustarRecurso={ajustarRecurso}
              onTirarFormula={dispararTiradaFormula}
            />
          </>
        ) : (
          <L5a4eStandardSections
            personaje={personaje}
            stats={stats}
            puedeEditar={puedeEditar}
            edicionLibre={edicionLibre}
            onActualizar={actualizarPersonaje}
            onTirar4e={dispararTiradaL5a4e}
          />
        )}

        {/* CARTAS DESPLEGABLES 3D: CONJUROS, HABILIDADES Y TÉCNICAS */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-ink">
                {esDnd
                  ? 'Conjuros y Rasgos Interactivos'
                  : 'Técnicas de Escuela (Kata / Shuji)'}
              </h2>
              <p className="text-xs text-ink-muted">
                Pulsa cualquier carta para voltearla en 3D y consultar la regla
                del manual o ejecutarla directamente.
              </p>
            </div>

            {puedeEditar && !esModoEnPartida && (
              <button
                type="button"
                onClick={() => setMostrarAgregarCarta((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent"
              >
                <Plus className="h-4 w-4 text-accent" />
                Añadir carta
              </button>
            )}
          </div>

          {mostrarAgregarCarta && puedeEditar && (
            <div className="grid gap-2 rounded-2xl border border-accent/40 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-3">
              {cartasDisponiblesParaAnadir.length === 0 ? (
                <p className="col-span-full text-xs text-ink-muted">
                  Ya tienes añadidas todas las cartas disponibles para este sistema.
                </p>
              ) : (
                cartasDisponiblesParaAnadir.map((ent) => (
                  <button
                    key={ent.id}
                    type="button"
                    onClick={() => {
                      actualizarPersonaje({
                        habilidades_json: [
                          ...habilidades,
                          {
                            entrada_id: ent.id,
                            titulo: ent.titulo,
                            categoria: ent.categoria,
                          },
                        ],
                      });
                      setMostrarAgregarCarta(false);
                    }}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated p-3 text-left hover:border-accent"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">
                        {ent.titulo}
                      </p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {ent.resumen}
                      </p>
                    </div>
                    <Plus className="h-4 w-4 shrink-0 text-accent" />
                  </button>
                ))
              )}
            </div>
          )}

          {habilidades.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-surface/60 p-6 text-center text-xs text-ink-muted">
              Aún no has añadido conjuros, rasgos o técnicas a esta ficha.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {habilidades.map((hab, idx) => {
                const entradaManual = entradas.find(
                  (e) => e.id === hab.entrada_id
                );
                return (
                  <AbilityFlipCard
                    key={`${hab.entrada_id || hab.titulo}-${idx}`}
                    habilidad={hab}
                    entradaManual={entradaManual}
                    sistema={personaje.sistema_juego}
                    puedeEditar={edicionLibre && puedeEditar}
                    onEliminar={() =>
                      actualizarPersonaje({
                        habilidades_json: habilidades.filter((_, i) => i !== idx),
                      })
                    }
                    onEjecutar={({ titulo, formula, sistema }) => {
                      if (formula) {
                        dispararTiradaFormula(titulo, formula);
                      } else if (sistema === 'l5r') {
                        dispararTiradaL5r(
                          `${titulo} (${anilloFocoL5r.toUpperCase()})`,
                          stats.anillos[anilloFocoL5r] ?? 2,
                          1
                        );
                      } else {
                        dispararTiradaFormula(
                          titulo,
                          `1d20${formatearModificador(stats.competencia)}`
                        );
                      }
                    }}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* INVENTARIO CON MODIFICADORES */}
        <InventorySection
          personaje={personaje}
          entradasManual={entradas}
          puedeEditar={puedeEditar}
          esModoEnPartida={esModoEnPartida}
          onActualizarInventario={(nuevoInv) =>
            actualizarPersonaje({ inventario_json: nuevoInv })
          }
        />

        {/* HISTORIA PÚBLICA, HISTORIA SECRETA Y NOTAS EXCLUSIVAS DEL MÁSTER */}
        {!esModoEnPartida && (
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-card">
              <h2 className="text-base font-bold text-ink">Historia pública</h2>
              {edicionLibre && puedeEditar ? (
                <div className="space-y-2">
                  <textarea
                    rows={4}
                    value={historiaPubBorrador}
                    onChange={(e) => setHistoriaPubBorrador(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-elevated p-3 text-xs text-ink focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      actualizarPersonaje({
                        historia_publica: historiaPubBorrador.trim() || null,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Guardar historia pública
                  </button>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-ink-muted">
                  {personaje.historia_publica ||
                    'Sin historia pública redactada todavía.'}
                </p>
              )}
            </div>

            {puedeVerSecreta && (
              <div className="space-y-3 rounded-2xl border border-accent/40 bg-surface p-5 shadow-card">
                <div className="flex items-center gap-2 text-accent">
                  <Lock className="h-4 w-4" />
                  <h2 className="text-base font-bold text-ink">
                    Historia secreta
                  </h2>
                  <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
                    Solo dueño y Máster
                  </span>
                </div>

                {edicionLibre && puedeEditar ? (
                  <div className="space-y-2">
                    <textarea
                      rows={4}
                      value={historiaSecBorrador}
                      onChange={(e) => setHistoriaSecBorrador(e.target.value)}
                      className="w-full rounded-xl border border-accent/40 bg-surface-elevated p-3 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        actualizarPersonaje({
                          historia_secreta: historiaSecBorrador.trim() || null,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Guardar historia secreta
                    </button>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-ink-muted">
                    {personaje.historia_secreta ||
                      'Sin secretos anotados todavía.'}
                  </p>
                )}
              </div>
            )}

            {/* BLOQUE EXCLUSIVO DEL DIRECTOR DE JUEGO */}
            {esMasterEfectivo && (
              <div className="space-y-3 rounded-2xl border border-secondary/50 bg-surface p-5 shadow-card lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-secondary">
                    <Crown className="h-4 w-4" />
                    <h2 className="text-base font-bold text-ink">
                      Notas privadas del Máster
                    </h2>
                    <span className="rounded-full bg-secondary/15 px-2.5 py-0.5 text-[10px] font-semibold text-secondary">
                      Invisible para los jugadores (blindado en BD)
                    </span>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={notasMasterBorrador}
                  onChange={(e) => setNotasMasterBorrador(e.target.value)}
                  placeholder="Anota ganchos de trama, PNJs relacionados o secretos ocultos de este personaje..."
                  className="w-full rounded-xl border border-secondary/40 bg-surface-elevated p-3 text-xs text-ink focus:border-secondary focus:outline-none"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      actualizarPersonaje({
                        notas_master: notasMasterBorrador.trim() || null,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Guardar notas del Máster
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Eliminar personaje en edición libre (solo campañas reales) */}
        {edicionLibre && puedeEditar && !esDemo && (
          <div className="flex justify-end border-t border-border pt-4">
            <button
              type="button"
              onClick={handleEliminarPersonaje}
              className="inline-flex items-center gap-1.5 rounded-xl border border-danger/50 px-4 py-2 text-xs font-semibold text-danger hover:bg-danger/10"
            >
              <Trash2 className="h-4 w-4" />
              Eliminar personaje permanentemente
            </button>
          </div>
        )}
      </div>

      <LevelUpModal
        abierto={modalNivel}
        onClose={() => setModalNivel(false)}
        personaje={personaje}
        entradasManual={entradas}
        onAplicarProgresion={(cambios) => actualizarPersonaje(cambios)}
      />

      <QuickRollToast
        tirada={tiradaActual}
        onClose={() => setTiradaActual(null)}
      />

      <FloatingDiceRoller
        campanaId={personaje.campana_id}
        sistema={personaje.sistema_juego}
        esDemo={esDemo}
        esMaster={esMasterEfectivo}
        personajeNombre={personaje.nombre}
      />
    </AppShell>
  );
}
