import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Crown,
  Dices,
  Flame,
  Loader2,
  LogOut,
  Pencil,
  RefreshCw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import AppShell from '../components/ui/AppShell';
import Modal from '../components/ui/Modal';
import EditCampaignModal from '../components/campaigns/EditCampaignModal';
import CharacterWizardModal from '../components/character/CharacterWizardModal';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useCampaign } from '../context/CampaignContext';
import { useTheme } from '../context/ThemeContext';
import { useManuals } from '../context/ManualsContext';
import { obtenerInfoSistema } from '../lib/campaignUtils';
import {
  calcularEstadisticasDnd,
  calcularEstadisticasL5r,
} from '../lib/characterStats';

const ANILLOS_L5R = [
  { id: 'tierra', nombre: 'Tierra', enfoque: 'Resistencia y aplomo' },
  { id: 'agua', nombre: 'Agua', enfoque: 'Adaptación y fluidez' },
  { id: 'fuego', nombre: 'Fuego', enfoque: 'Pasión e ingenio' },
  { id: 'aire', nombre: 'Aire', enfoque: 'Gracia y sutileza' },
  { id: 'vacio', nombre: 'Vacío', enfoque: 'Intuición e iluminación' },
];

export default function CampaignPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { user } = useAuth();
  const {
    campanaActiva,
    participantesActivos,
    miRolActivo,
    cargandoDetalle,
    abrirCampana,
    regenerarCodigoInvitacion,
    eliminarCampana,
    abandonarCampana,
  } = useCampaign();
  const { esModoEnPartida } = useTheme();
  const {
    entradas,
    vinculosHomebrew,
    setEntradaActiva,
    setPaletaAbierta,
  } = useManuals();

  const homebrewCampana = campanaActiva
    ? entradas.filter((e) =>
        vinculosHomebrew.some(
          (v) => v.campana_id === campanaActiva.id && v.entrada_id === e.id
        )
      )
    : [];

  const [errorCarga, setErrorCarga] = useState('');
  const [rolDemoSimulado, setRolDemoSimulado] = useState('jugador');
  const [anilloSeleccionado, setAnilloSeleccionado] = useState('fuego');
  const [copiado, setCopiado] = useState(false);
  const [regenerando, setRegenerando] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [modalWizard, setModalWizard] = useState(false);
  const [personajesCampana, setPersonajesCampana] = useState([]);
  const [cargandoPersonajes, setCargandoPersonajes] = useState(false);
  const [modalConfirmarAccion, setModalConfirmarAccion] = useState(null); // 'eliminar' | 'abandonar' | null
  const [procesandoAccion, setProcesandoAccion] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');

  useEffect(() => {
    let activo = true;
    setErrorCarga('');
    setRolDemoSimulado('jugador');

    abrirCampana(id).then((res) => {
      if (!activo) return;
      if (!res.ok) {
        setErrorCarga(res.error || 'No se pudo cargar la campaña.');
      }
    });

    return () => {
      activo = false;
    };
  }, [id, abrirCampana]);

  const cargarPersonajes = async (campanaId) => {
    if (!supabase || !campanaId) return;
    setCargandoPersonajes(true);
    const { data, error } = await supabase.rpc('obtener_personajes_campana', {
      p_campana_id: campanaId,
    });
    setCargandoPersonajes(false);
    if (!error && Array.isArray(data)) {
      setPersonajesCampana(data);
    } else {
      setPersonajesCampana([]);
    }
  };

  useEffect(() => {
    if (campanaActiva?.id) {
      cargarPersonajes(campanaActiva.id);
    } else {
      setPersonajesCampana([]);
    }
  }, [campanaActiva?.id]);

  const esDemo = Boolean(campanaActiva?.es_demo);
  const rolEfectivo = esDemo ? rolDemoSimulado : miRolActivo;
  const esMaster = rolEfectivo === 'master';
  const infoSistema = obtenerInfoSistema(campanaActiva?.sistema_juego);

  const handleCopiarCodigo = async () => {
    if (!campanaActiva?.codigo_invitacion) return;
    try {
      await navigator.clipboard.writeText(campanaActiva.codigo_invitacion);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Sin permiso de portapapeles
    }
  };

  const handleRegenerarCodigo = async () => {
    if (!campanaActiva) return;
    setRegenerando(true);
    await regenerarCodigoInvitacion(campanaActiva.id, campanaActiva.sistema_juego);
    setRegenerando(false);
  };

  const handleConfirmarAccion = async () => {
    if (!campanaActiva) return;
    setProcesandoAccion(true);
    setErrorAccion('');

    const res =
      modalConfirmarAccion === 'eliminar'
        ? await eliminarCampana(campanaActiva.id)
        : await abandonarCampana(campanaActiva.id);

    setProcesandoAccion(false);
    if (!res.ok) {
      setErrorAccion(res.error || 'No se pudo completar la acción.');
      return;
    }

    setModalConfirmarAccion(null);
    navigate('/dashboard', { replace: true });
  };

  if (cargandoDetalle) {
    return (
      <AppShell>
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-ink-muted">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
          <p className="text-sm">Preparando la mesa de campaña...</p>
        </div>
      </AppShell>
    );
  }

  if (errorCarga || !campanaActiva) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-6 text-center shadow-card">
          <AlertCircle className="mx-auto h-10 w-10 text-danger" />
          <h1 className="mt-3 text-xl font-bold">Campaña no disponible</h1>
          <p className="mt-2 text-sm text-ink-muted">
            {errorCarga || 'No tienes permiso para acceder a esta campaña.'}
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a mis campañas
          </Link>
        </div>
      </AppShell>
    );
  }

  const anilloActivo =
    ANILLOS_L5R.find((a) => a.id === anilloSeleccionado) || ANILLOS_L5R[2];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Volver + barra contextual */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a campañas
          </Link>

          {esDemo && (
            <div
              className="inline-flex items-center gap-1 rounded-xl border border-secondary/40 bg-surface p-1 text-xs"
              role="group"
              aria-label="Simulador de rol en campaña demo"
            >
              <span className="hidden items-center gap-1 px-2 text-[11px] font-semibold text-secondary sm:inline-flex">
                <Sparkles className="h-3.5 w-3.5" />
                Simular rol:
              </span>
              <button
                type="button"
                onClick={() => setRolDemoSimulado('jugador')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                  rolDemoSimulado === 'jugador'
                    ? 'bg-accent text-accent-contrast'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                Jugador
              </button>
              <button
                type="button"
                onClick={() => setRolDemoSimulado('master')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                  rolDemoSimulado === 'master'
                    ? 'bg-accent text-accent-contrast'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Crown className="h-3.5 w-3.5" />
                Máster
              </button>
            </div>
          )}
        </div>

        {/* Cabecera inmersiva de campaña */}
        <motion.section
          key={`${campanaActiva.id}-${rolEfectivo}-${esModoEnPartida}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-border bg-surface p-6 shadow-card"
        >
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3 py-1 text-xs font-semibold text-ink">
                  {campanaActiva.sistema_juego === 'dnd5e' ? (
                    <Swords className="h-3.5 w-3.5 text-accent" />
                  ) : (
                    <Flame className="h-3.5 w-3.5 text-accent" />
                  )}
                  {infoSistema.nombre}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    esMaster
                      ? 'bg-accent/15 text-accent'
                      : 'border border-border bg-surface-elevated text-ink-muted'
                  }`}
                >
                  {esMaster ? (
                    <>
                      <Crown className="h-3.5 w-3.5" />
                      {infoSistema.etiquetaRolMaster}
                    </>
                  ) : (
                    <>
                      <User className="h-3.5 w-3.5" />
                      Jugador
                    </>
                  )}
                </span>

                {esModoEnPartida && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-1 text-xs font-semibold text-secondary">
                    <Dices className="h-3.5 w-3.5" />
                    En Partida
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold sm:text-3xl">
                {campanaActiva.titulo}
              </h1>

              {!esModoEnPartida && campanaActiva.descripcion && (
                <p className="max-w-3xl text-sm leading-relaxed text-ink-muted">
                  {campanaActiva.descripcion}
                </p>
              )}
            </div>

            {/* Controles de gestión (ocultos automáticamente en Modo En Partida) */}
            {!esModoEnPartida && !esDemo && (
              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                {esMaster ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setModalEditar(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent"
                    >
                      <Pencil className="h-3.5 w-3.5 text-accent" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorAccion('');
                        setModalConfirmarAccion('eliminar');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-danger hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorAccion('');
                      setModalConfirmarAccion('abandonar');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-danger hover:text-danger"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Abandonar campaña
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Barra de código de invitación (solo Máster en Modo Preparación) */}
          {!esModoEnPartida && esMaster && !esDemo && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated p-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Código de invitación para jugadores
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tracking-widest text-accent">
                  {campanaActiva.codigo_invitacion}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopiarCodigo}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                >
                  {copiado ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar código
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRegenerarCodigo}
                  disabled={regenerando}
                  title="Generar nuevo código"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-accent disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${regenerando ? 'animate-spin' : ''}`}
                  />
                  Regenerar
                </button>
              </div>
            </div>
          )}
        </motion.section>

        {/* Elemento distintivo L5R: selector interactivo de los 5 Anillos Elementales */}
        {campanaActiva.sistema_juego === 'l5r' && (
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-base font-bold">
                  Los Cinco Anillos Elementales
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Toca un anillo para consultar su enfoque en Rokugán:{' '}
                  <strong className="text-ink">{anilloActivo.nombre}</strong> —{' '}
                  {anilloActivo.enfoque}.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {ANILLOS_L5R.map((anillo) => (
                  <button
                    key={anillo.id}
                    type="button"
                    onClick={() => setAnilloSeleccionado(anillo.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      anilloSeleccionado === anillo.id
                        ? 'border-accent bg-accent text-accent-contrast'
                        : 'border-border bg-surface-elevated text-ink-muted hover:border-accent hover:text-ink'
                    }`}
                  >
                    {anillo.nombre}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Área de trabajo adaptada al Rol (Máster vs Jugador) y al Modo */}
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {/* Personajes de la Campaña (Vista Panorámica / Acceso a Fichas) */}
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-accent">
                    <Shield className="h-5 w-5" />
                    <h2 className="text-lg font-bold text-ink">
                      {esMaster
                        ? 'Personajes del Grupo (Vista Panorámica)'
                        : 'Personajes de la Mesa'}
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {esDemo
                      ? 'Abre la ficha Demo para probar cartas 3D, equipo con modificadores, 5 Anillos y notas del Máster.'
                      : 'Abre una ficha para consultar estadísticas, equipar armas o gestionar recursos en vivo.'}
                  </p>
                </div>

                {!esDemo && !esModoEnPartida && (
                  <button
                    type="button"
                    onClick={() => setModalWizard(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Crear personaje
                  </button>
                )}
              </div>

              {cargandoPersonajes ? (
                <div className="mt-4 flex items-center justify-center gap-2 py-6 text-xs text-ink-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  Cargando fichas...
                </div>
              ) : personajesCampana.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-elevated/50 p-6 text-center text-xs text-ink-muted">
                  {esDemo ? (
                    <span>
                      Ejecuta{' '}
                      <code className="rounded bg-surface px-1.5 py-0.5 text-ink">
                        supabase/migrations/04_fase4_personajes.sql
                      </code>{' '}
                      para cargar el personaje de demostración interactivo.
                    </span>
                  ) : (
                    <span>
                      Aún no hay personajes en esta campaña. Pulsa{' '}
                      <strong>Crear personaje</strong> para lanzar el asistente en
                      5 pasos.
                    </span>
                  )}
                </div>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {personajesCampana.map((pj) => {
                    const esPropio = pj.usuario_id === user?.id;
                    const s =
                      pj.sistema_juego === 'l5r'
                        ? calcularEstadisticasL5r(pj)
                        : calcularEstadisticasDnd(pj);

                    return (
                      <Link
                        key={pj.id}
                        to={`/personaje/${pj.id}`}
                        className="group flex flex-col justify-between rounded-xl border border-border bg-surface-elevated p-4 transition-colors hover:border-accent"
                      >
                        <div className="flex items-center gap-3">
                          {pj.avatar_url ? (
                            <img
                              src={pj.avatar_url}
                              alt={pj.nombre}
                              className={`h-11 w-11 rounded-xl object-cover ${
                                s.alertaCritica
                                  ? 'ring-2 ring-danger'
                                  : 'border border-accent/60'
                              }`}
                            />
                          ) : (
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface font-display text-lg font-bold text-accent ${
                                s.alertaCritica
                                  ? 'ring-2 ring-danger'
                                  : 'border border-border'
                              }`}
                            >
                              {pj.nombre.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink group-hover:text-accent">
                              {pj.nombre}
                            </p>
                            <p className="truncate text-[11px] text-ink-muted">
                              {pj.sistema_juego === 'dnd5e'
                                ? `${pj.atributos_json?.raza || ''} ${pj.atributos_json?.clase || ''} · Nv.${pj.nivel_o_rango}`
                                : `${pj.atributos_json?.clan || ''} · Rango ${pj.nivel_o_rango}`}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-[11px]">
                          {pj.sistema_juego === 'dnd5e' ? (
                            <span className="font-semibold text-ink">
                              PV {s.pvActual}/{s.pvMax} · CA {s.caTotal}
                            </span>
                          ) : (
                            <span className="font-semibold text-ink">
                              Fatiga {s.fatigaActual}/{s.aguanteMax} · Def. {s.defensaFisica}
                            </span>
                          )}

                          <span className="font-semibold text-accent">
                            {esPropio ? 'Mi ficha →' : 'Abrir ficha →'}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {esMaster ? (
              <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
                <div className="flex items-center gap-2 text-accent">
                  <Crown className="h-5 w-5" />
                  <h2 className="text-lg font-bold">
                    {esModoEnPartida
                      ? 'Pantalla del Director de Juego (En Mesa)'
                      : 'Preparación del Director de Juego'}
                  </h2>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">
                  {esModoEnPartida
                    ? 'Vista limpia para dirigir la sesión en vivo: iniciativa, PNJs y pistas revelables en primer plano.'
                    : 'Configura tus reglas Homebrew, prepara encuentros y organiza las pistas secretas antes de la sesión.'}
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-surface-elevated p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-ink">
                      <Shield className="h-4 w-4 text-accent" />
                      Vista panorámica del grupo
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Supervisión de fichas, recursos y notas privadas del Máster
                      (se conecta en Fase 4).
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-elevated p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-ink">
                      <ScrollText className="h-4 w-4 text-accent" />
                      {esModoEnPartida
                        ? 'Escena, PNJs e Iniciativa en vivo'
                        : 'Tablón de Pistas y Homebrew'}
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      {esModoEnPartida
                        ? 'Rastreador de turnos en tiempo real y tiradas ocultas tras la pantalla (Fase 5).'
                        : 'Importa objetos/conjuros propios (Fase 3) y prepara pistas con sello de lacre (Fase 5).'}
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
                <div className="flex items-center gap-2 text-accent">
                  <User className="h-5 w-5" />
                  <h2 className="text-lg font-bold">
                    {esModoEnPartida
                      ? 'Mi Mesa de Jugador (En Partida)'
                      : 'Preparación de Personaje'}
                  </h2>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">
                  {esModoEnPartida
                    ? 'Tus estadísticas vitales, equipo equipado, cartas de habilidad y lanzador de dados a un toque.'
                    : 'Crea o actualiza tu personaje, consulta los manuales permitidos y repasa el diario de sesiones.'}
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-surface-elevated p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-ink">
                      <Shield className="h-4 w-4 text-accent" />
                      Mi Ficha Interactiva
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Asistente de creación en 5 pasos adaptado a{' '}
                      {infoSistema.nombreCorto} (Fase 4).
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-elevated p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-ink">
                      <BookOpen className="h-4 w-4 text-accent" />
                      Manuales y Grimorio
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Consulta reglas al instante con{' '}
                      <button
                        type="button"
                        onClick={() => setPaletaAbierta(true)}
                        className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent hover:border-accent"
                      >
                        Ctrl + K
                      </button>{' '}
                      o abre la{' '}
                      <Link to="/manuales" className="font-semibold text-accent hover:underline">
                        Biblioteca
                      </Link>
                      .
                    </p>
                  </div>
                </div>
              </section>
            )}

            {homebrewCampana.length > 0 && (
              <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-secondary">
                    <Sparkles className="h-4 w-4" />
                    <h2 className="text-base font-bold text-ink">
                      Reglas Homebrew activas en esta campaña ({homebrewCampana.length})
                    </h2>
                  </div>
                  <Link
                    to="/manuales"
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    Gestionar
                  </Link>
                </div>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {homebrewCampana.map((hb) => (
                    <button
                      key={hb.id}
                      type="button"
                      onClick={() => setEntradaActiva(hb)}
                      className="rounded-xl border border-border bg-surface-elevated p-3 text-left transition-colors hover:border-accent"
                    >
                      <p className="text-sm font-semibold text-ink">{hb.titulo}</p>
                      {hb.resumen && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
                          {hb.resumen}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Panel lateral: Participantes de la mesa */}
          <aside className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-accent" />
                <h2 className="text-base font-bold">Participantes</h2>
              </div>
              <span className="rounded-full bg-surface-elevated px-2 py-0.5 text-xs font-semibold text-ink-muted">
                {esDemo ? 'Demo' : participantesActivos.length}
              </span>
            </div>

            {esDemo ? (
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                Esta es una campaña de demostración pública. Usa el selector{' '}
                <strong>Simular rol</strong> de arriba para comparar la vista de{' '}
                <strong>Jugador</strong> y la de <strong>Máster</strong>.
              </p>
            ) : participantesActivos.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                Aún no hay participantes registrados.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {participantesActivos.map((p) => {
                  const nombre =
                    p.perfil?.nombre_mostrar ||
                    p.perfil?.nombre_usuario ||
                    'Participante';
                  return (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {p.perfil?.avatar_url ? (
                          <img
                            src={p.perfil.avatar_url}
                            alt={nombre}
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-accent">
                            {nombre.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink">
                            {nombre}
                          </p>
                          {p.perfil?.nombre_usuario && (
                            <p className="truncate text-[11px] text-ink-muted">
                              @{p.perfil.nombre_usuario}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          p.rol === 'master'
                            ? 'bg-accent/15 text-accent'
                            : 'border border-border bg-surface text-ink-muted'
                        }`}
                      >
                        {p.rol === 'master' ? 'Máster' : 'Jugador'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      </div>

      <EditCampaignModal
        abierto={modalEditar}
        onClose={() => setModalEditar(false)}
        campana={campanaActiva}
      />

      <CharacterWizardModal
        abierto={modalWizard}
        onClose={() => setModalWizard(false)}
        campana={campanaActiva}
        onCreado={() => cargarPersonajes(campanaActiva.id)}
      />

      <Modal
        abierto={Boolean(modalConfirmarAccion)}
        onClose={() => !procesandoAccion && setModalConfirmarAccion(null)}
        titulo={
          modalConfirmarAccion === 'eliminar'
            ? '¿Eliminar esta campaña?'
            : '¿Abandonar esta campaña?'
        }
        subtitulo={
          modalConfirmarAccion === 'eliminar'
            ? 'Esta acción eliminará la campaña y sus datos asociados de forma permanente.'
            : 'Dejarás de tener acceso a esta campaña hasta que vuelvas a unirte con un código.'
        }
      >
        {errorAccion && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorAccion}</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setModalConfirmarAccion(null)}
            disabled={procesandoAccion}
            className="rounded-xl border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-ink hover:border-accent"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirmarAccion}
            disabled={procesandoAccion}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {procesandoAccion && <Loader2 className="h-4 w-4 animate-spin" />}
            {modalConfirmarAccion === 'eliminar'
              ? 'Sí, eliminar campaña'
              : 'Sí, abandonar'}
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
