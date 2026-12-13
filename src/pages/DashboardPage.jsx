import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Compass,
  Crown,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import AppShell from '../components/ui/AppShell';
import CampaignCard from '../components/campaigns/CampaignCard';
import MyCharacterCard from '../components/character/MyCharacterCard';
import CharacterWizardModal from '../components/character/CharacterWizardModal';
import CreateCampaignModal from '../components/campaigns/CreateCampaignModal';
import JoinCampaignModal from '../components/campaigns/JoinCampaignModal';
import { useAuth } from '../context/AuthContext';
import { useCampaign } from '../context/CampaignContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabaseClient';

export default function DashboardPage() {
  const { user, perfil } = useAuth();
  const {
    misCampanas,
    campanasDemo,
    cargandoCampanas,
    errorCampanas,
    cargarCampanas,
    cerrarCampanaActiva,
  } = useCampaign();
  const { esModoEnPartida } = useTheme();

  const [modalCrear, setModalCrear] = useState(false);
  const [modalUnirse, setModalUnirse] = useState(false);
  const [modalCrearPj, setModalCrearPj] = useState(false);
  const [filtroRol, setFiltroRol] = useState('todas'); // 'todas' | 'master' | 'jugador'
  const [misPersonajes, setMisPersonajes] = useState([]);
  const [cargandoPersonajes, setCargandoPersonajes] = useState(true);

  // Al volver al Dashboard, restauramos el tema al sistema favorito del perfil
  useEffect(() => {
    cerrarCampanaActiva();
  }, [cerrarCampanaActiva]);

  const cargarMisPersonajes = useCallback(async () => {
    if (!user?.id) {
      setMisPersonajes([]);
      setCargandoPersonajes(false);
      return;
    }
    setCargandoPersonajes(true);
    const { data, error } = await supabase
      .from('personajes')
      .select(
        'id, campana_id, nombre, sistema_juego, avatar_url, nivel_o_rango, atributos_json, recursos_json, actualizado_en, campanas(titulo)'
      )
      .eq('usuario_id', user.id)
      .order('actualizado_en', { ascending: false });

    if (!error && data) {
      setMisPersonajes(data);
    }
    setCargandoPersonajes(false);
  }, [user?.id]);

  useEffect(() => {
    cargarMisPersonajes();
  }, [cargarMisPersonajes]);

  const nombreVisible =
    perfil?.nombre_mostrar ||
    perfil?.nombre_usuario ||
    user?.email?.split('@')[0] ||
    'Aventurero';

  const campanasFiltradas = misCampanas.filter((c) => {
    if (filtroRol === 'master') return c.miRol === 'master';
    if (filtroRol === 'jugador') return c.miRol === 'jugador';
    return true;
  });

  const esNuevoUsuario = !cargandoCampanas && misCampanas.length === 0;

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Cabecera / Onboarding */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-border bg-surface p-6 shadow-card"
        >
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3 py-1 text-xs font-semibold text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                {esNuevoUsuario
                  ? 'Bienvenido a tu mesa digital'
                  : esModoEnPartida
                    ? 'Modo En Partida activo · Acceso directo a tus mesas'
                    : 'Modo Preparación · Gestiona tus campañas y partidas'}
              </span>

              <h1 className="text-2xl font-bold sm:text-3xl">
                ¡Hola, {nombreVisible}!
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
                {esNuevoUsuario
                  ? 'Crea tu primera campaña como Director de Juego, únete con el código de tu grupo como Jugador o abre una Campaña de Demostración para ver cómo cambia el diseño entre D&D 5e y L5R.'
                  : 'Selecciona una campaña para abrir su mesa. Toda la paleta de colores y tipografías se adaptará automáticamente al sistema de juego de cada partida.'}
              </p>
            </div>

            {!esModoEnPartida && (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:shrink-0">
                <button
                  type="button"
                  onClick={() => setModalUnirse(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent"
                >
                  <KeyRound className="h-4 w-4 text-accent" />
                  Unirse por código
                </button>
                <button
                  type="button"
                  onClick={() => setModalCrear(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover"
                >
                  <Plus className="h-4 w-4" />
                  Crear campaña
                </button>
              </div>
            )}
          </div>
        </motion.section>

        {errorCampanas && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{errorCampanas}</span>
            </div>
            <button
              type="button"
              onClick={cargarCampanas}
              className="inline-flex items-center gap-1.5 rounded-lg border border-danger/40 px-3 py-1.5 text-xs font-semibold hover:bg-danger/10"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reintentar
            </button>
          </div>
        )}

        {/* Mis Personajes (Acceso directo a fichas con retrato visual y creación independiente) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-accent" />
                <h2 className="text-xl font-bold">Mis personajes</h2>
                <span className="rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                  {misPersonajes.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Crea personajes independientes o abre tus fichas directamente sin pasar por una campaña.
              </p>
            </div>

            {!esModoEnPartida && (
              <button
                type="button"
                onClick={() => setModalCrearPj(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                Crear personaje
              </button>
            )}
          </div>

          {cargandoPersonajes ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-8 text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              Cargando tus personajes...
            </div>
          ) : misPersonajes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-xs text-ink-muted">
              Todavía no tienes personajes propios. Puedes crear uno independiente ahora mismo desde el botón superior.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {misPersonajes.map((pj) => (
                <MyCharacterCard key={pj.id} personaje={pj} />
              ))}
            </div>
          )}
        </section>

        {/* Mis Campañas */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Compass className="h-5 w-5 text-accent" />
              <h2 className="text-xl font-bold">Mis campañas</h2>
              <span className="rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                {misCampanas.length}
              </span>
            </div>

            {misCampanas.length > 0 && !esModoEnPartida && (
              <div
                className="inline-flex rounded-xl border border-border bg-surface p-0.5 text-xs"
                role="group"
                aria-label="Filtrar campañas por rol"
              >
                <button
                  type="button"
                  onClick={() => setFiltroRol('todas')}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                    filtroRol === 'todas'
                      ? 'bg-accent text-accent-contrast'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroRol('master')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                    filtroRol === 'master'
                      ? 'bg-accent text-accent-contrast'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Crown className="h-3 w-3" />
                  Máster
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroRol('jugador')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                    filtroRol === 'jugador'
                      ? 'bg-accent text-accent-contrast'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <User className="h-3 w-3" />
                  Jugador
                </button>
              </div>
            )}
          </div>

          {cargandoCampanas ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-12 text-sm text-ink-muted">
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
              Cargando tus campañas...
            </div>
          ) : campanasFiltradas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center">
              <p className="font-display text-lg font-semibold text-ink">
                {misCampanas.length === 0
                  ? 'Todavía no participas en ninguna campaña'
                  : 'No tienes campañas con ese filtro de rol'}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-ink-muted">
                {misCampanas.length === 0
                  ? 'Empieza creando tu propia aventura como Director de Juego o pídele el código de invitación a tu Máster.'
                  : 'Cambia el filtro superior o crea una nueva campaña.'}
              </p>
              {misCampanas.length === 0 && (
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalCrear(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                  >
                    <Plus className="h-4 w-4" />
                    Crear mi primera campaña
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalUnirse(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent"
                  >
                    <KeyRound className="h-4 w-4 text-accent" />
                    Tengo un código
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {campanasFiltradas.map((campana) => (
                <CampaignCard
                  key={campana.id}
                  campana={campana}
                  mostrarCodigo={!esModoEnPartida}
                />
              ))}
            </div>
          )}
        </section>

        {/* Campañas de Demostración (Onboarding interactivo D&D 5e y L5R) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-secondary" />
                <h2 className="text-xl font-bold">Campañas de demostración</h2>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Explora ambos sistemas al instante y alterna entre vista Jugador y
                vista Máster sin configurar nada.
              </p>
            </div>
          </div>

          {campanasDemo.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-5 text-xs text-ink-muted">
              <span>
                Las campañas de demostración aparecerán aquí en cuanto ejecutes{' '}
                <code className="rounded bg-surface-elevated px-1.5 py-0.5 text-ink">
                  supabase/migrations/02_fase2_campanas_demo.sql
                </code>{' '}
                en el SQL Editor de Supabase.
              </span>
              <button
                type="button"
                onClick={cargarCampanas}
                disabled={cargandoCampanas}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${cargandoCampanas ? 'animate-spin' : ''}`}
                />
                Comprobar ahora
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {campanasDemo.map((demo) => (
                <CampaignCard key={demo.id} campana={demo} esDemo />
              ))}
            </div>
          )}
        </section>
      </div>

      <CreateCampaignModal
        abierto={modalCrear}
        onClose={() => setModalCrear(false)}
      />
      <JoinCampaignModal
        abierto={modalUnirse}
        onClose={() => setModalUnirse(false)}
      />
      <CharacterWizardModal
        abierto={modalCrearPj}
        onClose={() => setModalCrearPj(false)}
        campana={null}
        onCreado={cargarMisPersonajes}
      />
    </AppShell>
  );
}
